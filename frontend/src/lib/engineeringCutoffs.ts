import { SearchResultItem } from '../types';
import { parseMultiValue } from './categoryFilters';

export interface EngineeringBranchRecord {
  /** 10-digit DTE choice code */
  cc: string;
  /** Official branch name */
  name: string;
  /** Normalized major branch group */
  grp: string;
  /** Cutoffs keyed by CAP round ("1".."4"), then canonical seat category */
  r: Record<string, Record<string, number>>;
}

export interface EngineeringInstitute {
  code: string;
  slug: string;
  name: string;
  status: string;
  statusFull: string;
  hu: string;
  intake: number;
  region: string;
  zone: string;
  loc: string;
  mmr: boolean;
  branches: EngineeringBranchRecord[];
}

export interface EngineeringDataset {
  year: string;
  institutes: EngineeringInstitute[];
}

let cachedDataset: EngineeringDataset | null = null;
let loadingPromise: Promise<EngineeringDataset> | null = null;

export function getCachedEngineeringCutoffs(): EngineeringDataset | null {
  return cachedDataset;
}

export async function loadEngineeringCutoffs(): Promise<EngineeringDataset> {
  if (cachedDataset) return cachedDataset;
  if (!loadingPromise) {
    loadingPromise = import('../data/engineeringCutoffs.json').then((mod) => {
      cachedDataset = (mod.default ?? mod) as EngineeringDataset;
      return cachedDataset;
    });
  }
  return loadingPromise;
}

export const ENGINEERING_MODAL_REGIONS = [
  'All Maharashtra',
  'All Mumbai (MMR)',
  'South Mumbai',
  'Western Suburbs',
  'Central Suburbs',
  'Eastern Suburbs',
  'Harbour / Central-East',
];

export const ENGINEERING_SIDEBAR_REGIONS = [
  'All Maharashtra',
  'All Mumbai (MMR)',
  'South Mumbai',
  'Western Suburbs',
  'Central Suburbs',
  'Eastern Suburbs',
  'Harbour / Central-East',
];

export const ENGINEERING_BRANCH_GROUPS = [
  'All Branches',
  'Computer Engineering & CSE',
  'Information Technology (IT)',
  'AI, Data Science & ML',
  'Electronics & Telecom (EXTC)',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electrical Engineering',
  'Chemical & Allied',
];

export const ENGINEERING_PERCENTILE_RANGES: { id: string; label: string; min: number; max: number }[] = [
  { id: 'all', label: 'All Percentiles', min: 0.01, max: 100 },
  { id: '95-100', label: '95–100%', min: 95, max: 100 },
  { id: '90-95', label: '90–95%', min: 90, max: 95 },
  { id: '80-90', label: '80–90%', min: 80, max: 90 },
  { id: '70-80', label: '70–80%', min: 70, max: 80 },
  { id: '50-70', label: '50–70%', min: 50, max: 70 },
  { id: '0.01-50', label: '0.01–50%', min: 0.01, max: 50 },
];

export const ENGINEERING_CAP_ROUNDS = [
  'All Rounds',
  'CAP Round 1',
  'CAP Round 2',
  'CAP Round 3',
  'CAP Round 4',
];

export const ENGINEERING_SEAT_CATEGORIES: { label: string; key: string }[] = [
  { label: 'General / Open', key: 'OPEN' },
  { label: 'Ladies (Open)', key: 'LOPEN' },
  { label: 'OBC', key: 'OBC' },
  { label: 'SC', key: 'SC' },
  { label: 'ST', key: 'ST' },
  { label: 'VJ / NT', key: 'VJNT' },
  { label: 'SEBC', key: 'SEBC' },
  { label: 'EWS', key: 'EWS' },
  { label: 'TFWS', key: 'TFWS' },
  { label: 'Minority', key: 'MI' },
];

export const ENGINEERING_INSTITUTE_STATUSES = [
  'All Institute Types',
  'Government',
  'Autonomous',
  'Un-Aided',
  'Minority',
];

export interface EngineeringFilterParams {
  region?: string | null;
  branch?: string | null;
  range?: string | null;
  percentage?: string | null;
  capRound?: string | null;
  seatCategory?: string | null;
  status?: string | null;
  query?: string | null;
  sort?: string | null;
}

const SEAT_CAT_LABEL_TO_KEY = new Map<string, string>(
  ENGINEERING_SEAT_CATEGORIES.map((c) => [c.label.toLowerCase(), c.key])
);

function resolveSeatCatKey(seatCategory?: string | null): string {
  if (!seatCategory || seatCategory.startsWith('All')) return 'OPEN';
  const lower = seatCategory.trim().toLowerCase();
  if (SEAT_CAT_LABEL_TO_KEY.has(lower)) return SEAT_CAT_LABEL_TO_KEY.get(lower)!;
  const upper = seatCategory.trim().toUpperCase();
  if (['OPEN', 'LOPEN', 'OBC', 'SC', 'ST', 'VJNT', 'SEBC', 'EWS', 'TFWS', 'MI', 'AI'].includes(upper)) {
    return upper;
  }
  return 'OPEN';
}

function resolveRoundPriority(capRound?: string | null): string[] {
  if (!capRound || capRound.startsWith('All')) return ['1', '2', '3', '4'];
  const m = capRound.match(/([1-4])/);
  return m ? [m[1]] : ['1', '2', '3', '4'];
}

function parseRangeBounds(rangeParam?: string | null): [number, number] | null {
  if (!rangeParam || rangeParam.toLowerCase() === 'all' || rangeParam.startsWith('All')) return null;
  if (/below\s*50/i.test(rangeParam)) return [0, 50];
  const normalized = rangeParam.trim().replace(/%/g, '').replace(/[–—]/g, '-');
  const parts = normalized.split('-');
  if (parts.length === 2) {
    const min = parseFloat(parts[0]);
    const max = parseFloat(parts[1]);
    if (!isNaN(min) && !isNaN(max)) return [min, max];
  }
  return null;
}

export function matchEngineeringRegion(inst: EngineeringInstitute, targetRegion?: string | null): boolean {
  if (!targetRegion || targetRegion === 'All Maharashtra') return true;
  const targets = parseMultiValue(targetRegion);
  if (targets.length === 0) return true;

  return targets.some((rawTarget) => {
    const t = rawTarget.trim();
    if (!t || t === 'All Maharashtra') return true;
    if (t === 'All Mumbai (MMR)' || t === 'All Mumbai') return inst.mmr;
    if (t === 'Konkan') return inst.region.toLowerCase().includes('konkan');
    if (inst.zone && inst.zone.toLowerCase() === t.toLowerCase()) return true;
    if (inst.region && inst.region.toLowerCase() === t.toLowerCase()) return true;

    const hay = `${inst.name} ${inst.loc} ${inst.zone} ${inst.region}`.toLowerCase();
    const tLower = t.toLowerCase();
    return hay.includes(tLower);
  });
}

function matchInstituteStatus(inst: EngineeringInstitute, statusFilter?: string | null): boolean {
  if (!statusFilter || statusFilter.startsWith('All')) return true;
  const s = statusFilter.toLowerCase();
  const full = `${inst.status} ${inst.statusFull}`.toLowerCase();
  if (s === 'government') return full.includes('government') || full.includes('university');
  if (s === 'autonomous') return full.includes('autonomous');
  if (s === 'minority') return full.includes('minority');
  if (s === 'un-aided') return full.includes('un-aided') && !full.includes('autonomous');
  return full.includes(s);
}

function matchBranchFilter(br: EngineeringBranchRecord, branchFilter?: string | null): boolean {
  if (!branchFilter || branchFilter.startsWith('All')) return true;
  if (br.grp.toLowerCase() === branchFilter.trim().toLowerCase()) return true;
  return br.name.toLowerCase().includes(branchFilter.trim().toLowerCase());
}

const INST_NAME_WORDS =
  /\b(college|institute|institutes|institutions|university|school|campus|academy|technology|engineering|management|research|polytechnic|vidyalankar|kendra|diploma|department|arts|science|vidyapeeth|trust|society|mandal)\b/i;
const KEEP_TAIL_INST_WORDS =
  /\b(college|institute|institutes|institutions|university|campus|faculty|department|technology|engineering|management|research|polytechnic|vidyalankar|school|academy)\b/i;
const ADDRESS_TAIL_WORDS = /\b(tal|dist|at\.|post|near|road|rd|highway)\b/i;

/**
 * Strips trailing location/address suffixes from official DTE institute names
 * so the college title does not repeat the location line shown beneath it.
 */
export function cleanEngineeringCollegeName(name: string, loc?: string): string {
  let s = name.trim().replace(/\s+/g, ' ').replace(/\.$/, '').trim();

  while (s.includes(',')) {
    const idx = s.lastIndexOf(',');
    if (idx <= 0) break;
    const head = s.slice(0, idx).trim();
    const tail = s.slice(idx + 1).trim();
    if (!INST_NAME_WORDS.test(head)) break;
    if (KEEP_TAIL_INST_WORDS.test(tail) && !ADDRESS_TAIL_WORDS.test(tail)) break;
    s = head;
  }

  if (loc) {
    const locTokens = [
      loc.trim(),
      ...loc.split(',').map((p) => p.trim()),
    ].filter((p) => p.length >= 4);
    for (const part of locTokens) {
      const esc = part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(?:,|\\s)+(?:${esc})\\.?$`, 'i');
      if (re.test(s)) {
        const stripped = s.replace(re, '').trim();
        if (INST_NAME_WORDS.test(stripped)) {
          s = stripped;
        }
      }
    }
  }

  return s
    .replace(/\s+Ambav\s+Deorukh$/i, '')
    .replace(/\s+PIMPRI\s*-?\s*CHINCHWAD$/i, '')
    .replace(/\s+,/g, ',')
    .replace(/,\s*$/, '')
    .trim();
}

export function getEngineeringInstituteBySlug(
  dataset: EngineeringDataset | null,
  slug: string
): EngineeringInstitute | undefined {
  if (!dataset || !slug) return undefined;
  const s = slug.toLowerCase();
  return dataset.institutes.find((inst) => inst.slug === s || inst.code === s);
}

export function filterEngineeringInstitutes(
  dataset: EngineeringDataset | null,
  params: EngineeringFilterParams
): SearchResultItem[] {
  if (!dataset) return [];

  const catKey = resolveSeatCatKey(params.seatCategory);
  const roundOrder = resolveRoundPriority(params.capRound);
  const rangeBounds = parseRangeBounds(params.range);
  const exactPct = !rangeBounds && params.percentage ? parseFloat(params.percentage) : NaN;
  const q = (params.query || '').trim().toLowerCase();

  interface ScoredCollege {
    inst: EngineeringInstitute;
    topCutoff: number;
    minCutoff: number;
    usedRound: string;
    matchingBranches: { name: string; grp: string; cutoff: number; round: string }[];
  }

  const matched: ScoredCollege[] = [];

  for (const inst of dataset.institutes) {
    if (!matchEngineeringRegion(inst, params.region)) continue;
    if (!matchInstituteStatus(inst, params.status)) continue;

    const instText = `${inst.name} ${inst.code} ${inst.loc} ${inst.region} ${inst.zone} ${inst.statusFull}`.toLowerCase();
    const instMatchesQuery = !q || instText.includes(q);

    const matchingBranches: { name: string; grp: string; cutoff: number; round: string }[] = [];

    for (const br of inst.branches) {
      if (!matchBranchFilter(br, params.branch)) continue;
      if (q && !instMatchesQuery && !br.name.toLowerCase().includes(q) && !br.grp.toLowerCase().includes(q)) {
        continue;
      }

      // Find cutoff for selected round(s) & category
      let foundVal: number | undefined;
      let foundRound = '';
      for (const rNum of roundOrder) {
        const roundMap = br.r[rNum];
        if (!roundMap) continue;
        if (typeof roundMap[catKey] === 'number') {
          foundVal = roundMap[catKey];
          foundRound = rNum;
          break;
        }
        // If user is on default OPEN and institute only publishes AI or LOPEN for that branch
        if (catKey === 'OPEN' && typeof roundMap.AI === 'number') {
          foundVal = roundMap.AI;
          foundRound = rNum;
          break;
        }
      }

      if (foundVal === undefined) continue;

      if (rangeBounds) {
        if (foundVal < rangeBounds[0] || foundVal > rangeBounds[1]) continue;
      } else if (!isNaN(exactPct)) {
        if (foundVal > exactPct) continue;
      }

      matchingBranches.push({
        name: br.name,
        grp: br.grp,
        cutoff: foundVal,
        round: foundRound,
      });
    }

    if (matchingBranches.length === 0) continue;

    matchingBranches.sort((a, b) => b.cutoff - a.cutoff);
    matched.push({
      inst,
      topCutoff: matchingBranches[0].cutoff,
      minCutoff: matchingBranches[matchingBranches.length - 1].cutoff,
      usedRound: matchingBranches[0].round,
      matchingBranches,
    });
  }

  if (params.sort === 'cutoff_asc') {
    matched.sort((a, b) => a.topCutoff - b.topCutoff || a.inst.name.localeCompare(b.inst.name));
  } else if (params.sort === 'name_asc') {
    matched.sort((a, b) => a.inst.name.localeCompare(b.inst.name));
  } else {
    matched.sort((a, b) => b.topCutoff - a.topCutoff || a.inst.name.localeCompare(b.inst.name));
  }

  const activeCatLabel =
    ENGINEERING_SEAT_CATEGORIES.find((c) => c.key === catKey)?.label.split('/')[0].trim() || catKey;

  return matched.map(({ inst, topCutoff, minCutoff, usedRound, matchingBranches }) => {
    const branchPreview = Array.from(new Set(matchingBranches.map((b) => b.grp))).slice(0, 2).join(', ');
    const locationDisplay = inst.loc || (inst.mmr ? inst.zone || 'Mumbai' : inst.region);

    const fullLower = inst.statusFull.toLowerCase();
    const displayStatus = fullLower.includes('autonomous')
      ? inst.status === 'Autonomous'
        ? 'Autonomous'
        : `${inst.status} • Autonomous`
      : inst.status || 'Engineering';

    return {
      id: `eng-cutoff-${inst.code}`,
      category: 'cutoffs',
      badgeCategory: displayStatus,
      badgeSub: `${topCutoff.toFixed(2)}%ile (CAP R${usedRound})`,
      title: cleanEngineeringCollegeName(inst.name, inst.loc),
      subtitle:
        matchingBranches.length > 1
          ? `${matchingBranches.length} Branches • Range: ${minCutoff.toFixed(2)}% – ${topCutoff.toFixed(2)}%`
          : `${matchingBranches[0].name} • CAP R${usedRound} (${activeCatLabel})`,
      meta: [
        branchPreview,
        locationDisplay,
        inst.intake ? `Intake: ${inst.intake}` : `DTE ${inst.code}`,
      ],
      whyRelevant: `CAP R${usedRound} ${activeCatLabel} cutoff: ${topCutoff.toFixed(2)}%ile`,
      tagColor: 'secondary',
      actionLabel: 'View College Details',
      collegeId: inst.slug,
      collegeSlug: inst.slug,
    };
  });
}
