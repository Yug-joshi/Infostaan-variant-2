import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  Cpu,
} from 'lucide-react';
import {
  EngineeringDataset,
  ENGINEERING_SEAT_CATEGORIES,
  cleanEngineeringCollegeName,
  getCachedEngineeringCutoffs,
  getEngineeringInstituteBySlug,
  loadEngineeringCutoffs,
} from '../lib/engineeringCutoffs';
import {
  CutoffExplorerLayout,
  type CutoffCardItem,
  type CutoffFilterChip,
} from './CutoffExplorerLayout';
import { PencilLoader } from './PencilLoader';

interface EngineeringDetailViewProps {
  slug: string;
  isSaved: boolean;
  onToggleSave: (collegeId: string) => void;
}

export const EngineeringDetailView: React.FC<EngineeringDetailViewProps> = ({
  slug,
  isSaved,
  onToggleSave,
}) => {
  const navigate = useNavigate();
  const [dataset, setDataset] = useState<EngineeringDataset | null>(() => getCachedEngineeringCutoffs());
  const [loading, setLoading] = useState<boolean>(!dataset);
  const [selectedBranchCode, setSelectedBranchCode] = useState<string>('ALL');
  const [selectedRound, setSelectedRound] = useState<string>('1');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'highest' | 'lowest'>('highest');

  useEffect(() => {
    if (dataset) return;
    let active = true;
    setLoading(true);
    loadEngineeringCutoffs()
      .then((data) => {
        if (active) {
          setDataset(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dataset]);

  const institute = useMemo(
    () => getEngineeringInstituteBySlug(dataset, slug),
    [dataset, slug]
  );

  const availableRounds = useMemo(() => {
    if (!institute) return ['1'];
    const found = new Set<string>();
    institute.branches.forEach((b) => {
      Object.keys(b.r || {}).forEach((r) => found.add(r));
    });
    const ordered = ['1', '2', '3', '4'].filter((r) => found.has(r));
    return ordered.length > 0 ? ordered : ['1'];
  }, [institute]);

  useEffect(() => {
    if (availableRounds.length > 0 && !availableRounds.includes(selectedRound)) {
      setSelectedRound(availableRounds[0]);
    }
  }, [availableRounds, selectedRound]);

  const handleReset = useCallback(() => {
    setSelectedBranchCode('ALL');
    setSelectedRound(availableRounds[0] || '1');
    setSearchQuery('');
    setSortBy('highest');
  }, [availableRounds]);

  const chips: CutoffFilterChip[] = useMemo(() => {
    const list: CutoffFilterChip[] = [];
    if (selectedBranchCode !== 'ALL' && institute) {
      const branch = institute.branches.find((b) => b.cc === selectedBranchCode);
      list.push({
        id: 'branch',
        label: `Branch: ${branch?.name || selectedBranchCode}`,
        onRemove: () => setSelectedBranchCode('ALL'),
      });
    }
    if (selectedRound !== (availableRounds[0] || '1')) {
      list.push({
        id: 'round',
        label: `CAP Round ${selectedRound}`,
        onRemove: () => setSelectedRound(availableRounds[0] || '1'),
      });
    }
    return list;
  }, [selectedBranchCode, selectedRound, availableRounds, institute]);

  const cards: CutoffCardItem[] = useMemo(() => {
    if (!institute) return [];
    const q = searchQuery.trim().toLowerCase();

    const branchesToShow =
      selectedBranchCode === 'ALL'
        ? institute.branches
        : institute.branches.filter((b) => b.cc === selectedBranchCode);

    const rows: CutoffCardItem[] = [];
    branchesToShow.forEach((branch) => {
      const roundData = branch.r?.[selectedRound] || {};
      ENGINEERING_SEAT_CATEGORIES.forEach((cat) => {
        const matchesQuery =
          !q ||
          branch.name.toLowerCase().includes(q) ||
          branch.cc.toLowerCase().includes(q) ||
          cat.label.toLowerCase().includes(q) ||
          cat.key.toLowerCase().includes(q);

        if (!matchesQuery) return;

        const val = roundData[cat.key];
        const numericVal = typeof val === 'number' ? val : null;

        rows.push({
          id: `${branch.cc}-${cat.key}`,
          title: `${branch.name} — ${cat.label}`,
          subtitle: `${institute.loc} • Code ${branch.cc}`,
          badgeText: `R${selectedRound}`,
          yearText: dataset?.year || '2026-27',
          indexLabel: branch.cc,
          metricLabel: cat.key,
          metricValue: numericVal !== null ? `${numericVal.toFixed(2)}%` : '—',
          statusText: numericVal !== null ? 'CAP Cutoff' : 'Not available',
          statusTone: numericVal !== null ? 'success' : 'neutral',
          _sortVal: numericVal ?? -1,
        } as CutoffCardItem & { _sortVal: number });
      });
    });

    return (rows as (CutoffCardItem & { _sortVal: number })[])
      .sort((a, b) => (sortBy === 'highest' ? b._sortVal - a._sortVal : a._sortVal - b._sortVal))
      .map(({ _sortVal, ...card }) => card);
  }, [institute, selectedBranchCode, selectedRound, searchQuery, sortBy, dataset?.year]);

  if (loading) {
    return (
      <main className="w-full pt-24 pb-20 bg-[#F4F7FB] dark:bg-[#070D18] min-h-screen">
        <div className="max-w-4xl mx-auto px-4 py-16">
          <PencilLoader size="medium" variant="spin" message="Loading Engineering CAP Round cutoffs..." />
        </div>
      </main>
    );
  }

  if (!institute) {
    return (
      <main className="w-full pt-24 pb-20 bg-[#F4F7FB] dark:bg-[#070D18] min-h-screen text-slate-900 dark:text-[#F4F7FB]">
        <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
          <h1 className="text-2xl font-bold">Engineering institute not found</h1>
          <button
            type="button"
            onClick={() => navigate('/cutoffs?educationLevel=engineering')}
            className="px-5 py-2.5 rounded-xl bg-[#007DCC] text-white text-sm font-bold cursor-pointer"
          >
            Back to Engineering Cutoffs
          </button>
        </div>
      </main>
    );
  }

  const cleanName = cleanEngineeringCollegeName(institute.name, institute.loc);

  const sidebarContent = (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => onToggleSave(institute.slug)}
        className={`w-full h-10 px-4 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${isSaved
            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
            : 'bg-[#007DCC] hover:bg-[#006cb0] text-white'
          }`}
      >
        {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
        <span>{isSaved ? 'Shortlisted' : 'Save College'}</span>
      </button>

      <div className="space-y-2">
        <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#A9B8CA]">
          CAP Round
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {['1', '2', '3', '4'].map((rNum) => {
            const hasData = availableRounds.includes(rNum);
            const active = selectedRound === rNum;
            return (
              <button
                key={rNum}
                type="button"
                disabled={!hasData}
                onClick={() => setSelectedRound(rNum)}
                className={`py-2 rounded-xl text-xs font-bold border transition-all ${!hasData
                    ? 'opacity-40 cursor-not-allowed bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-400'
                    : active
                      ? 'bg-[#007DCC] border-[#007DCC] text-white cursor-pointer'
                      : 'bg-slate-50 dark:bg-[#162232] border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#C5D3E3] cursor-pointer'
                  }`}
              >
                Round {rNum}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-[#A9B8CA]">
          Branch ({institute.branches.length})
        </label>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedBranchCode('ALL')}
            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${selectedBranchCode === 'ALL'
                ? 'bg-[#007DCC]/10 text-[#007DCC] dark:text-[#86cfff] border-[#007DCC]'
                : 'bg-slate-50 dark:bg-[#162232] text-slate-700 dark:text-[#C5D3E3] border-slate-200 dark:border-white/10'
              }`}
          >
            All Branches
          </button>
          {institute.branches.map((b) => (
            <button
              key={b.cc}
              type="button"
              onClick={() => setSelectedBranchCode(b.cc)}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${selectedBranchCode === b.cc
                  ? 'bg-[#007DCC]/10 text-[#007DCC] dark:text-[#86cfff] border-[#007DCC]'
                  : 'bg-slate-50 dark:bg-[#162232] text-slate-700 dark:text-[#C5D3E3] border-slate-200 dark:border-white/10'
                }`}
            >
              {b.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <CutoffExplorerLayout
      backLabel="Back to results"
      onBack={() => {
        if (window.history.length > 1) navigate(-1);
        else navigate('/cutoffs?educationLevel=engineering');
      }}
      eyebrowText={institute.statusFull || institute.status || 'Engineering Institute'}
      eyebrowTone="blue"
      title={cleanName}
      summaryText={`DTE Code: ${institute.code} • ${institute.loc} • ${institute.region}${institute.intake > 0 ? ` • Intake: ${institute.intake}` : ''
        }`}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Filter branches, choice codes, or seat categories..."
      sortValue={sortBy}
      onSortChange={(v) => setSortBy(v as 'highest' | 'lowest')}
      sortOptions={[
        { value: 'highest', label: 'Sort: Highest Cutoff First' },
        { value: 'lowest', label: 'Sort: Lowest Cutoff First' },
      ]}
      chips={chips}
      activeFilterCount={chips.length + (searchQuery.trim() ? 1 : 0)}
      onResetFilters={handleReset}
      sidebarContent={sidebarContent}
      drawerTitle="Institute Cutoff Filters"
      items={cards}
      emptyTitle="No matching seat cutoffs"
      emptyDescription="Try switching CAP rounds, selecting All Branches, or clearing your search query."
      headerIcon={Cpu}
    />
  );
};