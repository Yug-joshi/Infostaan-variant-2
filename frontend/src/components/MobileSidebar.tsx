import React, { useEffect, useRef, useCallback } from 'react';
import {
  X,
  Compass,
  Sparkles,
  Bookmark,
  School,
  Sun,
  Moon,
  User,
  ArrowRight,
  GraduationCap,
  TrendingUp,
  FileText,
  ShoppingCart,
  LogOut,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import logoImg from '../assets/logo.png';

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  savedCount: number;
  onSearch: (query: string, category?: string) => void;
  onOpenSignIn: () => void;
  onSelectCollege: (collegeId: string) => void;
  onOpenCategoryFilter?: (cat: 'colleges' | 'courses' | 'careers') => void;
  onOpenClasses?: () => void;
  onOpenCutoff?: () => void;
}

export const MobileSidebar: React.FC<MobileSidebarProps> = ({
  isOpen,
  onClose,
  savedCount,
  onOpenSignIn,
  onOpenCategoryFilter,
  onOpenClasses,
}) => {
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, signOut } = useAuth();
  const backdropRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const navItemsRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (!isOpen) {
      closingRef.current = false;
      return;
    }

    closingRef.current = false;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const ctx = prefersReducedMotion
      ? null
      : gsap.context(() => {
        gsap.fromTo(
          backdropRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.25, ease: 'power2.out' }
        );
        gsap.fromTo(
          sidebarRef.current,
          { x: '-100%' },
          { x: '0%', duration: 0.32, ease: 'power3.out' }
        );
        if (navItemsRef.current) {
          const links = navItemsRef.current.querySelectorAll('.sidebar-anim-item');
          gsap.fromTo(
            links,
            { opacity: 0, x: -10 },
            {
              opacity: 1,
              x: 0,
              duration: 0.22,
              stagger: 0.03,
              ease: 'power2.out',
              delay: 0.08,
            }
          );
        }
      });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      ctx?.revert();
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, prefersReducedMotion]);

  const handleClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;

    if (!prefersReducedMotion && sidebarRef.current && backdropRef.current) {
      gsap.killTweensOf([sidebarRef.current, backdropRef.current]);
      gsap.to(sidebarRef.current, {
        x: '-100%',
        duration: 0.2,
        ease: 'power2.in',
      });
      gsap.to(backdropRef.current, {
        opacity: 0,
        duration: 0.18,
        ease: 'power2.in',
        onComplete: () => {
          closingRef.current = false;
          onClose();
        },
      });
    } else {
      closingRef.current = false;
      onClose();
    }
  }, [onClose, prefersReducedMotion]);

  const navigateAndClose = (path: string) => {
    navigate(path);
    handleClose();
  };

  if (!isOpen) return null;

  const navItemClass = (active: boolean) =>
    `sidebar-anim-item w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all text-left cursor-pointer ${active
      ? 'bg-slate-950 dark:bg-amber-500 text-white dark:text-slate-950 shadow-xs'
      : 'text-slate-700 dark:text-[#A9B8CA] hover:bg-slate-100 dark:hover:bg-[#161c27] hover:text-slate-900 dark:hover:text-white'
    }`;

  return (
    <div className="fixed inset-0 z-50 md:hidden flex" role="dialog" aria-modal="true">
      <div
        ref={backdropRef}
        onClick={handleClose}
        className="fixed inset-0 bg-black/60 dark:bg-black/75 backdrop-blur-xs transition-opacity"
        aria-hidden="true"
      />

      <div
        ref={sidebarRef}
        className="relative w-[85%] max-w-sm h-full bg-white dark:bg-[#0B111E] border-r border-slate-200 dark:border-white/10 shadow-2xl flex flex-col z-10 text-slate-900 dark:text-[#F8FAFC] transition-colors duration-150"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
          <button
            type="button"
            id="mobile-sidebar-logo-btn"
            onClick={() => navigateAndClose('/')}
            className="flex items-center gap-3 text-left hover:opacity-85 transition-opacity cursor-pointer focus:outline-none group"
            aria-label="Go to Infostaan Mumbai homepage"
          >
            <img
              src={logoImg}
              alt="Infostaan Mumbai Logo"
              className="h-7 w-auto object-contain pointer-events-none transition-transform duration-200 group-hover:scale-105"
            />
          </button>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close navigation sidebar"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-[#A9B8CA] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#161c27] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Account Banner when signed in */}
        {isAuthenticated && user && (
          <button
            type="button"
            onClick={() => navigateAndClose('/profile')}
            className="mx-4 mt-4 p-3 rounded-2xl bg-slate-50 dark:bg-[#132033] border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">{user.name}</div>
              <div className="text-[11px] text-slate-500 dark:text-[#A9B8CA] truncate">
                {user.email}
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#007DCC] shrink-0" />
          </button>
        )}

        {/* Scrollable Navigation */}
        <div ref={navItemsRef} className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => navigateAndClose('/')}
              className={navItemClass(currentPath === '/')}
            >
              <div className="flex items-center gap-3">
                <Compass className="w-4 h-4 shrink-0" />
                <span>Home</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigateAndClose('/help-me-decide')}
              className={navItemClass(currentPath === '/help-me-decide')}
            >
              <div className="flex items-center gap-3">
                <Sparkles className="w-4 h-4 shrink-0 text-amber-500 dark:text-amber-400" />
                <span>Career Roadmap &amp; Guide</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigateAndClose('/pdf-resources')}
              className={navItemClass(currentPath.startsWith('/pdf-resources'))}
            >
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4 shrink-0 text-amber-500 dark:text-amber-400" />
                <span>PDF Resources</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigateAndClose('/saved')}
              className={navItemClass(currentPath === '/saved')}
            >
              <div className="flex items-center gap-3">
                <Bookmark className="w-4 h-4 shrink-0" />
                <span>Shortlist &amp; Comparison</span>
              </div>
              {savedCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-400">
                  {savedCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigateAndClose('/cart')}
              className={navItemClass(currentPath === '/cart')}
            >
              <div className="flex items-center gap-3">
                <ShoppingCart className="w-4 h-4 shrink-0" />
                <span>Cart &amp; Checkout</span>
              </div>
              <ArrowRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              type="button"
              onClick={() => navigateAndClose('/my-purchases')}
              className={navItemClass(currentPath === '/my-purchases')}
            >
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4 shrink-0 opacity-70" />
                <span>My Purchases</span>
              </div>
              <ArrowRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              type="button"
              onClick={() => navigateAndClose('/dashboard')}
              className={navItemClass(currentPath === '/dashboard')}
            >
              <div className="flex items-center gap-3">
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span>Infostaan Connect</span>
              </div>
              <ArrowRight className="w-4 h-4 opacity-50" />
            </button>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => navigateAndClose('/profile')}
                className={navItemClass(currentPath === '/profile')}
              >
                <div className="flex items-center gap-3">
                  <User className="w-4 h-4 shrink-0" />
                  <span>My Profile</span>
                </div>
                <ArrowRight className="w-4 h-4 opacity-50" />
              </button>
            )}
          </div>

          {/* Quick Categories */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Colleges', id: 'colleges', icon: School },
              { label: 'Courses', id: 'courses', icon: GraduationCap },
              { label: 'Careers', id: 'careers', icon: TrendingUp },
              { label: 'Classes', id: 'classes', icon: School },
            ].map((c) => {
              const IconComponent = c.icon;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    if (c.id === 'colleges' || c.id === 'courses' || c.id === 'careers') {
                      onOpenCategoryFilter?.(c.id);
                    } else if (c.id === 'classes') {
                      onOpenClasses?.();
                    }
                    handleClose();
                  }}
                  className="sidebar-anim-item p-2.5 rounded-xl bg-slate-50 dark:bg-[#161c27] border border-slate-200/80 dark:border-white/5 hover:border-amber-400 dark:hover:border-amber-400 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-[#A9B8CA] hover:text-amber-600 dark:hover:text-white transition-all text-left cursor-pointer"
                >
                  <IconComponent className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>{c.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer Controls */}
        <div className="p-4 border-t border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#0B111E] flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white dark:bg-[#161c27] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-[#A9B8CA] hover:text-slate-900 dark:hover:text-white shadow-2xs transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-slate-700" />
                <span>Dark</span>
              </>
            )}
          </button>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => {
                signOut();
                handleClose();
              }}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onOpenSignIn();
                handleClose();
              }}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-950 hover:bg-black text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <User className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};