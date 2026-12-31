import React from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function useAuthActions() {
  const { openSignIn, login, createAccount, signOut, user, isAuthenticated } = useAuth();

  const promptLogin = (reason?: string) => openSignIn(reason);

  const handleSignOut = (onAfterSignOut?: () => void) => {
    signOut();
    onAfterSignOut?.();
  };

  return {
    user,
    isAuthenticated,
    promptLogin,
    login,
    createAccount,
    signOut: handleSignOut,
  };
}

export const SignOutButton: React.FC<{
  className?: string;
  onSignedOut?: () => void;
}> = ({ className = '', onSignedOut }) => {
  const { isAuthenticated, signOut } = useAuth();
  if (!isAuthenticated) return null;

  return React.createElement(
    'button',
    {
      type: 'button',
      onClick: () => {
        signOut();
        onSignedOut?.();
      },
      className: `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-300 text-xs font-semibold hover:bg-rose-100 cursor-pointer ${className}`,
    },
    React.createElement(LogOut, { className: 'w-3.5 h-3.5' }),
    React.createElement('span', null, 'Sign Out')
  );
};