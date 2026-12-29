import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Scale } from 'lucide-react';
import { LAW_CUTOFFS_2026, LAW_CATEGORY_LABELS } from '../data/cutoffs';
import {
    filterLawColleges,
    formatLawCutoff,
    getLawCutoffValue,
} from '../lib/lawCutoffs';
import {
    CutoffExplorerLayout,
    type CutoffCardItem,
    type CutoffFilterChip,
} from './CutoffExplorerLayout';

export interface LawCutoffsPageProps {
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
    const [searchParams, setSearchParams] = useSearchParams();

    const [category, setCategory] = useState<string>(
        () => searchParams.get('category') || 'Open'
    );
    const [region, setRegion] = useState<string>(
        () => searchParams.get('region') || 'All Mumbai'
    );
    const [percentileInput, setPercentileInput] = useState<string>(
        () => searchParams.get('percentile') || ''
    );
    const [selectedRangeId, setSelectedRangeId] = useState<string | null>(
        () => searchParams.get('range') || null
    );
    const [query, setQuery] = useState<string>(
        () => searchParams.get('query') || ''
    );
    const [sortBy, setSortBy] = useState<'highest' | 'lowest'>(() =>
        searchParams.get('sort') === 'lowest' ? 'lowest' : 'highest'
    );

    const focusedId = searchParams.get('focus');

    useEffect(() => {
        const next = new URLSearchParams();
        if (category && category !== 'Open') next.set('category', category);
        if (region && region !== 'All Mumbai') next.set('region', region);
        if (percentileInput.trim()) next.set('percentile', percentileInput.trim());
        if (selectedRangeId) next.set('range', selectedRangeId);
        if (query.trim()) next.set('query', query.trim());
        if (sortBy !== 'highest') next.set('sort', sortBy);
        if (focusedId) next.set('focus', focusedId);

        if (searchParams.toString() !== next.toString()) {
            setSearchParams(next, { replace: true });
        }
    }, [
        category,
        region,
        percentileInput,
        selectedRangeId,
        query,
        sortBy,
        focusedId,
        searchParams,
        setSearchParams,
    ]);

    const parsedPercentile = useMemo(() => {
        const trimmed = percentileInput.trim();
        if (!trimmed) return null;
        const n = parseFloat(trimmed);
        return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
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

    const handleReset = useCallback(() => {
        setCategory('Open');
        setRegion('All Mumbai');
        setPercentileInput('');
        setSelectedRangeId(null);
        setQuery('');
        setSortBy('highest');
    }, []);

    const handleRangeClick = useCallback((range: PercentileRangePreset) => {
        setSelectedRangeId((prev) => (prev === range.id ? null : range.id));
        setPercentileInput('');
    }, []);

    const chips: CutoffFilterChip[] = useMemo(() => {
        const list: CutoffFilterChip[] = [];
        if (category !== 'Open') {
            list.push({
                id: 'category',
                label: `Category: ${category}`,
                onRemove: () => setCategory('Open'),
            });
        }
        if (region !== 'All Mumbai') {
            list.push({
                id: 'region',
                label: `Region: ${region}`,
                onRemove: () => setRegion('All Mumbai'),
            });
        }
        if (activeRange) {
            list.push({
                id: 'range',
                label: `Range: ${activeRange.label}`,
                onRemove: () => setSelectedRangeId(null),
            });
        }
        if (parsedPercentile !== null) {
            list.push({
                id: 'percentile',
                label: `≤ ${parsedPercentile}%ile`,
                onRemove: () => setPercentileInput(''),
            });
        }
        return list;
    }, [category, region, activeRange, parsedPercentile]);

    const activeFilterCount = chips.length + (query.trim() ? 1 : 0);

    const items: CutoffCardItem[] = useMemo(
        () =>
            colleges.map((entry) => {
                const activeCutoff = getLawCutoffValue(entry, category);
                const isEligible =
                    activeCutoff !== null &&
                    parsedPercentile !== null &&
                    parsedPercentile >= activeCutoff;

                return {
                    id: entry.id,
                    title: entry.collegeName,
                    subtitle: entry.city,
                    badgeText: '3-Yr LLB',
                    yearText: `${entry.year} Expected`,
                    indexLabel: `#${entry.srNo}`,
                    metricLabel: `${category} Cutoff`,
                    metricValue: formatLawCutoff(activeCutoff),
                    statusText:
                        activeCutoff === null
                            ? 'Not available'
                            : isEligible
                                ? 'Eligible'
                                : 'Exp. 2026',
                    statusTone:
                        activeCutoff === null
                            ? 'neutral'
                            : isEligible
                                ? 'success'
                                : 'warning',
                    isFocused: focusedId === entry.id,
                    onClick: onSelectCollege ? () => onSelectCollege(entry.id) : undefined,
                };
            }),
        [colleges, category, parsedPercentile, focusedId, onSelectCollege]
    );

    const sidebarContent = (
        <div className="space-y-6">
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
                                aria-pressed={active}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${active
                                    ? 'bg-[#007DCC] text-white border-[#007DCC] shadow-xs'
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
                                aria-pressed={active}
                                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${active
                                    ? 'bg-[#007DCC]/10 text-[#007DCC] dark:text-[#86cfff] border-[#007DCC]'
                                    : 'bg-slate-50 dark:bg-[#162232] text-slate-700 dark:text-[#C5D3E3] border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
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
                                aria-pressed={active}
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

                <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                        <label
                            htmlFor="law-percentile-input"
                            className="text-[11px] text-slate-500 dark:text-[#A9B8CA]"
                        >
                            Eligible up to your score (%ile)
                        </label>
                        {parsedPercentile !== null && (
                            <span className="text-[11px] font-bold text-[#007DCC] dark:text-[#86cfff] tabular-nums">
                                {parsedPercentile.toFixed(2)}%
                            </span>
                        )}
                    </div>
                    <input
                        id="law-percentile-input"
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={percentileInput}
                        onChange={(e) => {
                            const raw = e.target.value;
                            setPercentileInput(raw);
                            if (raw.trim()) {
                                setSelectedRangeId(null);
                            }
                        }}
                        placeholder="e.g. 94.50"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#162232] text-xs font-semibold text-slate-900 dark:text-[#F4F7FB] placeholder:text-slate-400 focus:outline-none focus:border-[#007DCC]"
                    />
                    <input
                        type="range"
                        min="0"
                        max="100"
                        step="0.5"
                        aria-label="Percentile eligibility slider"
                        value={parsedPercentile ?? 90}
                        onChange={(e) => {
                            setPercentileInput(e.target.value);
                            setSelectedRangeId(null);
                        }}
                        className="w-full accent-[#007DCC] cursor-pointer"
                    />
                </div>
            </div>
        </div>
    );

    const summaryText = `${colleges.length} Mumbai & MMR colleges • Category: ${category}${activeRange ? ` • Range: ${activeRange.label}` : ''
        }${parsedPercentile !== null ? ` • ≤ ${parsedPercentile}%ile` : ''} • Missing values show “—”`;

    return (
        <CutoffExplorerLayout
            backLabel="Back to Cutoffs"
            onBack={() => navigate('/cutoffs')}
            eyebrowText="Expected 2026 (Infostaan)"
            eyebrowTone="amber"
            title="MH CET Law Cutoffs (3-Year LLB)"
            summaryText={summaryText}
            searchQuery={query}
            onSearchChange={setQuery}
            searchPlaceholder="Search law colleges, (R2)/(R3) rounds, or MMR city..."
            sortValue={sortBy}
            onSortChange={(val) => setSortBy(val as 'highest' | 'lowest')}
            sortOptions={[
                { value: 'highest', label: 'Sort: Highest Cutoff First' },
                { value: 'lowest', label: 'Sort: Lowest Cutoff First' },
            ]}
            chips={chips}
            activeFilterCount={activeFilterCount}
            onResetFilters={handleReset}
            sidebarContent={sidebarContent}
            drawerTitle="Filter Law Cutoffs"
            items={items}
            emptyTitle="No matching Law colleges found"
            emptyDescription="Try clearing your percentile or range filter, switching category to Open, or selecting All Mumbai."
            headerIcon={Scale}
        />
    );
};

export default LawCutoffsPage;