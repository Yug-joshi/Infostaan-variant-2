import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Phone, MapPin, BookOpen, LogOut, ShoppingBag, Bookmark, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface ProfileScreenProps {
    savedCount: number;
    onToast: (message: string, kind?: 'success' | 'info') => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ savedCount, onToast }) => {
    const navigate = useNavigate();
    const { user, isAuthenticated, openSignIn, updateProfile, signOut } = useAuth();

    const [name, setName] = useState(user?.name ?? '');
    const [phone, setPhone] = useState(user?.phone ?? '');
    const [commuteBase, setCommuteBase] = useState(user?.commuteBase ?? 'Borivali / Western Line');
    const [stream, setStream] = useState(user?.stream ?? 'Commerce & CA / Finance');
    const [savedNotice, setSavedNotice] = useState(false);

    useEffect(() => {
        if (!isAuthenticated) {
            openSignIn('Sign in to view and manage your student profile.', {
                type: 'navigate',
                path: '/profile',
            });
            navigate('/', { replace: true });
        }
    }, [isAuthenticated, openSignIn, navigate]);

    useEffect(() => {
        if (user) {
            setName(user.name);
            setPhone(user.phone ?? '');
            setCommuteBase(user.commuteBase);
            setStream(user.stream);
        }
    }, [user]);

    if (!isAuthenticated || !user) return null;

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        updateProfile({
            name: name.trim() || user.name,
            phone: phone.trim() || undefined,
            commuteBase,
            stream,
        });
        setSavedNotice(true);
        onToast('Profile updated', 'success');
        setTimeout(() => setSavedNotice(false), 1500);
    };

    const handleSignOut = () => {
        signOut();
        onToast('Signed out', 'info');
        navigate('/', { replace: true });
    };

    return (
        <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 pt-24 pb-16 space-y-6 text-left">
            <div className="rounded-2xl bg-white dark:bg-[#0D1828] border border-slate-200 dark:border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-[#007DCC] text-white flex items-center justify-center text-xl font-extrabold shrink-0">
                        {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold">{user.name}</h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-[#A9B8CA] flex items-center gap-1.5 mt-0.5">
                            <Mail className="w-3.5 h-3.5" /> {user.email}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => navigate('/saved')}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                    >
                        <Bookmark className="w-3.5 h-3.5 text-[#007DCC]" /> Saved ({savedCount})
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/my-purchases')}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                    >
                        <ShoppingBag className="w-3.5 h-3.5 text-[#007DCC]" /> Purchases
                    </button>
                    <button
                        type="button"
                        onClick={handleSignOut}
                        className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-rose-100 cursor-pointer"
                    >
                        <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                </div>
            </div>

            <form
                onSubmit={handleSave}
                className="rounded-2xl bg-white dark:bg-[#0D1828] border border-slate-200 dark:border-white/10 p-6 space-y-4 shadow-sm"
            >
                <h2 className="text-base font-bold flex items-center gap-2">
                    <User className="w-4 h-4 text-[#007DCC]" /> Student Preferences
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 dark:text-[#A9B8CA] mb-1">
                            Display Name
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#141E2E] px-3.5 py-2.5 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 dark:text-[#A9B8CA] mb-1">
                            Phone Number
                        </label>
                        <div className="relative">
                            <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="+91 98XXX XXXXX"
                                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#141E2E] pl-10 pr-3.5 py-2.5 text-sm"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 dark:text-[#A9B8CA] mb-1 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" /> Commute Base
                        </label>
                        <select
                            value={commuteBase}
                            onChange={(e) => setCommuteBase(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#141E2E] px-3.5 py-2.5 text-sm"
                        >
                            <option value="Borivali / Western Line">Borivali / Western Line</option>
                            <option value="Andheri / Western & Metro">Andheri / Western &amp; Metro</option>
                            <option value="Dadar / Western & Central Junction">Dadar / Western &amp; Central Junction</option>
                            <option value="Thane / Central Line">Thane / Central Line</option>
                            <option value="Vashi / Harbour Line">Vashi / Harbour Line</option>
                            <option value="Churchgate / South Mumbai">Churchgate / South Mumbai</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 dark:text-[#A9B8CA] mb-1 flex items-center gap-1">
                            <BookOpen className="w-3.5 h-3.5" /> Target Stream
                        </label>
                        <select
                            value={stream}
                            onChange={(e) => setStream(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#141E2E] px-3.5 py-2.5 text-sm"
                        >
                            <option value="Commerce & CA / Finance">Commerce &amp; CA / Finance</option>
                            <option value="Management & Business">Management &amp; Business</option>
                            <option value="Technology & Data">Technology &amp; Data</option>
                            <option value="Media & Mass Communication">Media &amp; Mass Communication</option>
                        </select>
                    </div>
                </div>

                <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#007DCC] hover:bg-[#006cb0] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                    {savedNotice ? <Check className="w-4 h-4" /> : null}
                    <span>{savedNotice ? 'Saved' : 'Save Profile'}</span>
                </button>
            </form>
        </main>
    );
};