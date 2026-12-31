import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Download,
  Lock,
  ShieldCheck,
  ShoppingCart,
  Video,
} from 'lucide-react';
import QRCode from 'qrcode';
import { apiUrl } from '../../lib/api';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import type { MentorBookingPayload } from '../MentorBookingCard';
import { MENTOR_BOOKING_STORAGE_KEY } from '../MentorDetailScreen';

interface RazorpayCheckoutResult {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: 'payment.failed',
    handler: (response: { error?: { description?: string } }) => void
  ) => void;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name?: string; email?: string; contact?: string };
  theme: { color: string };
  handler: (response: RazorpayCheckoutResult) => void;
  modal: { ondismiss: () => void };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

interface PaymentOrderResponse {
  keyId: string;
  orderId: string;
  amount: number;
  currency: string;
}

interface PaymentConfigResponse {
  fixedPdfPrice: number | null;
  integrationTestEnabled: boolean;
  integrationTestPrice: number;
  currency: string;
}

interface IntegrationTestQrResponse {
  qrId: string;
  imageUrl: string;
  amount: number;
  currency: string;
  closeBy: number;
  message: string;
}

interface DownloadItem {
  id: string;
  slug: string;
  title: string;
  downloadUrl: string;
}

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';
const CHECKOUT_CONTACT_KEY = 'infostaan_checkout_contact_v1';
let razorpayLoadPromise: Promise<void> | null = null;

async function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return;
  if (razorpayLoadPromise) return razorpayLoadPromise;

  razorpayLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-razorpay-checkout]'
    );

    const finish = () => {
      if (window.Razorpay) {
        resolve();
      } else {
        razorpayLoadPromise = null;
        reject(new Error('Razorpay Checkout did not initialize.'));
      }
    };

    const fail = () => {
      razorpayLoadPromise = null;
      reject(
        new Error(
          'Could not load Razorpay Checkout. Check your internet connection and try again.'
        )
      );
    };

    if (existing) {
      if (existing.dataset.loaded === 'true') {
        finish();
        return;
      }
      existing.addEventListener('load', finish, { once: true });
      existing.addEventListener('error', fail, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.dataset.razorpayCheckout = 'true';
    script.addEventListener(
      'load',
      () => {
        script.dataset.loaded = 'true';
        finish();
      },
      { once: true }
    );
    script.addEventListener('error', fail, { once: true });
    document.body.appendChild(script);
  });

  return razorpayLoadPromise;
}

async function postJson<T>(
  url: string,
  body: unknown,
  signal?: AbortSignal
): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  const text = await response.text();
  let data: (T & { message?: string }) | null = null;
  if (text) {
    try {
      data = JSON.parse(text) as T & { message?: string };
    } catch {
      throw new Error('The server returned an invalid payment response.');
    }
  }

  if (!response.ok) {
    throw new Error(data?.message || 'Payment request failed. Please try again.');
  }
  if (!data) {
    throw new Error('The server returned an empty payment response.');
  }
  return data;
}

function normalizePhone(raw: string): string | undefined {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return undefined;

  let local = digits;
  if (digits.length === 12 && digits.startsWith('91')) {
    local = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    local = digits.slice(1);
  }

  if (local.length === 10 && /^[6-9]\d{9}$/.test(local)) {
    if (/^(\d)\1{9}$/.test(local) || local === '1234567890') {
      return undefined;
    }
    return `+91${local}`;
  }

  if (digits.length >= 10 && digits.length <= 15 && !/^(\d)\1+$/.test(digits)) {
    return `+${digits}`;
  }

  return undefined;
}

interface CheckoutScreenProps {
  onNavigate: (path: string) => void;
  onToast: (msg: string, kind?: 'success' | 'info') => void;
}

export const CheckoutScreen: React.FC<CheckoutScreenProps> = ({
  onNavigate,
  onToast,
}) => {
  const location = useLocation();
  const { cartItems, cartTotal, clearCart } = useCart();
  const { user } = useAuth();

  const [mentorBooking, setMentorBooking] = useState<MentorBookingPayload | null>(() => {
    const fromState = (
      location.state as { mentorBooking?: MentorBookingPayload } | null
    )?.mentorBooking;
    if (fromState) return fromState;

    try {
      const raw = sessionStorage.getItem(MENTOR_BOOKING_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as MentorBookingPayload) : null;
    } catch {
      return null;
    }
  });

  const isMentorCheckout = Boolean(
    mentorBooking && new URLSearchParams(location.search).get('type') === 'mentor'
  );

  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const prefilledRef = useRef(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [mentorConfirmed, setMentorConfirmed] = useState<MentorBookingPayload | null>(
    null
  );
  const [fixedPdfPrice, setFixedPdfPrice] = useState<number | null>(null);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [integrationTestEnabled, setIntegrationTestEnabled] = useState(false);
  const [integrationTestPrice, setIntegrationTestPrice] = useState(1);
  const [integrationTestPaid, setIntegrationTestPaid] = useState(false);
  const [testQr, setTestQr] = useState<IntegrationTestQrResponse | null>(null);
  const [testQrImage, setTestQrImage] = useState<string | null>(null);
  const [isCreatingQr, setIsCreatingQr] = useState(false);

  useEffect(() => {
    const fromState = (
      location.state as { mentorBooking?: MentorBookingPayload } | null
    )?.mentorBooking;
    if (fromState) {
      setMentorBooking(fromState);
    }
  }, [location.state]);

  useEffect(() => {
    if (prefilledRef.current) return;
    try {
      const raw = localStorage.getItem(CHECKOUT_CONTACT_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as {
          fullName?: string;
          email?: string;
          phone?: string;
        };
        setFullName(saved.fullName || user?.name || '');
        setEmail(saved.email || user?.email || '');
        setPhone(saved.phone || user?.phone || '');
        prefilledRef.current = true;
        return;
      }
    } catch {
      // ignore storage read errors
    }

    if (user) {
      setFullName((prev) => prev || user.name || '');
      setEmail((prev) => prev || user.email || '');
      setPhone((prev) => prev || user.phone || '');
      prefilledRef.current = true;
    }
  }, [user]);

  useEffect(() => {
    if (!prefilledRef.current && !fullName && !email && !phone) return;
    try {
      localStorage.setItem(
        CHECKOUT_CONTACT_KEY,
        JSON.stringify({ fullName, email, phone })
      );
    } catch {
      // ignore storage write errors
    }
  }, [fullName, email, phone]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(apiUrl('/api/payments/config'), { signal: controller.signal })
      .then(async (response) => {
        const data = (await response.json().catch(() => null)) as
          | (PaymentConfigResponse & { message?: string })
          | null;
        if (!response.ok) {
          throw new Error(data?.message || 'Could not load payment settings.');
        }
        if (!data) {
          throw new Error('Payment settings returned an empty response.');
        }
        return data;
      })
      .then((config) => {
        if (
          config.currency !== 'INR' ||
          (config.fixedPdfPrice !== null &&
            (!Number.isFinite(config.fixedPdfPrice) || config.fixedPdfPrice < 1))
        ) {
          throw new Error('Payment settings returned an invalid price.');
        }
        setFixedPdfPrice(config.fixedPdfPrice);
        setIntegrationTestEnabled(Boolean(config.integrationTestEnabled));
        setIntegrationTestPrice(
          Number.isFinite(config.integrationTestPrice) && config.integrationTestPrice > 0
            ? config.integrationTestPrice
            : 1
        );
        setConfigLoaded(true);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setPaymentError(
          error instanceof Error ? error.message : 'Could not load payment settings.'
        );
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!testQr || integrationTestPaid) return;
    const controller = new AbortController();
    let timeoutId: number | undefined;
    let disposed = false;

    const checkStatus = async () => {
      try {
        const response = await fetch(
          apiUrl(
            `/api/payments/integration-test/qr/${encodeURIComponent(testQr.qrId)}/status`
          ),
          { signal: controller.signal }
        );
        const result = (await response.json().catch(() => null)) as
          | { paid?: boolean; message?: string }
          | null;
        if (!response.ok) {
          throw new Error(result?.message || 'Could not check QR payment status.');
        }
        if (!disposed && result?.paid) {
          setIntegrationTestPaid(true);
          onToast('QR test payment verified.', 'success');
          return;
        }
      } catch (error) {
        if (controller.signal.aborted || disposed) return;
        console.error('Checking Razorpay QR payment status failed:', error);
        setPaymentError(
          error instanceof Error ? error.message : 'Could not check QR payment status.'
        );
      }
      if (!disposed) {
        timeoutId = window.setTimeout(() => void checkStatus(), 4000);
      }
    };

    void checkStatus();

    return () => {
      disposed = true;
      controller.abort();
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [testQr, integrationTestPaid, onToast]);

  const displayedPdfPrice = integrationTestEnabled
    ? undefined
    : fixedPdfPrice ?? undefined;

  const displayedTotal = useMemo(() => {
    if (isMentorCheckout && mentorBooking) return mentorBooking.price;
    return displayedPdfPrice === undefined
      ? cartTotal
      : displayedPdfPrice * cartItems.length;
  }, [isMentorCheckout, mentorBooking, displayedPdfPrice, cartTotal, cartItems.length]);

  const validateContact = (): boolean => {
    const trimmedEmail = email.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setPaymentError('Please enter a valid email address for your receipt.');
      return false;
    }

    const trimmedPhone = phone.trim();
    if (trimmedPhone && !normalizePhone(trimmedPhone)) {
      const msg = 'Please enter a valid 10-digit Indian mobile number.';
      setPhoneError(msg);
      setPaymentError(msg);
      return false;
    }

    setPhoneError(null);
    return true;
  };

  const buildPrefill = () => ({
    name: fullName.trim() || undefined,
    email: email.trim() || undefined,
    contact: normalizePhone(phone),
  });

  const startPayment = async () => {
    if (isProcessing || (!isMentorCheckout && cartItems.length === 0)) return;
    if (!validateContact()) return;

    setIsProcessing(true);
    setPaymentError(null);
    let settled = false;

    try {
      await loadRazorpay();
      const orderPayload =
        isMentorCheckout && mentorBooking
          ? { type: 'mentor_session', mentorBooking }
          : { pdfIds: cartItems.map((item) => item.pdf.id) };

      const order = await postJson<PaymentOrderResponse>(
        apiUrl('/api/payments/orders'),
        orderPayload
      );

      const Razorpay = window.Razorpay;
      if (!Razorpay) throw new Error('Razorpay Checkout did not initialize.');

      const checkout = new Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'Infostaan',
        description:
          isMentorCheckout && mentorBooking
            ? `1:1 Session with ${mentorBooking.mentorName} (${mentorBooking.duration} min)`
            : `Digital PDFs (${cartItems.length})`,
        order_id: order.orderId,
        prefill: buildPrefill(),
        theme: { color: '#007DCC' },
        handler: async (result) => {
          settled = true;
          try {
            const verification = await postJson<{
              verified: boolean;
              downloads?: DownloadItem[];
            }>(apiUrl('/api/payments/verify'), {
              orderId: result.razorpay_order_id,
              paymentId: result.razorpay_payment_id,
              signature: result.razorpay_signature,
              customer: {
                name: fullName.trim() || undefined,
                email: email.trim() || undefined,
                phone: normalizePhone(phone),
              },
            });

            if (!verification.verified) {
              throw new Error(
                'Payment could not be verified. Contact support before trying to pay again.'
              );
            }

            if (isMentorCheckout && mentorBooking) {
              setMentorConfirmed(mentorBooking);
              sessionStorage.removeItem(MENTOR_BOOKING_STORAGE_KEY);
              setMentorBooking(null);
              onToast('Payment verified. Your 1:1 mentor session is booked.', 'success');
            } else {
              if (!Array.isArray(verification.downloads) || verification.downloads.length === 0) {
                throw new Error(
                  'Payment could not be verified. Contact support before trying to pay again.'
                );
              }
              setDownloads(verification.downloads);
              clearCart();
              onToast('Payment verified. Your PDF downloads are ready.', 'success');
            }
          } catch (error) {
            const message =
              error instanceof Error ? error.message : 'Payment verification failed.';
            setPaymentError(
              `${message} If you were charged, contact support with payment ID ${result.razorpay_payment_id}.`
            );
            onToast(
              'Payment was not verified. Please contact support if you were charged.',
              'info'
            );
          } finally {
            setIsProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            if (!settled) setIsProcessing(false);
          },
        },
      });

      checkout.on('payment.failed', (response) => {
        settled = true;
        setPaymentError(
          response.error?.description || 'Payment failed. Please try again.'
        );
        setIsProcessing(false);
      });

      checkout.open();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Could not start payment.';
      setPaymentError(message);
      setIsProcessing(false);
    }
  };

  const startIntegrationTestPayment = async () => {
    if (isProcessing) return;
    if (!validateContact()) return;

    setIsProcessing(true);
    setPaymentError(null);
    let settled = false;

    try {
      await loadRazorpay();
      const order = await postJson<PaymentOrderResponse>(
        apiUrl('/api/payments/integration-test/orders'),
        {}
      );
      const Razorpay = window.Razorpay;
      if (!Razorpay) throw new Error('Razorpay Checkout did not initialize.');

      const checkout = new Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'Infostaan',
        description: `₹${integrationTestPrice} integration test payment (no PDF)`,
        order_id: order.orderId,
        prefill: buildPrefill(),
        theme: { color: '#f59e0b' },
        handler: async (result) => {
          settled = true;
          try {
            const verification = await postJson<{
              verified: boolean;
              testPayment?: boolean;
              message?: string;
            }>(apiUrl('/api/payments/verify'), {
              orderId: result.razorpay_order_id,
              paymentId: result.razorpay_payment_id,
              signature: result.razorpay_signature,
            });
            if (!verification.verified || !verification.testPayment) {
              throw new Error(verification.message || 'Payment verification failed.');
            }
            setIntegrationTestPaid(true);
            onToast(
              `₹${integrationTestPrice} integration test payment verified.`,
              'success'
            );
          } catch (error) {
            const message =
              error instanceof Error ? error.message : 'Payment verification failed.';
            setPaymentError(
              `${message} If charged, contact support with payment ID ${result.razorpay_payment_id}.`
            );
          } finally {
            setIsProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            if (!settled) setIsProcessing(false);
          },
        },
      });

      checkout.on('payment.failed', (response) => {
        settled = true;
        setPaymentError(
          response.error?.description || 'Payment failed. Please try again.'
        );
        setIsProcessing(false);
      });

      checkout.open();
    } catch (error) {
      setPaymentError(
        error instanceof Error
          ? error.message
          : 'Could not start integration test payment.'
      );
      setIsProcessing(false);
    }
  };

  const createIntegrationTestQr = async () => {
    if (isCreatingQr) return;
    setIsCreatingQr(true);
    setPaymentError(null);
    setIntegrationTestPaid(false);
    try {
      const qr = await postJson<IntegrationTestQrResponse>(
        apiUrl('/api/payments/integration-test/qr'),
        {}
      );
      const qrImage = await QRCode.toDataURL(qr.imageUrl, { width: 280, margin: 2 });
      setTestQr(qr);
      setTestQrImage(qrImage);
    } catch (error) {
      setPaymentError(
        error instanceof Error ? error.message : 'Could not create Razorpay QR code.'
      );
    } finally {
      setIsCreatingQr(false);
    }
  };

  if (mentorConfirmed) {
    return (
      <main className="w-full pt-20 pb-16 bg-slate-100 dark:bg-[#070D18] min-h-screen text-slate-900 dark:text-[#F4F7FB]">
        <div className="w-full max-w-2xl mx-auto px-4 py-12 space-y-6">
          <div className="text-center space-y-2">
            <ShieldCheck className="w-12 h-12 mx-auto text-emerald-500" />
            <h1 className="text-2xl font-extrabold">Session booked &amp; paid</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              1:1 session with {mentorConfirmed.mentorName} ({mentorConfirmed.duration} min)
              on {mentorConfirmed.preferredDate} • {mentorConfirmed.slot} (
              {mentorConfirmed.timezone}).
            </p>
          </div>
          {mentorConfirmed.studentNotes && (
            <div className="p-4 rounded-xl bg-white dark:bg-[#111A28] border border-slate-200 dark:border-white/10 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-bold block mb-1">Pre-session question:</span>
              “{mentorConfirmed.studentNotes}”
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="w-full py-3 rounded-xl border border-slate-300 dark:border-white/15 font-bold cursor-pointer"
            >
              Back to Mentors
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/profile')}
              className="w-full py-3 rounded-xl bg-[#007DCC] text-white font-bold cursor-pointer"
            >
              Go to Profile
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (downloads.length > 0) {
    return (
      <main className="w-full pt-20 pb-16 bg-slate-100 dark:bg-[#070D18] min-h-screen text-slate-900 dark:text-[#F4F7FB]">
        <div className="w-full max-w-2xl mx-auto px-4 py-12 space-y-6">
          <div className="text-center space-y-2">
            <ShieldCheck className="w-12 h-12 mx-auto text-emerald-500" />
            <h1 className="text-2xl font-extrabold">Payment successful</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Your secure download links expire in 15 minutes.
            </p>
          </div>
          <div className="space-y-3">
            {downloads.map((download) => (
              <a
                key={download.id}
                href={download.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 p-4 rounded-xl bg-white dark:bg-[#111A28] border border-slate-200 dark:border-white/10 font-semibold hover:border-[#007DCC] transition-colors"
              >
                <span className="line-clamp-2">{download.title}</span>
                <Download className="w-5 h-5 shrink-0 text-amber-500" />
              </a>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/my-purchases')}
              className="w-full py-3 rounded-xl border border-slate-300 dark:border-white/15 font-bold cursor-pointer"
            >
              View My Purchases
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/pdf-resources')}
              className="w-full py-3 rounded-xl bg-slate-950 dark:bg-amber-500 text-white dark:text-slate-950 font-bold cursor-pointer"
            >
              Continue browsing
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!isMentorCheckout && cartItems.length === 0) {
    return (
      <main className="w-full pt-20 pb-16 bg-slate-100 dark:bg-[#070D18] min-h-screen text-slate-900 dark:text-[#F4F7FB] transition-colors duration-200">
        <div className="w-full max-w-md mx-auto px-4 py-20 text-center space-y-4">
          <ShoppingCart className="w-10 h-10 text-slate-400 mx-auto" />
          <h1 className="text-xl font-bold">No Items Selected for Checkout</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Please add at least one publication to your cart before proceeding to
            checkout.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/pdf-resources')}
            className="px-4 py-2 rounded-xl bg-slate-950 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
          >
            Browse PDF Resources
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="w-full pt-20 pb-16 bg-slate-100 dark:bg-[#070D18] min-h-screen text-slate-900 dark:text-[#F4F7FB] transition-colors duration-200">
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <button
          type="button"
          onClick={() =>
            onNavigate(
              isMentorCheckout && mentorBooking
                ? `/mentor/${mentorBooking.mentorId}`
                : '/cart'
            )
          }
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-[#A9B8CA] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>
            {isMentorCheckout ? 'Back to Mentor Profile' : 'Back to Shopping Cart'}
          </span>
        </button>

        <div className="pb-2 border-b border-slate-200/80 dark:border-white/10">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Checkout
          </h1>
          <p className="text-xs text-slate-500 dark:text-[#A9B8CA] mt-0.5">
            {isMentorCheckout
              ? 'Confirm your contact details and complete payment for your 1:1 mentor session.'
              : 'Review your order and provide delivery contact details.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-7 space-y-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-[#111A28] border border-slate-200 dark:border-white/10 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                1. Delivery &amp; Contact Details
              </h2>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Student / Parent Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aryan Sharma"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#162235] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Email Address (For receipt &amp; access)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aryan@example.com"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#162235] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1"
                  >
                    WhatsApp / Mobile Number
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    inputMode="tel"
                    maxLength={16}
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (phoneError) setPhoneError(null);
                      if (paymentError) setPaymentError(null);
                    }}
                    placeholder="e.g. 9876543210 or +91 98765 43210"
                    aria-invalid={Boolean(phoneError)}
                    className={`w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#162235] border text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 ${phoneError
                        ? 'border-rose-500 focus:ring-rose-500/30'
                        : 'border-slate-200 dark:border-white/10 focus:ring-amber-500/40'
                      }`}
                  />
                  {phoneError ? (
                    <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                      {phoneError}
                    </p>
                  ) : (
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Enter a valid 10-digit Indian mobile number (formatted automatically as +91).
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-[#111A28] border border-slate-200 dark:border-white/10 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                2. Payment Method
              </h2>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#162235] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
                  <div>
                    <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
                      {integrationTestEnabled
                        ? `Razorpay ₹${integrationTestPrice} Integration Test`
                        : 'Razorpay UPI / Cards / Net Banking'}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {integrationTestEnabled
                        ? 'Test payment only; no PDF will be purchased'
                        : 'Secure checkout powered by Razorpay'}
                    </span>
                  </div>
                </div>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  Available
                </span>
              </div>

              {paymentError &&
                (integrationTestEnabled &&
                  paymentError.includes(
                    'selected PDFs are unpublished or their files are unavailable'
                  ) ? (
                  <p className="rounded-xl border border-amber-200 dark:border-amber-800/40 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-300">
                    PDF purchase is unavailable until the file is uploaded. You can still
                    run the separate ₹{integrationTestPrice} payment test below; it does
                    not include a PDF.
                  </p>
                ) : (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs"
                  >
                    {paymentError}
                  </div>
                ))}

              {integrationTestEnabled && !isMentorCheckout ? (
                <section className="space-y-3 border-t border-slate-200 dark:border-white/10 pt-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Payment integration test
                    </h3>
                    <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                      This makes a real ₹{integrationTestPrice} charge and does not
                      purchase or deliver any PDF.
                    </p>
                  </div>
                  {integrationTestPaid ? (
                    <p
                      role="status"
                      className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 p-3 text-sm text-emerald-700 dark:text-emerald-300"
                    >
                      ₹{integrationTestPrice} test payment verified. No PDF was purchased.
                    </p>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isProcessing || isCreatingQr}
                        onClick={() => void startIntegrationTestPayment()}
                        className="w-full rounded-xl border border-amber-400 px-4 py-3 text-sm font-bold text-amber-800 dark:text-amber-300 disabled:opacity-60 cursor-pointer"
                      >
                        {isProcessing
                          ? 'Connecting to Razorpay…'
                          : `Make ₹${integrationTestPrice} test payment`}
                      </button>
                      <button
                        type="button"
                        disabled={isProcessing || isCreatingQr}
                        onClick={() => void createIntegrationTestQr()}
                        className="w-full rounded-xl border border-slate-300 dark:border-white/10 px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-60 cursor-pointer"
                      >
                        {isCreatingQr
                          ? 'Creating QR code…'
                          : `Get ₹${integrationTestPrice} UPI test QR`}
                      </button>
                      {testQr && (
                        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white p-4 text-center">
                          <p className="mb-3 text-xs font-semibold text-slate-700">
                            Scan to make a real ₹{integrationTestPrice} test payment. No PDF
                            is included.
                          </p>
                          <a href={testQr.imageUrl} target="_blank" rel="noreferrer">
                            <img
                              src={testQrImage ?? undefined}
                              alt={`Razorpay UPI QR code for ₹${integrationTestPrice} integration test payment`}
                              className="mx-auto h-56 w-56 object-contain"
                            />
                          </a>
                          <p className="mt-2 text-[11px] text-slate-500">
                            Waiting for payment confirmation…
                          </p>
                          <a
                            href={testQr.imageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-block text-xs font-semibold text-amber-700 underline"
                          >
                            Open Razorpay payment link
                          </a>
                        </div>
                      )}
                    </>
                  )}
                </section>
              ) : (
                <>
                  {!isMentorCheckout && fixedPdfPrice !== null && (
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                      Temporary integration price: ₹{fixedPdfPrice} per PDF.
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={isProcessing || (!isMentorCheckout && !configLoaded)}
                    onClick={() => void startPayment()}
                    className="w-full py-3 px-4 rounded-xl bg-slate-950 dark:bg-amber-500 text-white dark:text-slate-950 font-bold text-sm disabled:opacity-60 disabled:cursor-wait flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isProcessing ? (
                      <Lock className="w-4 h-4 animate-pulse" />
                    ) : (
                      <ShieldCheck className="w-4 h-4" />
                    )}
                    <span>
                      {isProcessing
                        ? 'Connecting to Razorpay…'
                        : !isMentorCheckout && !configLoaded
                          ? 'Loading payment…'
                          : `Pay ₹${displayedTotal} via Razorpay`}
                    </span>
                  </button>

                  <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
                    Secure payment powered by Razorpay. Prices are confirmed by the server.
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="md:col-span-5 space-y-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-[#111A28] border border-slate-200 dark:border-white/10 space-y-4 shadow-2xs">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 pb-2 border-b border-slate-100 dark:border-white/5">
                {isMentorCheckout && mentorBooking
                  ? 'Selected Mentor Session'
                  : `Selected Publications (${cartItems.length})`}
              </h2>

              {isMentorCheckout && mentorBooking ? (
                <div className="space-y-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#162235] border border-slate-200 dark:border-white/10 space-y-2">
                    <div className="font-bold text-sm text-slate-900 dark:text-white">
                      1:1 Session with {mentorBooking.mentorName}
                    </div>
                    <div className="flex items-center gap-2 text-slate-600 dark:text-[#A9B8CA]">
                      <Calendar className="w-3.5 h-3.5 text-[#007DCC]" />
                      <span>{mentorBooking.preferredDate}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600 dark:text-[#A9B8CA]">
                      <Clock className="w-3.5 h-3.5 text-[#007DCC]" />
                      <span>
                        {mentorBooking.slot} ({mentorBooking.timezone}) •{' '}
                        {mentorBooking.duration} min
                      </span>
                    </div>
                    {mentorBooking.backupSlot && (
                      <div className="text-[11px] text-slate-500 dark:text-[#A9B8CA]">
                        Backup: {mentorBooking.backupSlot} ({mentorBooking.timezone})
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-slate-600 dark:text-[#A9B8CA]">
                      <Video className="w-3.5 h-3.5 text-[#007DCC]" />
                      <span>Zoom / Google Meet Call</span>
                    </div>
                    {mentorBooking.studentNotes && (
                      <p className="pt-2 border-t border-slate-200 dark:border-white/10 text-[11px] italic text-slate-500 dark:text-[#A9B8CA]">
                        “{mentorBooking.studentNotes}”
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {cartItems.map((item) => (
                    <div
                      key={item.pdf.id}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={item.pdf.coverImage}
                          alt=""
                          className="w-10 h-12 rounded-lg object-cover bg-slate-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-900 dark:text-white line-clamp-1 block">
                            {item.pdf.title}
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            {item.pdf.pages} Pages • Digital PDF
                          </span>
                        </div>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-white shrink-0">
                        ₹{displayedPdfPrice ?? item.pdf.price}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 dark:border-white/5 space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    ₹{displayedTotal}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>{isMentorCheckout ? 'Scheduling Fee' : 'Digital Delivery'}</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    Free
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex items-baseline justify-between text-base font-bold text-slate-900 dark:text-white">
                  <span>Order Total</span>
                  <span className="text-xl font-extrabold text-slate-900 dark:text-white">
                    ₹{displayedTotal}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-white/5">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>
                  Secure checkout. Your contact details are sent only to Razorpay.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};