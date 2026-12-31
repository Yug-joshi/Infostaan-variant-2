import React from 'react';
import { User, Menu, Sun, Moon, ShoppingCart, Bell } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import logoImg from '../assets/logo.png';
import { Link, useLocation } from 'react-router-dom';

interface NavbarProps {
  savedCount: number;
  onOpenSignIn: () => void;
  onOpenMobileSidebar?: () => void;
  onOpenTimetableSidebar: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  savedCount,
  onOpenSignIn,
  onOpenMobileSidebar,
  onOpenTimetableSidebar,
}) => {
  const { theme, toggleTheme } = useTheme();
  const { cartCount } = useCart();
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const currentPath = location.pathname;

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Profile';
  const initials = (user?.name?.trim() || 'S')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <header className="fixed top-0 left-0 right-0 w-full z-[100] bg-white/80 dark:bg-[#0B111E]/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-white/10 transition-colors duration-200">
      <div className="w-full max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3 sm:gap-5">
        <div className="flex items-center justify-start gap-3 shrink-0 min-w-[150px]">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label="Open navigation sidebar"
            className="md:hidden p-2 rounded-xl text-slate-700 dark:text-[#A9B8CA] hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:focus:ring-amber-400/30 cursor-pointer"
          >
            <Menu className="w-6 h-6" />
          </button>

          <Link
            id="navbar-logo-btn"
            to="/"
            className="flex items-center gap-3 transition-opacity hover:opacity-90 text-left focus:outline-none cursor-pointer group"
            aria-label="Go to Infostaan Mumbai homepage"
          >
            <img
              src={logoImg}
              alt="Infostaan Mumbai Logo"
              className="h-8 w-auto object-contain pointer-events-none transition-transform duration-200 group-hover:scale-105"
            />
            <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-[#F4F7FB] hidden sm:block">
              Infostaan<span className="text-[#F59E0B]">.</span>
            </span>
          </Link>
        </div>

        <nav className="hidden md:flex flex-1 items-center justify-center gap-2 lg:gap-6 text-sm font-medium text-slate-600 dark:text-[#A9B8CA] min-w-0 px-2">
          <Link
            to="/"
            aria-current={currentPath === '/' ? 'page' : undefined}
            className={`transition-colors hover:text-slate-900 dark:hover:text-[#F4F7FB] ${currentPath === '/' ? 'text-slate-950 dark:text-white font-bold' : ''
              }`}
          >
            Home
          </Link>
          <Link
            to="/help-me-decide"
            aria-current={currentPath === '/help-me-decide' ? 'page' : undefined}
            className={`transition-colors hover:text-slate-900 dark:hover:text-[#F4F7FB] ${currentPath === '/help-me-decide'
                ? 'text-slate-950 dark:text-white font-bold'
                : ''
              }`}
          >
            Guidance
          </Link>
          <Link
            to="/pdf-resources"
            aria-current={currentPath.startsWith('/pdf-resources') ? 'page' : undefined}
            className={`transition-colors hover:text-slate-900 dark:hover:text-[#F4F7FB] ${currentPath.startsWith('/pdf-resources')
                ? 'text-slate-950 dark:text-white font-bold'
                : ''
              }`}
          >
            PDF Resources
          </Link>
          <Link
            to="/saved"
            aria-current={currentPath === '/saved' ? 'page' : undefined}
            className={`transition-colors hover:text-slate-900 dark:hover:text-[#F4F7FB] flex items-center gap-1.5 ${currentPath === '/saved' ? 'text-slate-950 dark:text-white font-bold' : ''
              }`}
          >
            <span>Saved</span>
            {savedCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950">
                {savedCount}
              </span>
            )}
          </Link>
          <Link
            to="/dashboard"
            aria-current={currentPath === '/dashboard' ? 'page' : undefined}
            className={`transition-colors hover:text-slate-900 dark:hover:text-[#F4F7FB] flex items-center gap-1.5 ${currentPath === '/dashboard'
                ? 'text-slate-950 dark:text-white font-bold'
                : ''
              }`}
          >
            <span>Connect</span>
            <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-amber-500 text-white uppercase tracking-wider">
              One on One
            </span>
          </Link>
        </nav>

        <div className="flex items-center justify-end gap-2.5 sm:gap-4 shrink-0 min-w-[160px]">
          <button
            type="button"
            onClick={onOpenTimetableSidebar}
            aria-label="Open exam timetable notifications"
            title="Exam timetables"
            className="p-2 text-slate-600 dark:text-[#A9B8CA] hover:text-slate-900 dark:hover:text-[#F4F7FB] transition-colors relative rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:focus:ring-amber-400/30 cursor-pointer"
          >
            <Bell className="w-5 h-5" />
          </button>

          <Link
            to="/cart"
            aria-label="Shopping Cart"
            className="p-2 text-slate-600 dark:text-[#A9B8CA] hover:text-slate-900 dark:hover:text-[#F4F7FB] transition-colors relative rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 focus:outline-none"
          >
            <ShoppingCart className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 text-slate-600 dark:text-[#A9B8CA] hover:text-slate-900 dark:hover:text-[#F4F7FB] transition-colors focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:focus:ring-amber-400/30 rounded-xl cursor-pointer"
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? (
              <Moon className="w-5 h-5" />
            ) : (
              <Sun className="w-5 h-5" />
            )}
          </button>

          {isAuthenticated ? (
            <Link
              to="/profile"
              aria-current={currentPath === '/profile' ? 'page' : undefined}
              className="px-4 py-2 rounded-full bg-[#007DCC] hover:bg-[#006cb0] transition-colors text-white text-sm font-bold shadow-sm hidden sm:inline-flex items-center gap-2"
            >
              <span className="w-5 h-5 rounded-full bg-white/20 text-[11px] font-extrabold flex items-center justify-center">
                {initials}
              </span>
              <span>{firstName}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={onOpenSignIn}
              className="px-6 py-2.5 rounded-full bg-slate-950 hover:bg-black transition-colors text-white text-sm font-bold shadow-sm hidden sm:block cursor-pointer"
            >
              Sign In
            </button>
          )}

          {isAuthenticated ? (
            <Link
              to="/profile"
              aria-label="Open student profile"
              className="w-9 h-9 rounded-full bg-[#007DCC] hover:bg-[#006cb0] flex items-center justify-center text-white text-xs font-extrabold sm:hidden"
            >
              {initials}
            </Link>
          ) : (
            <button
              type="button"
              onClick={onOpenSignIn}
              className="w-9 h-9 rounded-full bg-slate-950 hover:bg-black flex items-center justify-center text-white sm:hidden cursor-pointer"
              aria-label="Sign In"
            >
              <User className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};