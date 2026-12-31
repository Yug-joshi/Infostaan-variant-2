import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export interface AuthUser {
    id: string;
    name: string;
    email: string;
    phone?: string;
    commuteBase: string;
    stream: string;
    signedInAt: string;
}

interface StoredAccount extends AuthUser {
    password: string;
}

export type PendingAuthAction =
    | { type: 'navigate'; path: string }
    | { type: 'callback'; run: () => void };

export interface LoginInput {
    email: string;
    password: string;
}

export interface CreateAccountInput {
    name: string;
    email: string;
    password: string;
    phone?: string;
    commuteBase: string;
    stream: string;
}

interface AuthContextValue {
    user: AuthUser | null;
    isAuthenticated: boolean;
    isSignInOpen: boolean;
    authPromptReason: string | null;
    openSignIn: (reason?: string, pendingAction?: PendingAuthAction) => void;
    closeSignIn: () => void;
    login: (input: LoginInput) => { ok: true; user: AuthUser } | { ok: false; error: string };
    createAccount: (
        input: CreateAccountInput
    ) => { ok: true; user: AuthUser } | { ok: false; error: string };
    updateProfile: (patch: Partial<Omit<AuthUser, 'id' | 'email' | 'signedInAt'>>) => void;
    signOut: () => void;
    guardAction: (reason: string, action: PendingAuthAction) => boolean;
}

const AUTH_SESSION_KEY = 'infostaan_auth_user_v1';
const AUTH_ACCOUNTS_KEY = 'infostaan_accounts_v1';

const AuthContext = createContext<AuthContextValue | null>(null);

function readAccounts(): StoredAccount[] {
    if (typeof window === 'undefined') return [];
    try {
        const raw = localStorage.getItem(AUTH_ACCOUNTS_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeAccounts(accounts: StoredAccount[]): void {
    try {
        localStorage.setItem(AUTH_ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch (err) {
        console.error('Failed to save accounts', err);
    }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<AuthUser | null>(() => {
        if (typeof window === 'undefined') return null;
        try {
            const raw = localStorage.getItem(AUTH_SESSION_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed.email === 'string' ? parsed : null;
        } catch {
            return null;
        }
    });

    const [isSignInOpen, setIsSignInOpen] = useState(false);
    const [authPromptReason, setAuthPromptReason] = useState<string | null>(null);
    const [pendingAction, setPendingAction] = useState<PendingAuthAction | null>(null);

    useEffect(() => {
        try {
            if (user) {
                localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(user));
            } else {
                localStorage.removeItem(AUTH_SESSION_KEY);
            }
        } catch (err) {
            console.error('Failed to persist auth session', err);
        }
    }, [user]);

    const openSignIn = useCallback((reason?: string, action?: PendingAuthAction) => {
        setAuthPromptReason(reason ?? null);
        setPendingAction(action ?? null);
        setIsSignInOpen(true);
    }, []);

    const closeSignIn = useCallback(() => {
        setIsSignInOpen(false);
        setAuthPromptReason(null);
        setPendingAction(null);
    }, []);

    const completeSession = useCallback(
        (activeUser: AuthUser) => {
            setUser(activeUser);
            setIsSignInOpen(false);
            setAuthPromptReason(null);

            const actionToRun = pendingAction;
            setPendingAction(null);
            if (actionToRun) {
                queueMicrotask(() => {
                    if (actionToRun.type === 'callback') actionToRun.run();
                });
            }
        },
        [pendingAction]
    );

    const login = useCallback(
        ({ email, password }: LoginInput) => {
            const normalizedEmail = email.trim().toLowerCase();
            const accounts = readAccounts();
            const match = accounts.find((acc) => acc.email === normalizedEmail);

            if (match) {
                if (match.password !== password) {
                    return { ok: false as const, error: 'Incorrect password for this email.' };
                }
                const { password: _pw, ...sessionUser } = match;
                const nextUser: AuthUser = {
                    ...sessionUser,
                    signedInAt: new Date().toISOString(),
                };
                completeSession(nextUser);
                return { ok: true as const, user: nextUser };
            }

            // First-time sign-in creates a lightweight local session if no account exists yet
            const fallbackName =
                normalizedEmail
                    .split('@')[0]
                    .replace(/[._-]+/g, ' ')
                    .replace(/\b\w/g, (c) => c.toUpperCase()) || 'Student';

            const newAccount: StoredAccount = {
                id: `stu_${Date.now()}`,
                name: fallbackName,
                email: normalizedEmail,
                password,
                commuteBase: 'Borivali / Western Line',
                stream: 'Commerce & CA / Finance',
                signedInAt: new Date().toISOString(),
            };
            writeAccounts([newAccount, ...accounts]);

            const { password: _pw, ...sessionUser } = newAccount;
            completeSession(sessionUser);
            return { ok: true as const, user: sessionUser };
        },
        [completeSession]
    );

    const createAccount = useCallback(
        (input: CreateAccountInput) => {
            const normalizedEmail = input.email.trim().toLowerCase();
            const accounts = readAccounts();

            if (accounts.some((acc) => acc.email === normalizedEmail)) {
                return {
                    ok: false as const,
                    error: 'An account with this email already exists. Switch to Log In.',
                };
            }

            const newAccount: StoredAccount = {
                id: `stu_${Date.now()}`,
                name: input.name.trim() || 'Student',
                email: normalizedEmail,
                password: input.password,
                phone: input.phone?.trim() || undefined,
                commuteBase: input.commuteBase,
                stream: input.stream,
                signedInAt: new Date().toISOString(),
            };

            writeAccounts([newAccount, ...accounts]);

            const { password: _pw, ...sessionUser } = newAccount;
            completeSession(sessionUser);
            return { ok: true as const, user: sessionUser };
        },
        [completeSession]
    );

    const updateProfile = useCallback(
        (patch: Partial<Omit<AuthUser, 'id' | 'email' | 'signedInAt'>>) => {
            setUser((prev) => {
                if (!prev) return prev;
                const updated = { ...prev, ...patch };
                const accounts = readAccounts().map((acc) =>
                    acc.email === updated.email ? { ...acc, ...patch } : acc
                );
                writeAccounts(accounts);
                return updated;
            });
        },
        []
    );

    const signOut = useCallback(() => {
        setUser(null);
        setPendingAction(null);
        setAuthPromptReason(null);
    }, []);

    const guardAction = useCallback(
        (reason: string, action: PendingAuthAction) => {
            if (user) {
                if (action.type === 'callback') action.run();
                return true;
            }
            openSignIn(reason, action);
            return false;
        },
        [user, openSignIn]
    );

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: Boolean(user),
                isSignInOpen,
                authPromptReason,
                openSignIn,
                closeSignIn,
                login,
                createAccount,
                updateProfile,
                signOut,
                guardAction,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = (): AuthContextValue => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
    return ctx;
};