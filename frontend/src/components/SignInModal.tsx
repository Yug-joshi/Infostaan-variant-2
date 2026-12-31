import React, { useState, useEffect } from 'react';
import { X, User, Check, Mail, Phone, Lock, LogOut } from 'lucide-react';
import { useAuth, AuthUser } from '../context/AuthContext';

interface SignInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (name: string, location: string, stream: string, user?: AuthUser) => void;
  onSignOut?: () => void;
}

export const SignInModal: React.FC<SignInModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onSignOut,
}) => {
  const { user, isAuthenticated, authPromptReason, login, createAccount, signOut } =
    useAuth();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [commuteBase, setCommuteBase] = useState('Borivali / Western Line');
  const [stream, setStream] = useState('Commerce & CA / Finance');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setSaved(false);
    setPassword('');
    if (user) {
      setName(user.name);
      setEmail(user.email);
      setPhone(user.phone || '');
      setCommuteBase(user.commuteBase);
      setStream(user.stream);
    }
  }, [isOpen, user]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSignOutClick = () => {
    signOut();
    onSignOut?.();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (mode === 'signup' && trimmedName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setError(null);

    const result =
      mode === 'signup'
        ? createAccount({
          name: trimmedName,
          email: trimmedEmail,
          password,
          phone: phone.trim() || undefined,
          commuteBase,
          stream,
        })
        : login({
          email: trimmedEmail,
          password,
        });

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSaved(true);
    onSave?.(result.user.name, result.user.commuteBase, result.user.stream, result.user);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 400);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-white dark:bg-[#0B111E] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden text-slate-900 dark:text-[#F8FAFC] transition-colors duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-[#111A28]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#007DCC] text-white flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {isAuthenticated
                  ? 'Account Session'
                  : mode === 'login'
                    ? 'Log in to Infostaan'
                    : 'Create Student Account'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#A9B8CA]">
                {isAuthenticated
                  ? `Signed in as ${user?.email}`
                  : 'Required for mentor sessions, cart & profile'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-900 dark:text-[#A9B8CA] dark:hover:text-[#F8FAFC] rounded-lg hover:bg-slate-100 dark:hover:bg-[#242a36] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isAuthenticated && user ? (
          <div className="p-5 space-y-4">
            <div className="rounded-xl bg-slate-50 dark:bg-[#141E2E] border border-slate-200 dark:border-white/10 p-4 space-y-1 text-sm">
              <div className="font-bold">{user.name}</div>
              <div className="text-xs text-slate-500 dark:text-[#A9B8CA]">{user.email}</div>
              <div className="text-xs text-slate-500 dark:text-[#A9B8CA]">
                {user.commuteBase} • {user.stream}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOutClick}
              className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
            {authPromptReason && (
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs font-medium text-amber-900 dark:text-amber-200">
                {authPromptReason}
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-[#A9B8CA] uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Shweta Jadhav"
                  className="w-full bg-slate-50 dark:bg-[#141E2E] border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#007DCC]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-[#A9B8CA] uppercase tracking-wider mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-slate-50 dark:bg-[#141E2E] border border-slate-200 dark:border-white/10 rounded-xl pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-[#007DCC]"
                />
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-[#A9B8CA] uppercase tracking-wider mb-1">
                  Phone (Optional)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    className="w-full bg-slate-50 dark:bg-[#141E2E] border border-slate-200 dark:border-white/10 rounded-xl pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-[#007DCC]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-[#A9B8CA] uppercase tracking-wider mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full bg-slate-50 dark:bg-[#141E2E] border border-slate-200 dark:border-white/10 rounded-xl pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-[#007DCC]"
                />
              </div>
            </div>

            {mode === 'signup' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-[#A9B8CA] uppercase tracking-wider mb-1">
                    Commute Hub
                  </label>
                  <select
                    value={commuteBase}
                    onChange={(e) => setCommuteBase(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#141E2E] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-[#007DCC]"
                  >
                    <option value="Borivali / Western Line">Borivali / Western Line</option>
                    <option value="Andheri / Western & Metro">Andheri / Western &amp; Metro</option>
                    <option value="Dadar / Western & Central Junction">Dadar Junction</option>
                    <option value="Thane / Central Line">Thane / Central Line</option>
                    <option value="Vashi / Harbour Line">Vashi / Harbour Line</option>
                    <option value="Churchgate / South Mumbai">Churchgate / South Mumbai</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-[#A9B8CA] uppercase tracking-wider mb-1">
                    Target Stream
                  </label>
                  <select
                    value={stream}
                    onChange={(e) => setStream(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#141E2E] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-[#007DCC]"
                  >
                    <option value="Commerce & CA / Finance">Commerce &amp; Finance</option>
                    <option value="Management & Business">Management / BMS</option>
                    <option value="Technology & Data">Tech &amp; Data</option>
                    <option value="Media & Mass Communication">Media / BAMMC</option>
                  </select>
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#007DCC] hover:bg-[#006cb0] text-white text-sm font-semibold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              {saved ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>{mode === 'login' ? 'Logged In!' : 'Account Created!'}</span>
                </>
              ) : (
                <span>{mode === 'login' ? 'Log In' : 'Create Account'}</span>
              )}
            </button>

            <p className="text-center text-xs text-slate-500 dark:text-[#A9B8CA] pt-1">
              {mode === 'login' ? (
                <>
                  New to Infostaan?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError(null);
                    }}
                    className="font-bold text-[#007DCC] hover:underline cursor-pointer"
                  >
                    Create account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                    }}
                    className="font-bold text-[#007DCC] hover:underline cursor-pointer"
                  >
                    Log in
                  </button>
                </>
              )}
            </p>
          </form>
        )}
      </div>
    </div>
  );
};