import React, { useState, useMemo, useEffect, useRef } from 'react';
import { X, Search, ArrowRight, ArrowLeft, Activity, SlidersHorizontal, CheckCircle2, MapPin, BookOpen, Cpu } from 'lucide-react';
import { FYJC_CUTOFFS } from '../data/fyjcCutoffs';
import { LAW_CUTOFFS_2026, LAW_CATEGORY_LABELS } from '../data/cutoffs';
import { filterLawColleges, formatLawCutoff, getLawCutoffValue } from '../lib/lawCutoffs';
import { LawCutoffStatus } from './LawCutoffStatus';
import { PercentageScale } from './PercentageScale';
import { getCategoryAccent } from '../lib/categoryAccents';
import { useTheme } from '../context/ThemeContext';
import { getCollegeRegion, parseMultiValue } from '../lib/categoryFilters';
import { getCollegeGroupingKey } from '../lib/collegeData';
import {
  ENGINEERING_MODAL_REGIONS,
  ENGINEERING_BRANCH_GROUPS,
  ENGINEERING_PERCENTILE_RANGES,
} from '../lib/engineeringCutoffs';

interface CutoffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCollege: (id: string) => void;
  onApplyFilters?: (filters: {
    educationLevel: string;
    selectedRangeId: string | null;
    percentageExact: string;
    stream: string;
    branch?: string;
    region: string;
    searchQuery: string;
    lawCategory?: string;
  }) => void;
  onViewAll?: (educationLevel: string) => void;
}

const EDUCATION_LEVELS = [
  { id: 'fyjc', label: 'FYJC / 11th', hasData: true, desc: 'First Year Junior College (11th admission) cutoffs across Mumbai' },
  { id: 'engineering', label: 'Engineering', hasData: true, desc: 'B.E. / B.Tech CAP Round 1–4 cutoffs across Mumbai & Maharashtra' },
  { id: 'law3', label: 'Law 3-Year (MH CET)', hasData: true, desc: 'LLB 3-Year expected 2026 cutoffs across Mumbai & MMR' },
  { id: 'law5', label: 'Law 5-Year (MH CET)', hasData: false, desc: 'Integrated LLB 5-Year cutoffs (Data Coming Soon)' },
];

const STREAMS = ['All Streams', 'Arts', 'Commerce', 'Science'];

const MUMBAI_REGIONS = [
  'All Mumbai',
  'South Mumbai',
  'Western Suburbs',
  'Central Suburbs',
  'Eastern Suburbs',
  'Harbour / Central-East',
];

const LAW_CATEGORY_OPTIONS = Object.values(LAW_CATEGORY_LABELS);

const LAW_PERCENTILE_RANGES = [
  { id: '50-60', label: '50–60%', min: 50, max: 60 },
  { id: '60-70', label: '60–70%', min: 60, max: 70 },
  { id: '70-80', label: '70–80%', min: 70, max: 80 },
  { id: '80-85', label: '80–85%', min: 80, max: 85 },
  { id: '85-90', label: '85–90%', min: 85, max: 90 },
  { id: '90-95', label: '90–95%', min: 90, max: 95 },
  { id: '95-100', label: '95–100%', min: 95, max: 100 },
];

interface PercentageRangeOption {
  id: string;
  label: string;
  min: number;
  max: number;
}

const PERCENTAGE_RANGES: PercentageRangeOption[] = [
  { id: '35-45', label: '35–45%', min: 35, max: 45 },
  { id: '45-55', label: '45–55%', min: 45, max: 55 },
  { id: '55-65', label: '55–65%', min: 55, max: 65 },
  { id: '65-75', label: '65–75%', min: 65, max: 75 },
  { id: '75-85', label: '75–85%', min: 75, max: 85 },
  { id: '85-95', label: '85–95%', min: 85, max: 95 },
  { id: '95-100', label: '95–100%', min: 95, max: 100 },
];

interface Filters {
  searchQuery: string;
  educationLevel: string;
  stream: string;
  branch: string;
  region: string;
  selectedRangeId: string | null;
  percentageExact: string;
  lawCategory: string;
}

const DEFAULT_FILTERS: Filters = {
  searchQuery: '',
  educationLevel: 'fyjc',
  stream: 'All Streams',
  branch: 'All Branches',
  region: 'All Mumbai',
  selectedRangeId: '75-85',
  percentageExact: '85',
  lawCategory: 'Open',
};

export const CutoffModal: React.FC<CutoffModalProps> = ({
  isOpen,
  onClose,
  onSelectCollege,
  onApplyFilters,
  onViewAll,
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const accent = getCategoryAccent('cutoffs');

  const [step, setStep] = useState<number>(1);
  const [pending, setPending] = useState<Filters>(DEFAULT_FILTERS);
  const [applied, setApplied] = useState<Filters>(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState('Highest cutoff');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setPending(DEFAULT_FILTERS);
      setApplied(DEFAULT_FILTERS);
      setSortBy('Highest cutoff');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  const setPendingField = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setPending((prev) => ({ ...prev, [key]: value }));
  };

  const isEngineering = pending.educationLevel === 'engineering';
  const isLaw3 = pending.educationLevel === 'law3';

  const handleSelectEducationLevel = (levelId: string) => {
    if (levelId === 'engineering') {
      setPending((prev) => ({
        ...prev,
        educationLevel: 'engineering',
        region: prev.educationLevel === 'engineering' ? prev.region : 'All Mumbai (MMR)',
        branch: prev.educationLevel === 'engineering' ? prev.branch : 'All Branches',
        selectedRangeId: prev.educationLevel === 'engineering' ? prev.selectedRangeId : 'all',
        percentageExact: prev.educationLevel === 'engineering' ? prev.percentageExact : '',
      }));
    } else if (levelId === 'law3') {
      setPending((prev) => ({
        ...prev,
        educationLevel: 'law3',
        region: 'All Mumbai',
        lawCategory: prev.lawCategory || 'Open',
        selectedRangeId: null,
        percentageExact: prev.educationLevel === 'law3' ? prev.percentageExact : '',
      }));
    } else {
      setPending((prev) => ({
        ...prev,
        educationLevel: levelId,
        region: prev.educationLevel === 'engineering' ? 'All Mumbai' : prev.region,
        stream: prev.stream || 'All Streams',
        selectedRangeId: prev.educationLevel === 'engineering' ? '75-85' : prev.selectedRangeId,
        percentageExact: prev.educationLevel === 'engineering' ? '85' : prev.percentageExact,
      }));
    }
  };

  const handleSelectEngineeringRegion = (opt: string) => {
    if (opt === 'All Maharashtra' || opt === 'All Mumbai (MMR)') {
      setPendingField('region', opt);
      return;
    }
    const current = parseMultiValue(pending.region).filter(
      (r) => r !== 'All Maharashtra' && r !== 'All Mumbai (MMR)' && r !== 'All Mumbai'
    );
    if (current.includes(opt)) {
      const remaining = current.filter((r) => r !== opt);
      setPendingField('region', remaining.length > 0 ? remaining.join(', ') : 'All Mumbai (MMR)');
    } else if (current.length < 3) {
      setPendingField('region', [...current, opt].join(', '));
    } else {
      setPendingField('region', [...current.slice(1), opt].join(', '));
    }
  };

  const dialValue = parseFloat(pending.percentageExact) || 85;

  const handleApply = () => {
    if (isLaw3) {
      onClose();
      if (onApplyFilters) {
        onApplyFilters({
          ...pending,
          selectedRangeId: null,
        });
      } else if (onViewAll) {
        onViewAll('law3');
      }
      return;
    }

    if (onApplyFilters) {
      onApplyFilters(
        isEngineering && pending.selectedRangeId === 'all'
          ? { ...pending, selectedRangeId: null, percentageExact: '' }
          : pending
      );
    } else {
      setApplied({ ...pending });
      setStep(5);
    }
  };

  const handleViewAllClick = () => {
    const level = pending.educationLevel;
    onClose();
    if (onViewAll) {
      onViewAll(level);
    }
  };

  const filteredColleges = useMemo(() => {
    if (applied.educationLevel !== 'fyjc' && applied.educationLevel !== '12th') return [];

    let result = FYJC_CUTOFFS.filter((c) => {
      const q = applied.searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        c.collegeName.toLowerCase().includes(q) ||
        c.stream.toLowerCase().includes(q);

      const matchesStream =
        applied.stream === 'All Streams' || c.stream === applied.stream;

      const collegeRegion = getCollegeRegion(c.collegeName);
      const matchesRegion =
        applied.region === 'All Mumbai' ||
        collegeRegion === applied.region;

      let matchesPct = true;
      if (applied.selectedRangeId) {
        const range = PERCENTAGE_RANGES.find((r) => r.id === applied.selectedRangeId);
        if (range) {
          matchesPct = c.cutoff >= range.min && c.cutoff <= range.max;
        }
      } else {
        const userPct = parseFloat(applied.percentageExact);
        if (!isNaN(userPct)) {
          matchesPct = c.cutoff <= userPct;
        }
      }

      return matchesSearch && matchesStream && matchesRegion && matchesPct;
    });

    result = [...result].sort((a, b) =>
      sortBy === 'Highest cutoff' ? b.cutoff - a.cutoff : a.cutoff - b.cutoff
    );

    return result;
  }, [applied, sortBy]);

  const appliedLawPercentile = useMemo(() => {
    const trimmed = applied.percentageExact.trim();
    if (!trimmed) return null;
    const parsed = parseFloat(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }, [applied.percentageExact]);

  const filteredLawColleges = useMemo(() => {
    if (applied.educationLevel !== 'law3') return [];

    const matches = filterLawColleges(LAW_CUTOFFS_2026, {
      category: applied.lawCategory || 'Open',
      region: applied.region,
      percentile: appliedLawPercentile,
      query: applied.searchQuery || undefined,
    });

    return [...matches].sort((a, b) => {
      const aVal = getLawCutoffValue(a, applied.lawCategory || 'Open') ?? -1;
      const bVal = getLawCutoffValue(b, applied.lawCategory || 'Open') ?? -1;
      return sortBy === 'Highest cutoff' ? bVal - aVal : aVal - bVal;
    });
  }, [applied, appliedLawPercentile, sortBy]);

  const displayedColleges = filteredColleges.slice(0, 60);
  const displayedLawColleges = filteredLawColleges.slice(0, 60);

  if (!isOpen) return null;

  const totalResultsCount =
    applied.educationLevel === 'law3' ? filteredLawColleges.length : filteredColleges.length;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      <div
        className="absolute inset-0 backdrop-blur-md transition-opacity"
        style={{ background: isDark ? 'rgba(3, 7, 18, 0.78)' : 'rgba(7, 13, 24, 0.65)' }}
        onClick={onClose}
      />

      <div
        className="relative w-full max-w-4xl max-h-[85vh] sm:max-h-[90vh] border shadow-2xl rounded-3xl flex flex-col overflow-hidden text-slate-900 dark:text-[#F4F7FB] backdrop-blur-xl transition-colors duration-200"
        style={{
          background: isDark ? 'rgba(13, 24, 40, 0.82)' : 'rgba(255, 255, 255, 0.78)',
          borderColor: isDark ? accent.borderDark : accent.borderLight,
          boxShadow: isDark
            ? `0 25px 60px rgba(0,0,0,0.65), 0 0 0 1px ${accent.borderDark}`
            : `0 25px 60px rgba(0,0,0,0.15), 0 0 0 1px ${accent.borderLight}`,
        }}
      >
        <div
          className="shrink-0 px-5 sm:px-6 py-4 border-b flex items-center justify-between transition-colors duration-200"
          style={{
            background: isDark ? accent.bgDark : accent.bgLight,
            borderColor: isDark ? accent.borderDark : accent.borderLight,
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: isDark ? 'rgba(255, 255, 255, 0.08)' : accent.bgDark }}
            >
              <Activity className="w-[18px] h-[18px]" style={{ color: isDark ? accent.chipTextDark : accent.color }} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold leading-tight text-slate-900 dark:text-[#F4F7FB] truncate">
                Mumbai Cutoff Explorer
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#71839A] truncate">
                {step === 1
                  ? 'Step 1 of 4: Select Education Level'
                  : step === 2
                    ? isEngineering
                      ? 'Step 2 of 4: Select Region'
                      : isLaw3
                        ? 'Step 2 of 4: Select Category'
                        : 'Step 2 of 4: Select Stream'
                    : step === 3
                      ? isEngineering
                        ? 'Step 3 of 4: Select Engineering Branch'
                        : isLaw3
                          ? 'Step 3 of 4: Percentile Range (Optional)'
                          : 'Step 3 of 4: Cutoff Percentage Range'
                      : step === 4
                        ? isEngineering
                          ? 'Step 4 of 4: Percentile Range'
                          : 'Step 4 of 4: Mumbai Region Filter'
                        : `Eligible Colleges (${totalResultsCount})`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-900 dark:text-[#71839A] dark:hover:text-[#F4F7FB] rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 transition-colors shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 text-left">
          {step === 1 && (
            <div className="max-w-2xl mx-auto space-y-5">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F4F7FB] mb-1.5">
                  Select Education Level
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-[#71839A]">
                  Choose your target qualification level to check cutoff trends across Mumbai.
                </p>
              </div>

              <div className="space-y-3">
                {EDUCATION_LEVELS.map((level) => (
                  <button
                    key={level.id}
                    onClick={() => handleSelectEducationLevel(level.id)}
                    className={`w-full p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${pending.educationLevel === level.id
                      ? 'text-slate-900 dark:text-[#F4F7FB]'
                      : 'bg-white/60 dark:bg-[#162232] border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-[#1c2b3f]'
                      }`}
                    style={
                      pending.educationLevel === level.id
                        ? {
                          background: isDark ? accent.bgDark : accent.bgLight,
                          borderColor: isDark ? accent.colorHover : accent.ring,
                          boxShadow: `0 0 0 1.5px ${isDark ? accent.colorHover : accent.ring}`,
                        }
                        : undefined
                    }
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm sm:text-base text-slate-900 dark:text-[#F4F7FB]">
                          {level.label}
                        </span>
                        {!level.hasData && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400">
                            Data Coming Soon
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-[#71839A] mt-1">
                        {level.desc}
                      </p>
                    </div>

                    {pending.educationLevel === level.id && (
                      <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: isDark ? accent.colorHover : accent.color }} />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && isEngineering && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <h3 className="text-2xl font-bold text-slate-900 dark:text-[#F4F7FB]">
                    Select Region
                  </h3>
                  {(() => {
                    const selectedRegs = parseMultiValue(pending.region).filter(
                      (r) => r !== 'All Maharashtra' && r !== 'All Mumbai (MMR)' && r !== 'All Mumbai'
                    );
                    return (
                      <span className="text-xs font-semibold text-[#007DCC] dark:text-[#86cfff]">
                        {selectedRegs.length > 0 ? `${selectedRegs.length}/3 selected` : 'Select up to 3 zones'}
                      </span>
                    );
                  })()}
                </div>
                <p className="text-sm text-slate-500 dark:text-[#71839A]">
                  Choose All Maharashtra, All Mumbai (MMR), or up to 3 target regional zones in Mumbai.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ENGINEERING_MODAL_REGIONS.map((opt) => {
                  const selectedRegs = parseMultiValue(pending.region).filter(
                    (r) => r !== 'All Maharashtra' && r !== 'All Mumbai (MMR)' && r !== 'All Mumbai'
                  );
                  const isSelected =
                    opt === 'All Maharashtra' || opt === 'All Mumbai (MMR)'
                      ? pending.region === opt
                      : selectedRegs.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectEngineeringRegion(opt)}
                      className={`p-4 rounded-2xl border text-left font-bold text-sm transition-all flex items-center justify-between cursor-pointer ${isSelected
                        ? 'text-slate-900 dark:text-[#F4F7FB]'
                        : 'bg-white/60 dark:bg-[#162232] border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#C5D3E3] hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-[#1c2b3f]'
                        }`}
                      style={
                        isSelected
                          ? {
                            background: isDark ? accent.bgDark : accent.bgLight,
                            borderColor: isDark ? accent.colorHover : accent.ring,
                            boxShadow: `0 0 0 1.5px ${isDark ? accent.colorHover : accent.ring}`,
                            color: isDark ? accent.chipTextDark : accent.selectedText,
                          }
                          : undefined
                      }
                    >
                      <span>{opt}</span>
                      {isSelected && (
                        <CheckCircle2
                          className="w-4 h-4 shrink-0 ml-2"
                          style={{ color: isDark ? accent.colorHover : accent.color }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && isLaw3 && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-[#F4F7FB] mb-2">
                  Select Reservation Category
                </h3>
                <p className="text-sm text-slate-500 dark:text-[#71839A]">
                  Missing categories in the 2026 PDF render as “—” and “Not available” rather than 0%.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {LAW_CATEGORY_OPTIONS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPendingField('lawCategory', cat)}
                    className={`p-3.5 rounded-2xl border text-left font-bold text-sm transition-all flex items-center justify-between cursor-pointer ${pending.lawCategory === cat
                      ? 'text-slate-900 dark:text-[#F4F7FB]'
                      : 'bg-white/60 dark:bg-[#162232] border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#C5D3E3]'
                      }`}
                    style={
                      pending.lawCategory === cat
                        ? {
                          background: isDark ? accent.bgDark : accent.bgLight,
                          borderColor: isDark ? accent.colorHover : accent.ring,
                          boxShadow: `0 0 0 1.5px ${isDark ? accent.colorHover : accent.ring}`,
                        }
                        : undefined
                    }
                  >
                    <span>{cat}</span>
                    {pending.lawCategory === cat && (
                      <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: isDark ? accent.colorHover : accent.color }} />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && !isEngineering && !isLaw3 && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-[#F4F7FB] mb-2">
                  Select Stream
                </h3>
                <p className="text-sm text-slate-500 dark:text-[#71839A]">
                  Filter cutoffs by your preferred junior college academic stream.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STREAMS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setPendingField('stream', s)}
                    className={`p-4 rounded-2xl border text-left font-bold text-sm transition-all flex items-center justify-between cursor-pointer ${pending.stream === s
                      ? 'text-slate-900 dark:text-[#F4F7FB]'
                      : 'bg-white/60 dark:bg-[#162232] border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#C5D3E3] hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-[#1c2b3f]'
                      }`}
                    style={
                      pending.stream === s
                        ? {
                          background: isDark ? accent.bgDark : accent.bgLight,
                          borderColor: isDark ? accent.colorHover : accent.ring,
                          boxShadow: `0 0 0 1.5px ${isDark ? accent.colorHover : accent.ring}`,
                        }
                        : undefined
                    }
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          background:
                            pending.stream === s
                              ? isDark
                                ? accent.colorHover
                                : accent.color
                              : isDark
                                ? 'rgba(255,255,255,0.06)'
                                : 'rgba(0,0,0,0.04)',
                          color: pending.stream === s ? '#ffffff' : isDark ? '#C5D3E3' : '#475569',
                        }}
                      >
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <span className="font-bold text-base text-slate-900 dark:text-[#F4F7FB]">
                        {s}
                      </span>
                    </div>

                    {pending.stream === s && (
                      <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: isDark ? accent.colorHover : accent.color }} />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && isEngineering && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-[#F4F7FB] mb-2">
                  Engineering Branch
                </h3>
                <p className="text-sm text-slate-500 dark:text-[#71839A]">
                  Filter engineering cutoffs by your preferred degree branch or specialization.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ENGINEERING_BRANCH_GROUPS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setPendingField('branch', b)}
                    className={`p-4 rounded-2xl border text-left font-bold text-sm transition-all flex items-center justify-between cursor-pointer ${pending.branch === b
                      ? 'text-slate-900 dark:text-[#F4F7FB]'
                      : 'bg-white/60 dark:bg-[#162232] border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#C5D3E3] hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-[#1c2b3f]'
                      }`}
                    style={
                      pending.branch === b
                        ? {
                          background: isDark ? accent.bgDark : accent.bgLight,
                          borderColor: isDark ? accent.colorHover : accent.ring,
                          boxShadow: `0 0 0 1.5px ${isDark ? accent.colorHover : accent.ring}`,
                        }
                        : undefined
                    }
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          background:
                            pending.branch === b
                              ? isDark
                                ? accent.colorHover
                                : accent.color
                              : isDark
                                ? 'rgba(255,255,255,0.06)'
                                : 'rgba(0,0,0,0.04)',
                          color: pending.branch === b ? '#ffffff' : isDark ? '#C5D3E3' : '#475569',
                        }}
                      >
                        <Cpu className="w-4 h-4" />
                      </div>
                      <span className="font-bold text-sm sm:text-base text-slate-900 dark:text-[#F4F7FB] truncate">
                        {b}
                      </span>
                    </div>

                    {pending.branch === b && (
                      <CheckCircle2
                        className="w-5 h-5 shrink-0"
                        style={{ color: isDark ? accent.colorHover : accent.color }}
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && isLaw3 && (
            <div className="max-w-xl mx-auto space-y-4 text-center">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F4F7FB] mb-1">
                  Select MH CET Law Percentile Range
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-[#71839A]">
                  Pick a target range or slide your percentile — optional, leave blank to view all 54 colleges.
                </p>
              </div>

              <div>
                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-[#A9B8CA] mb-2 text-left">
                  Quick select:
                </h4>
                <div className="grid grid-cols-3 sm:grid-cols-7 gap-1.5 sm:gap-2">
                  {LAW_PERCENTILE_RANGES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setPendingField('selectedRangeId', r.id);
                        setPendingField('percentageExact', String(r.max));
                      }}
                      className={`py-2 px-1.5 rounded-xl border text-xs font-bold transition-all text-center cursor-pointer ${pending.selectedRangeId === r.id
                        ? ''
                        : 'bg-white/60 dark:bg-[#162232] border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#C5D3E3] hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-[#1c2b3f]'
                        }`}
                      style={
                        pending.selectedRangeId === r.id
                          ? {
                            background: isDark ? accent.bgDark : accent.bgLight,
                            borderColor: isDark ? accent.colorHover : accent.ring,
                            boxShadow: `0 0 0 1.5px ${isDark ? accent.colorHover : accent.ring}`,
                            color: isDark ? accent.chipTextDark : accent.selectedText,
                          }
                          : undefined
                      }
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-white/5">
                <PercentageScale
                  min={50}
                  value={Math.min(100, Math.max(50, parseFloat(pending.percentageExact) || 90))}
                  onChange={(val) => {
                    setPendingField('percentageExact', String(val));
                    const matched = LAW_PERCENTILE_RANGES.find(
                      (r) => val >= r.min && val <= r.max
                    );
                    setPendingField('selectedRangeId', matched ? matched.id : null);
                  }}
                />

                <div className="flex items-center justify-center gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-white/5">
                  <span className="text-xs font-bold text-slate-500 dark:text-[#A9B8CA]">
                    Or enter your percentile:
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      placeholder="e.g. 94.50"
                      value={pending.percentageExact}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setPendingField('percentageExact', raw);
                        const val = parseFloat(raw);
                        if (!isNaN(val)) {
                          const matched = LAW_PERCENTILE_RANGES.find(
                            (r) => val >= r.min && val <= r.max
                          );
                          setPendingField('selectedRangeId', matched ? matched.id : null);
                        } else {
                          setPendingField('selectedRangeId', null);
                        }
                      }}
                      className="w-24 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#162232] border border-slate-300 dark:border-white/10 font-bold text-sm text-center text-slate-900 dark:text-[#F4F7FB] focus:outline-none focus:border-[#0B9EC4]"
                    />
                    <span className="font-bold text-sm text-slate-500">%ile</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && !isEngineering && !isLaw3 && (
            <div className="max-w-xl mx-auto space-y-4 text-center">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F4F7FB] mb-1">
                  Select Cutoff Percentage Range
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-[#71839A]">
                  Pick a target range or adjust your exact percentage to view eligible colleges.
                </p>
              </div>

              <div>
                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-[#A9B8CA] mb-2 text-left">
                  Quick select:
                </h4>
                <div className="grid grid-cols-3 sm:grid-cols-7 gap-1.5 sm:gap-2">
                  {PERCENTAGE_RANGES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setPendingField('selectedRangeId', r.id);
                        setPendingField('percentageExact', String(r.max));
                      }}
                      className={`py-2 px-1.5 rounded-xl border text-xs font-bold transition-all text-center cursor-pointer ${pending.selectedRangeId === r.id
                        ? ''
                        : 'bg-white/60 dark:bg-[#162232] border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#C5D3E3] hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-[#1c2b3f]'
                        }`}
                      style={
                        pending.selectedRangeId === r.id
                          ? {
                            background: isDark ? accent.bgDark : accent.bgLight,
                            borderColor: isDark ? accent.colorHover : accent.ring,
                            boxShadow: `0 0 0 1.5px ${isDark ? accent.colorHover : accent.ring}`,
                            color: isDark ? accent.chipTextDark : accent.selectedText,
                          }
                          : undefined
                      }
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-white/5">
                <PercentageScale
                  value={dialValue}
                  onChange={(val) => {
                    setPendingField('percentageExact', String(val));
                    const matched = PERCENTAGE_RANGES.find((r) => val >= r.min && val <= r.max);
                    setPendingField('selectedRangeId', matched ? matched.id : null);
                  }}
                />

                <div className="flex items-center justify-center gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-white/5">
                  <span className="text-xs font-bold text-slate-500 dark:text-[#A9B8CA]">
                    Or enter your percentage:
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={pending.percentageExact}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setPendingField('percentageExact', raw);
                        const val = parseFloat(raw);
                        if (!isNaN(val)) {
                          const matched = PERCENTAGE_RANGES.find((r) => val >= r.min && val <= r.max);
                          setPendingField('selectedRangeId', matched ? matched.id : null);
                        }
                      }}
                      className="w-20 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#162232] border border-slate-300 dark:border-white/10 font-bold text-sm text-center text-slate-900 dark:text-[#F4F7FB] focus:outline-none focus:border-[#0B9EC4]"
                    />
                    <span className="font-bold text-sm text-slate-500">%</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 4 && isEngineering && (
            <div className="max-w-xl mx-auto space-y-4 text-center">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#F4F7FB] mb-1">
                  Select Percentile Range
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-[#71839A]">
                  Pick a percentile bracket or enter your score — CAP Round &amp; Category can be refined in the sidebar.
                </p>
              </div>

              <div>
                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-[#A9B8CA] mb-2 text-left">
                  Quick select:
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ENGINEERING_PERCENTILE_RANGES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setPendingField('selectedRangeId', r.id);
                        setPendingField('percentageExact', r.id === 'all' ? '' : String(r.max));
                      }}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold transition-all text-center cursor-pointer ${pending.selectedRangeId === r.id
                        ? ''
                        : 'bg-white/60 dark:bg-[#162232] border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#C5D3E3] hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-[#1c2b3f]'
                        }`}
                      style={
                        pending.selectedRangeId === r.id
                          ? {
                            background: isDark ? accent.bgDark : accent.bgLight,
                            borderColor: isDark ? accent.colorHover : accent.ring,
                            boxShadow: `0 0 0 1.5px ${isDark ? accent.colorHover : accent.ring}`,
                            color: isDark ? accent.chipTextDark : accent.selectedText,
                          }
                          : undefined
                      }
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-white/5">
                <PercentageScale
                  min={1}
                  value={dialValue}
                  onChange={(val) => {
                    setPendingField('percentageExact', String(val));
                    const matched = ENGINEERING_PERCENTILE_RANGES.find(
                      (r) => r.id !== 'all' && val >= r.min && val <= r.max
                    );
                    setPendingField('selectedRangeId', matched ? matched.id : null);
                  }}
                />

                <div className="flex items-center justify-center gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-white/5">
                  <span className="text-xs font-bold text-slate-500 dark:text-[#A9B8CA]">
                    Or enter your percentile:
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="0.01"
                      max="100"
                      step="0.01"
                      placeholder="e.g. 92.5"
                      value={pending.percentageExact}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setPendingField('percentageExact', raw);
                        setPendingField('selectedRangeId', raw.trim() ? null : 'all');
                      }}
                      className="w-24 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#162232] border border-slate-300 dark:border-white/10 font-bold text-sm text-center text-slate-900 dark:text-[#F4F7FB] focus:outline-none focus:border-[#0B9EC4]"
                    />
                    <span className="font-bold text-sm text-slate-500">%ile</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 4 && !isEngineering && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-[#F4F7FB] mb-2">
                  Mumbai Region
                </h3>
                <p className="text-sm text-slate-500 dark:text-[#71839A]">
                  Filter cutoffs by target Mumbai region.
                </p>
              </div>

              <div className="space-y-6">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#A9B8CA] mb-3 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" style={{ color: isDark ? accent.chipTextDark : accent.color }} />
                    <span>Mumbai Region</span>
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {MUMBAI_REGIONS.map((r) => (
                      <button
                        key={r}
                        onClick={() => setPendingField('region', r)}
                        className={`p-3 rounded-xl border text-xs font-bold transition-all text-left cursor-pointer ${pending.region === r
                          ? ''
                          : 'bg-white/60 dark:bg-[#162232] border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#C5D3E3] hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-[#1c2b3f]'
                          }`}
                        style={
                          pending.region === r
                            ? {
                              background: isDark ? accent.bgDark : accent.bgLight,
                              borderColor: isDark ? accent.colorHover : accent.ring,
                              color: isDark ? accent.chipTextDark : accent.selectedText,
                            }
                            : undefined
                        }
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="relative w-full sm:w-auto flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search college by name..."
                    value={pending.searchQuery}
                    onChange={(e) => {
                      setPendingField('searchQuery', e.target.value);
                      setApplied((prev) => ({ ...prev, searchQuery: e.target.value }));
                    }}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-100 dark:bg-[#162232] border border-slate-200 dark:border-white/10 rounded-xl text-sm font-medium text-slate-900 dark:text-[#F4F7FB] focus:outline-none focus:border-[#0B9EC4]"
                  />
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  {applied.educationLevel === 'law3' && (
                    <select
                      value={pending.lawCategory}
                      onChange={(e) => {
                        setPendingField('lawCategory', e.target.value);
                        setApplied((prev) => ({ ...prev, lawCategory: e.target.value }));
                      }}
                      className="px-3 py-2.5 bg-slate-100 dark:bg-[#162232] border border-slate-200 dark:border-white/10 rounded-xl text-sm font-semibold text-slate-700 dark:text-[#A9B8CA] focus:outline-none"
                    >
                      {LAW_CATEGORY_OPTIONS.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  )}

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-4 py-2.5 bg-slate-100 dark:bg-[#162232] border border-slate-200 dark:border-white/10 rounded-xl text-sm font-semibold text-slate-700 dark:text-[#A9B8CA] focus:outline-none"
                  >
                    <option value="Highest cutoff">Sort: Highest Cutoff First</option>
                    <option value="Lowest cutoff">Sort: Lowest Cutoff First</option>
                  </select>

                  <button
                    onClick={() => setStep(4)}
                    className="px-4 py-2.5 bg-white dark:bg-[#162232] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold text-[#0B9EC4] dark:text-[#62d6f5] hover:bg-slate-50 dark:hover:bg-white/5 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Modify Filters</span>
                  </button>
                </div>
              </div>

              {applied.educationLevel === 'law3' ? (
                displayedLawColleges.length === 0 ? (
                  <div className="p-12 text-center rounded-2xl bg-slate-50 dark:bg-[#131F30] border border-slate-200 dark:border-white/10">
                    <p className="text-base font-bold text-slate-900 dark:text-[#F4F7FB] mb-1">
                      No matching Law colleges found
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#71839A]">
                      Try clearing your search query or switching back to All Mumbai.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3.5">
                    {displayedLawColleges.map((entry) => {
                      const openCutoff = formatLawCutoff(entry.cutoffs.open);
                      return (
                        <div
                          key={entry.id}
                          className="p-5 rounded-2xl bg-white dark:bg-[#131F30] border border-slate-200 dark:border-white/10 hover:border-[#0B9EC4]/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-900/30 text-[#0B9EC4] dark:text-[#62d6f5] text-[10px] font-extrabold uppercase">
                                {entry.exam}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-[#A9B8CA] text-[10px] font-semibold flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-[#0B9EC4]" />
                                {entry.city}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onSelectCollege(entry.id)}
                              className="text-left font-bold text-base sm:text-lg text-slate-900 dark:text-[#F4F7FB] hover:text-[#0B9EC4] transition-colors block truncate cursor-pointer"
                            >
                              {entry.collegeName}
                            </button>
                            <p className="text-xs text-slate-500 dark:text-[#71839A]">
                              Sr. #{entry.srNo} • Open Cutoff: {openCutoff}
                            </p>
                          </div>

                          <div className="sm:text-right shrink-0">
                            <LawCutoffStatus
                              college={entry}
                              selectedCategory={applied.lawCategory || 'Open'}
                              userPercentile={appliedLawPercentile}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : displayedColleges.length === 0 ? (
                <div className="p-12 text-center rounded-2xl bg-slate-50 dark:bg-[#131F30] border border-slate-200 dark:border-white/10">
                  <p className="text-base font-bold text-slate-900 dark:text-[#F4F7FB] mb-1">
                    No matching cutoffs found
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#71839A] mb-4">
                    Try adjusting your percentage range, stream, or selecting All Mumbai region.
                  </p>
                  <button
                    onClick={() => setStep(3)}
                    className="px-4 py-2 bg-[#0B9EC4] hover:bg-[#0888aa] text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                  >
                    Back to Range Selection
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3.5">
                  {displayedColleges.map((c, idx) => {
                    const slug = c.collegeId || getCollegeGroupingKey(c);
                    const region = getCollegeRegion(c.collegeName);

                    return (
                      <div
                        key={`${c.collegeName}-${c.stream}-${idx}`}
                        className="p-5 rounded-2xl bg-white dark:bg-[#131F30] border border-slate-200 dark:border-white/10 hover:border-[#0B9EC4]/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group shadow-2xs"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span className="px-2.5 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-900/30 text-[#0B9EC4] dark:text-[#62d6f5] text-[10px] font-extrabold uppercase">
                              {c.stream}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-[#A9B8CA] text-[10px] font-semibold flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-[#0B9EC4]" />
                              {region}
                            </span>
                            {c.year && (
                              <span className="text-[10px] font-semibold text-slate-400">
                                {c.year}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => onSelectCollege(slug)}
                            className="text-left font-bold text-base sm:text-lg text-slate-900 dark:text-[#F4F7FB] hover:text-[#0B9EC4] dark:hover:text-[#62d6f5] transition-colors leading-snug block truncate group-hover:underline cursor-pointer"
                          >
                            {c.collegeName}
                          </button>

                          <p className="text-xs text-slate-500 dark:text-[#71839A] mt-1">
                            Category: {c.category || 'General'} • Code: {c.choiceCode || 'MU00'}
                          </p>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-white/5">
                          <div className="text-2xl sm:text-3xl font-black" style={{ color: isDark ? accent.chipTextDark : accent.color }}>
                            {c.cutoff}%
                          </div>
                          <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                            FYJC Cutoff
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div
          className="shrink-0 px-5 sm:px-6 py-4 border-t flex items-center justify-between gap-2 transition-colors duration-200"
          style={{
            background: isDark ? accent.bgDark : accent.bgLight,
            borderColor: isDark ? accent.borderDark : accent.borderLight,
          }}
        >
          {step > 1 && step < 5 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="inline-flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl bg-white/70 dark:bg-[#162232] text-slate-700 dark:text-[#C5D3E3] border border-slate-200 dark:border-white/10 hover:bg-white dark:hover:bg-[#1c2b3f] text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Previous</span>
            </button>
          ) : step === 1 ? (
            <button
              onClick={onClose}
              className="inline-flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl bg-white/70 dark:bg-[#162232] text-slate-700 dark:text-[#C5D3E3] border border-slate-200 dark:border-white/10 hover:bg-white dark:hover:bg-[#1c2b3f] text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Cancel</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            {onViewAll && step < 5 && (
              <button
                type="button"
                onClick={handleViewAllClick}
                className="inline-flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl bg-white/70 dark:bg-[#162232] text-slate-700 dark:text-[#C5D3E3] border border-slate-200 dark:border-white/10 hover:bg-white dark:hover:bg-[#1c2b3f] text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
              >
                <span className="hidden sm:inline">
                  {isEngineering ? 'View All Engineering' : isLaw3 ? 'View All Law Cutoffs' : 'View All Cutoffs'}
                </span>
                <span className="sm:hidden">View All</span>
              </button>
            )}

            {step === 1 && (
              <button
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2.5 rounded-xl text-white text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
                style={{ background: accent.ctaBg }}
              >
                <span className="hidden sm:inline">
                  {isEngineering ? 'Next: Region' : isLaw3 ? 'Next: Category' : 'Next: Stream'}
                </span>
                <span className="sm:hidden">Next</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === 2 && (
              <button
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2.5 rounded-xl text-white text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
                style={{ background: accent.ctaBg }}
              >
                <span className="hidden sm:inline">
                  {isEngineering ? 'Next: Branch' : isLaw3 ? 'Next: Percentile' : 'Next: Percentage Range'}
                </span>
                <span className="sm:hidden">Next</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === 3 && (
              <button
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2.5 rounded-xl text-white text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
                style={{ background: accent.ctaBg }}
              >
                <span className="hidden sm:inline">
                  {isEngineering ? 'Next: Percentile Range' : 'Next: Mumbai Region'}
                </span>
                <span className="sm:hidden">Next</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === 4 && (
              <button
                onClick={handleApply}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2.5 rounded-xl text-white text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
                style={{ background: accent.ctaBg }}
              >
                <span className="hidden sm:inline">
                  {isEngineering ? 'Find Colleges' : isLaw3 ? 'View Law Cutoffs' : 'Apply Filters & View'}
                </span>
                <span className="sm:hidden">
                  {isEngineering ? 'Find Colleges' : isLaw3 ? 'View Cutoffs' : 'Apply'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === 5 && (
              <button
                onClick={onClose}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                style={{ background: accent.ctaBg }}
              >
                <span>Done</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};