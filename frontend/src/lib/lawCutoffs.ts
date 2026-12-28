import { LAW_CUTOFFS_2026 } from '../data/cutoffs';
import type { LawCategoryKey, LawCutoffEntry } from '../types';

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

/** Strip parenthetical round tags like "(R2)" or "(R3)" for search tokens only. */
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

export function filterLawColleges(
    colleges: LawCutoffEntry[] = LAW_CUTOFFS_2026,
    options: {
        percentile?: number;
        category?: string;
        city?: string;
        query?: string;
    } = {}
): LawCutoffEntry[] {
    const { percentile, category = 'Open', city, query } = options;
    const cityNorm = city?.trim().toLowerCase();
    const queryNorm = query?.trim().toLowerCase();

    return colleges.filter((college) => {
        if (queryNorm && !buildLawSearchToken(college).includes(queryNorm)) {
            return false;
        }
        if (cityNorm && !college.city.toLowerCase().includes(cityNorm)) {
            return false;
        }
        if (typeof percentile === 'number') {
            const cutoff = getLawCutoffValue(college, category);
            // Never coerce null to 0 — unavailable categories are not eligible.
            if (cutoff === null || percentile < cutoff) return false;
        }
        return true;
    });
}