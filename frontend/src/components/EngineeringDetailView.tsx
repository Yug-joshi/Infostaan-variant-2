import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Building2,
  Cpu,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  EngineeringDataset,
  ENGINEERING_SEAT_CATEGORIES,
  cleanEngineeringCollegeName,
  getCachedEngineeringCutoffs,
  getEngineeringInstituteBySlug,
  loadEngineeringCutoffs,
} from '../lib/engineeringCutoffs';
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
  const [selectedBranchCode, setSelectedBranchCode] = useState<string>('');
  const [selectedRound, setSelectedRound] = useState<string>('1');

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

  useEffect(() => {
    if (institute && institute.branches.length > 0) {
      setSelectedBranchCode((prev) =>
        institute.branches.some((b) => b.cc === prev) ? prev : institute.branches[0].cc
      );
    }
  }, [institute]);

  const activeBranch = useMemo(
    () => institute?.branches.find((b) => b.cc === selectedBranchCode) || institute?.branches[0],
    [institute, selectedBranchCode]
  );

  const availableRounds = useMemo(() => {
    if (!activeBranch) return ['1'];
    return ['1', '2', '3', '4'].filter((r) => Boolean(activeBranch.r[r]));
  }, [activeBranch]);

  useEffect(() => {
    if (availableRounds.length > 0 && !availableRounds.includes(selectedRound)) {
      setSelectedRound(availableRounds[0]);
    }
  }, [availableRounds, selectedRound]);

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

  const roundCutoffs = activeBranch?.r[selectedRound] || {};
  const openCutoff = roundCutoffs.OPEN ?? roundCutoffs.AI ?? roundCutoffs.LOPEN;

  return (
    <main className="w-full pt-20 sm:pt-24 pb-20 bg-[#F4F7FB] dark:bg-[#070D18] min-h-screen text-slate-900 dark:text-[#F4F7FB] transition-colors duration-200">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6 text-left">
        {/* Breadcrumb */}
        <div className="flex flex-col gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => {
              if (window.history.length > 1) navigate(-1);
              else navigate('/cutoffs?educationLevel=engineering');
            }}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 hover:text-[#007DCC] dark:text-[#A9B8CA] dark:hover:text-[#86cfff] transition-colors w-fit cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to results</span>
          </button>
        </div>

        {/* Institute Header Card */}
        <header className="w-full rounded-3xl bg-white dark:bg-[#0D1828] border border-slate-200 dark:border-white/10 shadow-sm p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2.5 flex-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/30 rounded-full text-blue-700 dark:text-blue-300 text-[11px] font-bold w-fit">
              <Building2 className="w-3.5 h-3.5" />
              <span>{institute.statusFull || institute.status || 'Engineering Institute'}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-[#F4F7FB] tracking-tight">
              {cleanEngineeringCollegeName(institute.name, institute.loc)}
            </h1>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-[#A9B8CA] font-medium">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#007DCC]" />
                {institute.loc}{institute.zone && !institute.loc.includes(institute.zone) ? ` (${institute.zone})` : ''} • {institute.region}
              </span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span>DTE Code: <strong className="text-slate-800 dark:text-[#F4F7FB]">{institute.code}</strong></span>
              {institute.intake > 0 && (
                <>
                  <span className="text-slate-300 dark:text-slate-600">•</span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#007DCC]" />
                    Total Intake: <strong className="text-slate-800 dark:text-[#F4F7FB]">{institute.intake}</strong>
                  </span>
                </>
              )}
              {institute.hu && (
                <>
                  <span className="text-slate-300 dark:text-slate-600">•</span>
                  <span className="inline-flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5 text-[#007DCC]" />
                    {institute.hu}
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleSave(institute.slug)}
            className={`h-11 px-5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer ${
              isSaved
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-[#007DCC] hover:bg-[#006cb0] text-white'
            }`}
          >
            {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            <span>{isSaved ? 'Shortlisted' : 'Save College'}</span>
          </button>
        </header>

        {/* CAP Cutoff Panel */}
        <section className="w-full rounded-3xl bg-white dark:bg-[#0D1828] border border-slate-200 dark:border-white/10 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-[#F4F7FB]">
                MHT-CET CAP Round Cutoffs
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#007DCC]/10 text-[#007DCC] dark:bg-[#007DCC]/25 dark:text-[#86cfff]">
                {dataset?.year || '2026-27'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-[#A9B8CA] font-medium">
              <ShieldCheck className="w-4 h-4 text-[#007DCC] dark:text-[#51dcbc]" />
              <span>State CET Cell Official CAP Rounds 1–4</span>
            </div>
          </div>

          {/* Branch Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#A9B8CA] flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-[#007DCC]" />
              <span>Select Branch ({institute.branches.length})</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {institute.branches.map((b) => {
                const active = activeBranch?.cc === b.cc;
                return (
                  <button
                    key={b.cc}
                    type="button"
                    onClick={() => setSelectedBranchCode(b.cc)}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all cursor-pointer text-left ${
                      active
                        ? 'bg-slate-950 border-slate-950 text-white shadow-sm'
                        : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#C5D3E3] hover:bg-slate-100 dark:hover:bg-white/10'
                    }`}
                  >
                    {b.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* CAP Round Selector */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              {['1', '2', '3', '4'].map((rNum) => {
                const hasData = Boolean(activeBranch?.r[rNum]);
                const active = selectedRound === rNum;
                return (
                  <button
                    key={rNum}
                    type="button"
                    disabled={!hasData}
                    onClick={() => setSelectedRound(rNum)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                      !hasData
                        ? 'opacity-40 cursor-not-allowed bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-400'
                        : active
                        ? 'bg-[#007DCC] border-[#007DCC] text-white shadow-sm cursor-pointer'
                        : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#C5D3E3] hover:bg-slate-50 dark:hover:bg-white/10 cursor-pointer'
                    }`}
                  >
                    CAP Round {rNum}
                  </button>
                );
              })}
            </div>

            {activeBranch && (
              <span className="text-xs font-semibold text-slate-500 dark:text-[#A9B8CA]">
                Choice Code: {activeBranch.cc}
              </span>
            )}
          </div>

          {/* Highlighted Open Cutoff + All Categories Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
            <div className="lg:col-span-4 p-6 rounded-2xl bg-[#F0F7FF] dark:bg-[#0c1a2e] border border-blue-100 dark:border-blue-900/30 flex flex-col justify-center">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#A9B8CA]">
                General / Open • CAP Round {selectedRound}
              </span>
              <div className="mt-2">
                {typeof openCutoff === 'number' ? (
                  <span className="text-4xl sm:text-5xl font-black text-[#007DCC] dark:text-[#51dcbc] tracking-tight">
                    {openCutoff.toFixed(2)}%ile
                  </span>
                ) : (
                  <span className="text-2xl font-bold text-slate-400">N/A</span>
                )}
              </div>
              <p className="text-xs font-medium text-slate-600 dark:text-[#A9B8CA] mt-2">
                {activeBranch?.name}
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {ENGINEERING_SEAT_CATEGORIES.map((cat) => {
                const val = roundCutoffs[cat.key];
                return (
                  <div
                    key={cat.key}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-center flex flex-col justify-center"
                  >
                    <span className="text-[11px] font-bold text-slate-500 dark:text-[#A9B8CA] truncate">
                      {cat.label}
                    </span>
                    <span className="text-lg font-black text-slate-900 dark:text-[#F4F7FB] mt-1">
                      {typeof val === 'number' ? `${val.toFixed(2)}%` : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};
