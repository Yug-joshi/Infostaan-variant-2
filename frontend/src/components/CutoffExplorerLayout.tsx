import React, { useEffect, useState } from 'react';
import {
    ArrowLeft,
    ArrowUpRight,
    MapPin,
    RotateCcw,
    Search,
    SlidersHorizontal,
    X,
} from 'lucide-react';

export interface CutoffFilterChip {
    id: string;
    label: string;
    onRemove: () => void;
}

export interface CutoffCardItem {
    id: string;
    title: string;
    subtitle: string;
    badgeText: string;
    yearText?: string;
    indexLabel?: string;
    metricLabel: string;
    metricValue: string;
    statusText?: string;
    statusTone?: 'neutral' | 'success' | 'warning';
    isFocused?: boolean;
    onClick?: () => void;
}

export interface CutoffSortOption {
    value: string;
    label: string;
}

interface CutoffExplorerLayoutProps {
    backLabel: string;
    onBack: () => void;
    eyebrowText: string;
    eyebrowTone?: 'amber' | 'blue';
    title: string;
    summaryText: string;
    searchQuery: string;
    onSearchChange: (val: string) => void;
    searchPlaceholder: string;
    sortValue: string;
    onSortChange: (val: string) => void;
    sortOptions: CutoffSortOption[];
    chips: CutoffFilterChip[];
    activeFilterCount: number;
    onResetFilters: () => void;
    sidebarContent: React.ReactNode;
    drawerTitle?: string;
    items: CutoffCardItem[];
    emptyTitle: string;
    emptyDescription: string;
    headerIcon: React.ElementType;
}

const STATUS_STYLES: Record<NonNullable<CutoffCardItem['statusTone']>, string> = {
    neutral: 'bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300',
    success: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300',
    warning: 'bg-amber-100/90 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300',
};

export const CutoffExplorerLayout: React.FC<CutoffExplorerLayoutProps> = ({
    backLabel,
    onBack,
    eyebrowText,
    eyebrowTone = 'blue',
    title,
    summaryText,
    searchQuery,
    onSearchChange,
    searchPlaceholder,
    sortValue,
    onSortChange,
    sortOptions,
    chips,
    activeFilterCount,
    onResetFilters,
    sidebarContent,
    drawerTitle = 'Filters',
    items,
    emptyTitle,
    emptyDescription,
    headerIcon: HeaderIcon,
}) => {
    const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

    useEffect(() => {
        if (!isMobileDrawerOpen) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prevOverflow;
        };
    }, [isMobileDrawerOpen]);

    const eyebrowClass =
        eyebrowTone === 'amber'
            ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300'
            : 'bg-[#007DCC]/10 dark:bg-[#007DCC]/25 text-[#007DCC] dark:text-[#86cfff]';

    return (
        <main className="w-full pt-20 sm:pt-24 pb-20 bg-slate-100 dark:bg-[#070D18] min-h-screen text-slate-900 dark:text-[#F4F7FB] transition-colors duration-200">
            <div className="max-w-[1380px] mx-auto px-3.5 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
                {/* Header */}
                <div className="space-y-2 text-left">
                    <button
                        type="button"
                        onClick={onBack}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 hover:text-[#007DCC] dark:text-[#A9B8CA] dark:hover:text-[#86cfff] transition-colors cursor-pointer"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>{backLabel}</span>
                    </button>

                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <div className="min-w-0">
                            <span
                                className={`inline-flex items-center rounded-full px-3 py-0.5 text-[11px] font-bold mb-2 ${eyebrowClass}`}
                            >
                                {eyebrowText}
                            </span>
                            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                                {title}
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-[#71839A] mt-1">
                                {summaryText}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={() => setIsMobileDrawerOpen(true)}
                                className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0D1828] text-xs sm:text-sm font-bold cursor-pointer"
                            >
                                <SlidersHorizontal className="w-4 h-4 text-[#007DCC]" />
                                <span>Filters</span>
                                {activeFilterCount > 0 && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-[#007DCC] text-white text-[10px] tabular-nums">
                                        {activeFilterCount}
                                    </span>
                                )}
                            </button>

                            <select
                                value={sortValue}
                                onChange={(e) => onSortChange(e.target.value)}
                                aria-label="Sort cutoffs"
                                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D1828] text-xs sm:text-sm font-semibold focus:outline-none focus:border-[#007DCC] cursor-pointer"
                            >
                                {sortOptions.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {/* Search + Active Chips */}
                <div className="space-y-3">
                    <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder={searchPlaceholder}
                            className="w-full pl-11 pr-10 py-2.5 sm:py-3 rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D1828] text-sm font-medium text-slate-900 dark:text-[#F4F7FB] focus:outline-none focus:border-[#007DCC] shadow-xs"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => onSearchChange('')}
                                aria-label="Clear search query"
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>

                    {chips.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                            {chips.map((chip) => (
                                <button
                                    key={chip.id}
                                    type="button"
                                    onClick={chip.onRemove}
                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#007DCC]/10 text-[#007DCC] dark:text-[#86cfff] text-xs font-bold cursor-pointer"
                                >
                                    <span>{chip.label}</span>
                                    <X className="w-3 h-3" />
                                </button>
                            ))}
                            <button
                                type="button"
                                onClick={onResetFilters}
                                className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white underline ml-1 cursor-pointer"
                            >
                                Clear all
                            </button>
                        </div>
                    )}
                </div>

                {/* Sidebar + Compact Responsive Cards Grid */}
                <div className="flex flex-col lg:flex-row gap-6 lg:gap-7 items-start">
                    <aside className="hidden lg:block w-[272px] shrink-0 rounded-2xl bg-white dark:bg-[#0D1828] border border-slate-200 dark:border-white/10 p-5 text-left shadow-xs sticky top-24 max-h-[calc(100vh-7.5rem)] overflow-y-auto [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-white/20 [&::-webkit-scrollbar-track]:bg-transparent">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3 mb-5 sticky top-0 bg-white dark:bg-[#0D1828] z-10">
                            <span className="text-sm font-extrabold">Filters</span>
                            <button
                                type="button"
                                onClick={onResetFilters}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#007DCC] hover:underline cursor-pointer"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Reset
                            </button>
                        </div>
                        {sidebarContent}
                    </aside>

                    <div className="flex-1 w-full min-w-0">
                        {items.length === 0 ? (
                            <div className="p-10 sm:p-14 text-center rounded-2xl bg-white dark:bg-[#0D1828] border border-slate-200 dark:border-white/10">
                                <p className="text-base sm:text-lg font-bold mb-1">{emptyTitle}</p>
                                <p className="text-xs sm:text-sm text-slate-500 dark:text-[#71839A] mb-5 max-w-md mx-auto">
                                    {emptyDescription}
                                </p>
                                <button
                                    type="button"
                                    onClick={onResetFilters}
                                    className="px-5 py-2.5 rounded-xl bg-[#007DCC] hover:bg-[#006BB0] text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
                                >
                                    Reset Filters
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                                {items.map((item) => {
                                    const tone = item.statusTone ?? 'neutral';
                                    const isInteractive = Boolean(item.onClick);

                                    return (
                                        <article
                                            key={item.id}
                                            onClick={item.onClick}
                                            onKeyDown={(e) => {
                                                if (!isInteractive) return;
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault();
                                                    item.onClick?.();
                                                }
                                            }}
                                            tabIndex={isInteractive ? 0 : undefined}
                                            role={isInteractive ? 'button' : undefined}
                                            className={`group h-full flex flex-col overflow-hidden rounded-xl sm:rounded-2xl bg-white dark:bg-[#0D1828] border transition-all duration-150 text-left shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#007DCC] ${isInteractive ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md' : ''
                                                } ${item.isFocused
                                                    ? 'border-[#007DCC] ring-2 ring-[#007DCC]/30'
                                                    : 'border-slate-200/90 dark:border-white/10 hover:border-[#007DCC]/50'
                                                }`}
                                        >
                                            {/* Slim Banner */}
                                            <div className="relative h-11 sm:h-12 w-full shrink-0 bg-gradient-to-r from-[#091540] via-[#0B3366] to-[#007DCC] px-2.5 sm:px-3.5 flex items-center justify-between gap-1.5 overflow-hidden">
                                                <HeaderIcon className="w-10 h-10 text-white/10 absolute -right-1.5 -bottom-2 pointer-events-none" />
                                                <div className="relative flex items-center gap-1.5 min-w-0">
                                                    <span className="px-1.5 py-0.5 rounded bg-white/15 border border-white/20 text-white text-[9px] sm:text-[10px] font-bold uppercase tracking-wider shrink-0">
                                                        {item.badgeText}
                                                    </span>
                                                    {item.yearText && (
                                                        <span className="hidden sm:inline text-[10px] font-medium text-sky-100/90 truncate">
                                                            {item.yearText}
                                                        </span>
                                                    )}
                                                </div>
                                                {item.indexLabel && (
                                                    <span className="relative px-1.5 py-0.5 rounded bg-slate-950/35 text-white text-[9px] sm:text-[10px] font-bold tabular-nums shrink-0">
                                                        {item.indexLabel}
                                                    </span>
                                                )}
                                            </div>

                                            {/* Compact Body */}
                                            <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-2.5 min-w-0">
                                                <div className="space-y-1 min-w-0">
                                                    <div className="flex items-start justify-between gap-1.5">
                                                        <h2 className="text-[13px] sm:text-sm font-bold leading-snug text-slate-900 dark:text-[#F4F7FB] group-hover:text-[#007DCC] dark:group-hover:text-[#86cfff] transition-colors line-clamp-2 break-words">
                                                            {item.title}
                                                        </h2>
                                                        {isInteractive && (
                                                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-[#007DCC] transition-colors mt-0.5 hidden sm:block" />
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-[#A9B8CA] min-w-0">
                                                        <MapPin className="w-3 h-3 shrink-0 text-[#007DCC]" />
                                                        <span className="truncate">{item.subtitle}</span>
                                                    </div>
                                                </div>

                                                {/* Compact Metric Row */}
                                                <div className="pt-2 border-t border-slate-100 dark:border-white/10 flex items-end justify-between gap-1.5">
                                                    <div className="min-w-0">
                                                        <span className="block text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#94A3B8] truncate">
                                                            {item.metricLabel}
                                                        </span>
                                                        <span className="text-base sm:text-lg font-black tracking-tight text-[#007DCC] dark:text-[#51dcbc] tabular-nums leading-tight">
                                                            {item.metricValue}
                                                        </span>
                                                    </div>

                                                    {item.statusText && (
                                                        <span
                                                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide whitespace-nowrap shrink-0 ${STATUS_STYLES[tone]}`}
                                                        >
                                                            {item.statusText}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Mobile Drawer */}
            {isMobileDrawerOpen && (
                <div className="fixed inset-0 z-[110] lg:hidden flex justify-end">
                    <div
                        className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs"
                        onClick={() => setIsMobileDrawerOpen(false)}
                    />
                    <div className="relative w-full max-w-sm h-full bg-white dark:bg-[#0D1828] border-l border-slate-200 dark:border-white/10 shadow-2xl flex flex-col">
                        <div className="px-5 py-4 border-b border-slate-100 dark:border-white/10 flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-2">
                                <span className="text-base font-extrabold">{drawerTitle}</span>
                                {activeFilterCount > 0 && (
                                    <span className="px-2 py-0.5 rounded-full bg-[#007DCC]/15 text-[#007DCC] dark:text-[#86cfff] text-[11px] font-bold tabular-nums">
                                        {activeFilterCount}
                                    </span>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsMobileDrawerOpen(false)}
                                aria-label="Close filters drawer"
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 text-left">{sidebarContent}</div>

                        <div className="p-4 border-t border-slate-100 dark:border-white/10 flex items-center gap-2.5 shrink-0">
                            <button
                                type="button"
                                onClick={onResetFilters}
                                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-bold cursor-pointer"
                            >
                                Reset
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsMobileDrawerOpen(false)}
                                className="flex-1 py-2.5 rounded-xl bg-[#007DCC] hover:bg-[#006BB0] text-white text-xs font-bold cursor-pointer"
                            >
                                Show {items.length} Result{items.length === 1 ? '' : 's'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
};