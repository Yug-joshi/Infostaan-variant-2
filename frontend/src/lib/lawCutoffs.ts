import { LAW_CUTOFFS_2026 } from '../data/cutoffs';
import type { LawCategoryKey, LawCutoffEntry } from '../types';
import { resolveCanonicalRegion, parseMultiValue } from './categoryFilters';

const LAW_CATEGORY_MAP: Record<string, LawCategoryKey> = {
    open: 'open',
    sc: 'sc',
    st: 'st',
    obc: 'obc',
    'open-ews': 'open_ews',
    open_ews: 'open_ews',
    ews: 'open_ews',
    'nt 1 (nt-b)': 'nt_1',
    'nt-b': 'nt_1',
    nt_1: 'nt_1',
    nt1: 'nt_1',
    'nt 2 (nt-c)': 'nt_2',
    'nt-c': 'nt_2',
    nt_2: 'nt_2',
    nt2: 'nt_2',
    'nt 3 (nt-d)': 'nt_3',
    'nt-d': 'nt_3',
    nt_3: 'nt_3',
    nt3: 'nt_3',
    sebc: 'sebc',
    'dt/vj': 'dt_vj',
    dt_vj: 'dt_vj',
    vjnt: 'dt_vj',
};

export function buildLawSearchToken(college: LawCutoffEntry): string {
    const cleanName = college.collegeName.replace(/\s*\(R\d+\)\s*/gi, ' ').trim();
    return `${cleanName} ${college.city}`.toLowerCase();
}

export function normalizeLawCategory(label: string): LawCategoryKey {
    return LAW_CATEGORY_MAP[label.trim().toLowerCase()] ?? 'open';
}

export function getLawCutoffValue(
    college: LawCutoffEntry,
    categoryLabel: string
): number | null {
    const key = normalizeLawCategory(categoryLabel);
    const val = college.cutoffs[key];
    return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

export function formatLawCutoff(value: number | null | undefined): string {
    return typeof value === 'number' && Number.isFinite(value)
        ? `${value.toFixed(2)}%`
        : '—';
}

/**
 * Matches a Law college's `city` against either:
 * - A canonical Mumbai region ("South Mumbai", "Western Suburbs", "Harbour / Central-East", etc.)
 * - A direct city/suburb substring ("Thane", "Navi Mumbai", "Dombivli", "Mumbai")
 */
export function matchLawRegion(college: LawCutoffEntry, regionFilter?: string): boolean {
    if (!regionFilter || regionFilter === 'All Mumbai' || regionFilter === 'All Mumbai (MMR)') {
        return true;
    }

    const targets = parseMultiValue(regionFilter);
    const cityLower = college.city.toLowerCase();
    const resolvedRegion = resolveCanonicalRegion(college.city);

    return targets.some((rawTarget) => {
        const t = rawTarget.trim();
        if (!t || t === 'All Mumbai' || t === 'All Mumbai (MMR)') return true;

        const canonicalTarget = resolveCanonicalRegion(t);
        if (canonicalTarget) {
            // "Mumbai" in the PDF covers South/Central/Western core colleges when user picks Mumbai
            if (resolvedRegion === canonicalTarget) return true;
            if (cityLower === 'mumbai' && canonicalTarget !== 'Harbour / Central-East') return true;
            return false;
        }

        return cityLower.includes(t.toLowerCase());
    });
}

export function filterLawColleges(
    colleges: LawCutoffEntry[] = LAW_CUTOFFS_2026,
    options: {
        percentile?: number | null;
        category?: string;
        region?: string;
        city?: string;
        query?: string;
    } = {}
): LawCutoffEntry[] {
    const { percentile, category = 'Open', region, city, query } = options;
    const queryNorm = query?.trim().toLowerCase();
    const locationFilter = region || city;

    return colleges.filter((college) => {
        if (queryNorm && !buildLawSearchToken(college).includes(queryNorm)) {
            return false;
        }

        if (locationFilter && !matchLawRegion(college, locationFilter)) {
            return false;
        }

        const cutoff = getLawCutoffValue(college, category);

        if (typeof percentile === 'number' && Number.isFinite(percentile)) {
            // Never coerce null to 0 — unavailable categories are not eligible.
            if (cutoff === null || percentile < cutoff) return false;
        }

        return true;
    });
}