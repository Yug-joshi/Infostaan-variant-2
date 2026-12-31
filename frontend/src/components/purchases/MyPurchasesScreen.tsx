import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Lock,
  X,
} from 'lucide-react';
import logoImg from '../../assets/logo.png';
import { INITIAL_PDF_RESOURCES } from '../../data/pdfResources';
import type { PDFResource } from '../../types';

interface MyPurchasesScreenProps {
  onNavigate: (path: string) => void;
}

interface PurchasedItem {
  id: string;
  orderCode: string;
  title: string;
  category: string;
  pages: number;
  purchasedDate: string;
  amountPaid: number;
  coverImage: string;
  slug: string;
}

const SAMPLE_PURCHASES: PurchasedItem[] = [
  {
    id: 'pur-bk-fyjc',
    orderCode: 'IFS-ORD-2025-8831',
    title: 'FYJC Book Keeping & Accountancy (BK) Complete Revision Notes',
    category: 'COMMERCE NOTES',
    pages: 74,
    purchasedDate: '6/18/2025',
    amountPaid: 149,
    coverImage: '/images/bk-notes.jpg',
    slug: 'fyjc-book-keeping-accountancy-revision-notes',
  },
];

function findMatchingResource(item: PurchasedItem): PDFResource | undefined {
  const normalizedTitle = item.title.toLowerCase();
  return (
    INITIAL_PDF_RESOURCES.find((r) => r.slug === item.slug) ||
    INITIAL_PDF_RESOURCES.find(
      (r) =>
        r.title.toLowerCase().includes('book keeping') ||
        normalizedTitle.includes(r.title.toLowerCase().slice(0, 18))
    )
  );
}

function getResourceHighlights(resource?: PDFResource): string[] {
  if (!resource) return [];
  const candidate = (resource as PDFResource & { highlights?: unknown }).highlights;
  if (!Array.isArray(candidate)) return [];
  return candidate.filter((entry): entry is string => typeof entry === 'string');
}

export const MyPurchasesScreen: React.FC<MyPurchasesScreenProps> = ({ onNavigate }) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [activeOverview, setActiveOverview] = useState<{
    purchase: PurchasedItem;
    resource?: PDFResource;
  } | null>(null);

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      onNavigate('/pdf-resources');
    }
  };

  const resourceByPurchaseId = useMemo(() => {
    const map = new Map<string, PDFResource | undefined>();
    SAMPLE_PURCHASES.forEach((p) => map.set(p.id, findMatchingResource(p)));
    return map;
  }, []);

  const activeResource = activeOverview?.resource;
  const activePurchase = activeOverview?.purchase;
  const activeHighlights = useMemo(
    () => getResourceHighlights(activeResource),
    [activeResource]
  );

  return (
    <main className="w-full pt-20 pb-16 bg-slate-100 dark:bg-[#070D18] min-h-screen text-slate-900 dark:text-[#F4F7FB] transition-colors duration-200">
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 text-left">
        {/* Back Navigation */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/pdf-resources')}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 dark:text-[#A9B8CA] hover:text-[#007DCC] dark:hover:text-[#86cfff] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to PDF Resources</span>
          </button>

          <button
            type="button"
            onClick={handleBack}
            className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            Previous Page
          </button>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-white/10">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              My Purchases
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-[#A9B8CA] mt-0.5">
              Your registered PDF study notes and revision manuals.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-[#A9B8CA]">
            Total Purchased:{' '}
            <strong className="text-slate-900 dark:text-white">
              {SAMPLE_PURCHASES.length}
            </strong>
          </span>
        </div>

        {/* Notice */}
        <div className="rounded-2xl bg-white dark:bg-[#111A28] border border-slate-200 dark:border-white/10 px-4 py-3.5 flex items-center gap-3 text-xs sm:text-sm text-slate-600 dark:text-[#A9B8CA]">
          <BookOpen className="w-4 h-4 text-amber-500 shrink-0" />
          <span>
            PDF downloading, direct access tokens, and verification workflows are deferred and currently inactive.
          </span>
        </div>

        {/* Purchase Cards */}
        <div className="space-y-3">
          {SAMPLE_PURCHASES.map((item) => {
            const imgFailed = Boolean(failedImages[item.id]);
            const matchedResource = resourceByPurchaseId.get(item.id);

            return (
              <article
                key={item.id}
                className="rounded-2xl bg-white dark:bg-[#111A28] border border-slate-200 dark:border-white/10 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs"
              >
                <div className="flex items-start sm:items-center gap-4 min-w-0">
                  {imgFailed ? (
                    <div className="w-14 h-16 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 flex flex-col items-center justify-center gap-1 shrink-0">
                      <img
                        src={logoImg}
                        alt=""
                        aria-hidden="true"
                        className="w-7 h-7 object-contain opacity-80"
                      />
                      <span className="text-[9px] font-bold uppercase text-slate-400">
                        PDF
                      </span>
                    </div>
                  ) : (
                    <img
                      src={item.coverImage}
                      alt={item.title}
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="w-14 h-16 rounded-xl object-cover bg-slate-200 dark:bg-slate-800 shrink-0"
                    />
                  )}

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
                      <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300">
                        {item.category}
                      </span>
                      <span className="text-slate-400 dark:text-slate-500 font-mono">
                        {item.orderCode}
                      </span>
                    </div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {item.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-[#A9B8CA]">
                      <span>{item.pages} Pages</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        Purchased {item.purchasedDate}
                      </span>
                      <span>•</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        Paid ₹{item.amountPaid}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span className="px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/40 text-amber-700 dark:text-amber-300 text-[11px] font-semibold">
                    Access Pending (Deferred)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveOverview({
                        purchase: item,
                        resource: matchedResource,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <span>Overview</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-400 text-xs font-semibold cursor-not-allowed"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <Download className="w-3.5 h-3.5" />
                    <span>Download (Deferred)</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Product Info Overview Modal */}
      {activePurchase && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          onClick={() => setActiveOverview(null)}
        >
          <div
            className="relative w-full max-w-2xl rounded-2xl bg-white dark:bg-[#0D1828] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 bg-slate-50 dark:bg-[#111A28]">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-4 h-4 text-[#007DCC] shrink-0" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-[#A9B8CA] truncate">
                  Product Overview • {activePurchase.orderCode}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveOverview(null)}
                aria-label="Close product overview"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              <div className="flex flex-col sm:flex-row gap-4">
                <img
                  src={activeResource?.coverImage || logoImg}
                  alt={activeResource?.title || activePurchase.title}
                  className="w-24 h-28 rounded-xl object-cover bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 shrink-0"
                />
                <div className="space-y-1.5 min-w-0">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 text-[10px] font-bold uppercase tracking-wider">
                    {activeResource?.edition || activePurchase.category}
                  </span>
                  <h3 className="text-lg sm:text-xl font-extrabold leading-snug">
                    {activeResource?.title || activePurchase.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-[#A9B8CA]">
                    {activeResource?.subtitle ||
                      'Maharashtra State Board revision notes and exam practice.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="rounded-xl bg-slate-50 dark:bg-[#132033] border border-slate-200/80 dark:border-white/10 p-3">
                  <span className="block text-[10px] uppercase text-slate-400 font-bold">Pages</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {activeResource?.pages ?? activePurchase.pages} Pages
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#132033] border border-slate-200/80 dark:border-white/10 p-3">
                  <span className="block text-[10px] uppercase text-slate-400 font-bold">File Size</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {activeResource?.fileSize || 'PDF Digital'}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#132033] border border-slate-200/80 dark:border-white/10 p-3">
                  <span className="block text-[10px] uppercase text-slate-400 font-bold">Language</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {activeResource?.language || 'English'}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#132033] border border-slate-200/80 dark:border-white/10 p-3">
                  <span className="block text-[10px] uppercase text-slate-400 font-bold">Paid</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    ₹{activePurchase.amountPaid}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#A9B8CA]">
                  Summary
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-[#C5D3E3] leading-relaxed">
                  {activeResource?.description ||
                    'Chapter-wise revision notes covering core exam formats, solved examples, and quick reference summaries.'}
                </p>
              </div>

              {activeHighlights.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#A9B8CA]">
                    Key Topics Covered
                  </h4>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-[#C5D3E3]">
                    {activeHighlights.map((topic, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveOverview(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const targetSlug = activeResource?.slug || activePurchase.slug;
                    setActiveOverview(null);
                    onNavigate(`/pdf-resources/${targetSlug}`);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#007DCC] hover:bg-[#006cb0] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Open Full Product Page</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};