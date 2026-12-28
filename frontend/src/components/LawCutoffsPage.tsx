import React, { useMemo, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Search, Scale, RotateCcw, ArrowUpRight } from 'lucide-react';
import { LAW_CUTOFFS_2026, LAW_CATEGORY_LABELS } from '../data/cutoffs';
import {
    filterLawColleges,
    formatLawCutoff,
    getLawCutoffValue,
} from '../lib/lawCutoffs';

interface LawCutoffsPageProps {
    onSelectCollege?: (slug: string) => void;
}

const LAW_CATEGORY_OPTIONS = Object.values(LAW_CATEGORY_LABELS);

const LAW_REGION_OPTIONS = [
    'All Mumbai',
    'South Mumbai',
    'Western Suburbs',
    'Central Suburbs',
    'Eastern Suburbs',
    'Harbour / Central-East',
    'Thane',
];

interface PercentileRangePreset {
    id: string;
    label: string;
    min: number;
    max: number;
}

const PERCENTILE_RANGES: PercentileRangePreset[] = [
    { id: '95-100', label: '95–100%', min: 95, max: 100 },
    { id: '90-95', label: '90–95%', min: 90, max: 95 },
    { id: '85-90', label: '85–90%', min: 85, max: 90 },
    { id: '75-85', label: '75–85%', min: 75, max: 85 },
    { id: '60-75', label: '60–75%', min: 60, max: 75 },
    { id: '0-60', label: 'Below 60%', min: 0, max: 60 },
];

export const LawCutoffsPage: React.FC<LawCutoffsPageProps> = ({
    onSelectCollege,
}) => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [category, setCategory] = useState<string>(
        () => searchParams.get('category') || 'Open'
    );
    const [region, setRegion] = useState<string>(
        () => searchParams.get('region') || 'All Mumbai'
    );
    const [percentileInput, setPercentileInput] = useState<string>(
        () => searchParams.get('percentile') || ''
    );
    const [selectedRangeId, setSelectedRangeId] = useState<string | null>(null);
    const [query, setQuery] = useState<string>(
        () => searchParams.get('query') || ''
    );
    const [sortBy, setSortBy] = useState<'highest' | 'lowest'>('highest');

    const focusedId = searchParams.get('focus');

    const parsedPercentile = useMemo(() => {
        const trimmed = percentileInput.trim();
        if (!trimmed) return null;
        const n = parseFloat(trimmed);
        return Number.isFinite(n) ? n : null;
    }, [percentileInput]);

    const activeRange = useMemo(
        () => PERCENTILE_RANGES.find((r) => r.id === selectedRangeId) ?? null,
        [selectedRangeId]
    );

    const colleges = useMemo(() => {
        const base = filterLawColleges(LAW_CUTOFFS_2026, {
            category,
            region,
            percentile: parsedPercentile,
            query: query || undefined,
        });

        const filtered = activeRange
            ? base.filter((entry) => {
                const val = getLawCutoffValue(entry, category);
                if (val === null) return false;
                const isBottomBucket = activeRange.id === '0-60';
                return isBottomBucket
                    ? val >= activeRange.min && val < activeRange.max
                    : val >= activeRange.min && val <= activeRange.max;
            })
            : base;

        return [...filtered].sort((a, b) => {
            const aVal = getLawCutoffValue(a, category) ?? -1;
            const bVal = getLawCutoffValue(b, category) ?? -1;
            return sortBy === 'highest' ? bVal - aVal : aVal - bVal;
        });
    }, [category, region, parsedPercentile, activeRange, query, sortBy]);

    const handleReset = () => {
        setCategory('Open');
        setRegion('All Mumbai');
        setPercentileInput('');
        setSelectedRangeId(null);
        setQuery('');
        setSortBy('highest');
    };

    const handleRangeClick = (range: PercentileRangePreset) => {
        if (selectedRangeId === range.id) {
            setSelectedRangeId(null);
            return;
        }
        setSelectedRangeId(range.id);
        setPercentileInput('');
    };

    return (
        <main className="w-full pt-20 sm:pt-24 pb-20 bg-slate-100 dark:bg-[#070D18] min-h-screen text-slate-900 dark:text-[#F4F7FB] transition-colors duration-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
                <div className="space-y-2 text-left">
                    <button
                        type="button"
                        onClick={() => navigate('/cutoffs')}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 hover:text-[#007DCC] dark:text-[#A9B8CA] dark:hover:text-[#86cfff] transition-colors cursor-pointer"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Back to Cutoffs</span>
                    </button>

                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                        <div>
                            <span className="inline-flex items-center rounded-full bg-amber-100 dark:bg-amber-900/30 px-3 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300 mb-2">
                                Expected 2026 (Infostaan)
                            </span>
                            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                                MH CET Law Cutoffs (3-Year LLB)
                            </h1>
                            <p className="text-sm text-slate-500 dark:text-[#71839A] mt-1">
                                {colleges.length} Mumbai &amp; MMR colleges • Category: {category}
                                {activeRange ? ` • Range: ${activeRange.label}` : ''} • Missing values show “—”
                            </p>
                        </div>

                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as 'highest' | 'lowest')}
                            className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D1828] text-xs sm:text-sm font-semibold focus:outline-none focus:border-[#007DCC] self-start sm:self-auto"
                        >
                            <option value="highest">Sort: Highest Cutoff First</option>
                            <option value="lowest">Sort: Lowest Cutoff First</option>
                        </select>
                    </div>
                </div>

                <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search law colleges, (R2)/(R3) rounds, or MMR city..."
                        className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D1828] text-sm font-medium text-slate-900 dark:text-[#F4F7FB] focus:outline-none focus:border-[#007DCC] shadow-xs"
                    />
                </div>

                <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
                    <aside className="w-full lg:w-[290px] shrink-0 rounded-2xl bg-white dark:bg-[#0D1828] border border-slate-200 dark:border-white/10 p-5 space-y-6 text-left shadow-xs lg:sticky lg:top-24">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
                            <span className="text-sm font-extrabold">Filters</span>
                            <button
                                type="button"
                                onClick={handleReset}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#007DCC] hover:underline cursor-pointer"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Reset
                            </button>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#A9B8CA]">
                                Reservation Category
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                                {LAW_CATEGORY_OPTIONS.map((cat) => {
                                    const active = category === cat;
                                    return (
                                        <button
                                            key={cat}
                                            type="button"
                                            onClick={() => setCategory(cat)}
                                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${active
                                                    ? 'bg-[#007DCC] text-white border-[#007DCC]'
                                                    : 'bg-slate-50 dark:bg-[#162232] text-slate-700 dark:text-[#C5D3E3] border-slate-200 dark:border-white/10 hover:border-[#007DCC]/50'
                                                }`}
                                        >
                                            {cat}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#A9B8CA]">
                                Region / MMR Scope
                            </label>
                            <div className="flex flex-col gap-1.5">
                                {LAW_REGION_OPTIONS.map((reg) => {
                                    const active = region === reg;
                                    return (
                                        <button
                                            key={reg}
                                            type="button"
                                            onClick={() => setRegion(reg)}
                                            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${active
                                                    ? 'bg-[#007DCC]/10 text-[#007DCC] dark:text-[#86cfff] border-[#007DCC]'
                                                    : 'bg-slate-50 dark:bg-[#162232] text-slate-700 dark:text-[#C5D3E3] border-slate-200 dark:border-white/10'
                                                }`}
                                        >
                                            {reg}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#A9B8CA]">
                                    Cutoff / Percentile Filter
                                </label>
                                {(activeRange || parsedPercentile !== null) && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedRangeId(null);
                                            setPercentileInput('');
                                        }}
                                        className="text-[11px] font-semibold text-[#007DCC] hover:underline cursor-pointer"
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-1.5">
                                {PERCENTILE_RANGES.map((range) => {
                                    const active = selectedRangeId === range.id;
                                    return (
                                        <button
                                            key={range.id}
                                            type="button"
                                            onClick={() => handleRangeClick(range)}
                                            className={`py-1.5 px-2 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${active
                                                    ? 'bg-[#007DCC] text-white border-[#007DCC]'
                                                    : 'bg-slate-50 dark:bg-[#162232] text-slate-700 dark:text-[#C5D3E3] border-slate-200 dark:border-white/10 hover:border-[#007DCC]/50'
                                                }`}
                                        >
                                            {range.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="space-y-1 pt-1">
                                <span className="block text-[11px] text-slate-500 dark:text-[#A9B8CA]">
                                    Eligible up to your score (%ile)
                                </span>
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    value={percentileInput}
                                    onChange={(e) => {
                                        setPercentileInput(e.target.value);
                                        if (e.target.value.trim()) {
                                            setSelectedRangeId(null);
                                        }
                                    }}
                                    placeholder="e.g. 94.50"
                                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#162232] text-xs font-semibold text-slate-900 dark:text-[#F4F7FB] placeholder:text-slate-400 focus:outline-none focus:border-[#007DCC]"
                                />
                            </div>
                        </div>
                    </aside>

                    <div className="flex-1 w-full min-w-0">
                        {colleges.length === 0 ? (
                            <div className="p-12 text-center rounded-2xl bg-white dark:bg-[#0D1828] border border-slate-200 dark:border-white/10">
                                <p className="text-base font-bold mb-1">No matching Law colleges found</p>
                                <p className="text-xs text-slate-500 dark:text-[#71839A] mb-4">
                                    Try clearing your percentile or range filter, switching category to Open, or selecting All Mumbai.
                                </p>
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="px-4 py-2 rounded-xl bg-[#007DCC] text-white text-xs font-bold cursor-pointer"
                                >
                                    Reset Filters
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                                {colleges.map((entry) => {
                                    const isFocused = focusedId === entry.id;
                                    const activeCutoff = getLawCutoffValue(entry, category);
                                    const isEligible =
                                        activeCutoff !== null &&
                                        parsedPercentile !== null &&
                                        parsedPercentile >= activeCutoff;
                                    const statusLabel =
                                        activeCutoff === null
                                            ? 'Not available'
                                            : isEligible
                                                ? 'Eligible'
                                                : 'Exp. 2026';

                                    return (
                                        <article
                                            key={entry.id}
                                            onClick={() => onSelectCollege?.(entry.id)}
                                            className={`group flex flex-col overflow-hidden rounded-2xl bg-white dark:bg-[#0D1828] border transition-all duration-200 cursor-pointer text-left shadow-xs hover:-translate-y-0.5 hover:shadow-md ${isFocused
                                                    ? 'border-[#007DCC] ring-2 ring-[#007DCC]/30'
                                                    : 'border-slate-200/90 dark:border-white/10 hover:border-[#007DCC]/50'
                                                }`}
                                        >
                                            <div className="relative h-20 w-full bg-gradient-to-r from-[#091540] via-[#0B3366] to-[#007DCC] px-4 py-3 flex items-center justify-between overflow-hidden">
                                                <Scale className="w-16 h-16 text-white/10 absolute -right-2 -bottom-3 pointer-events-none" />
                                                <div className="relative flex items-center gap-2 min-w-0">
                                                    <span className="px-2 py-0.5 rounded-md bg-white/15 border border-white/20 text-white text-[10px] font-bold uppercase tracking-wider shrink-0">
                                                        3-Yr LLB
                                                    </span>
                                                    <span className="text-[11px] font-semibold text-sky-100/90 truncate">
                                                        {entry.year} Expected
                                                    </span>
                                                </div>
                                                <span className="relative px-2 py-0.5 rounded-md bg-slate-950/35 text-white text-[10px] font-bold tabular-nums shrink-0">
                                                    #{entry.srNo}
                                                </span>
                                            </div>

                                            <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                                                <div className="space-y-1.5 min-w-0">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <h2 className="text-[15px] font-bold leading-snug text-slate-900 dark:text-[#F4F7FB] group-hover:text-[#007DCC] dark:group-hover:text-[#86cfff] transition-colors line-clamp-2">
                                                            {entry.collegeName}
                                                        </h2>
                                                        <ArrowUpRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-[#007DCC] transition-colors mt-0.5" />
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-[#A9B8CA]">
                                                        <MapPin className="w-3.5 h-3.5 shrink-0 text-[#007DCC]" />
                                                        <span className="truncate">{entry.city}</span>
                                                    </div>
                                                </div>

                                                <div className="rounded-xl bg-slate-50 dark:bg-[#132033] border border-slate-200/80 dark:border-white/10 p-3 flex items-end justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                                                            {category} Cutoff
                                                        </span>
                                                        <span className="text-2xl font-black tracking-tight text-[#007DCC] dark:text-[#51dcbc] tabular-nums">
                                                            {formatLawCutoff(activeCutoff)}
                                                        </span>
                                                    </div>

                                                    <span
                                                        className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide shrink-0 ${activeCutoff === null
                                                                ? 'bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                                                                : isEligible
                                                                    ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300'
                                                                    : 'bg-amber-100/90 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300'
                                                            }`}
                                                    >
                                                        {statusLabel}
                                                    </span>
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
        </main>
    );
};