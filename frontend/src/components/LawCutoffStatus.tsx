import React from 'react';
import type { LawCutoffEntry } from '../types';
import { formatLawCutoff, getLawCutoffValue } from '../lib/lawCutoffs';

interface LawCutoffStatusProps {
    college: LawCutoffEntry;
    selectedCategory: string;
    userPercentile: number | null;
}

export const LawCutoffStatus: React.FC<LawCutoffStatusProps> = ({
    college,
    selectedCategory,
    userPercentile,
}) => {
    const activeCutoff = getLawCutoffValue(college, selectedCategory);
    const isEligible =
        activeCutoff !== null &&
        userPercentile !== null &&
        userPercentile >= activeCutoff;

    return (
        <div className="flex flex-wrap items-center gap-2">
            {college.exam === 'MH CET Law (3-Year LLB)' &&
                college.cutoffType === 'expected' && (
                    <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                        Expected 2026 (Infostaan)
                    </span>
                )}

            <span className="font-semibold">{formatLawCutoff(activeCutoff)}</span>

            {activeCutoff === null ? (
                <span className="text-xs text-slate-500">Not available</span>
            ) : isEligible ? (
                <span className="text-xs font-medium text-emerald-700">Eligible</span>
            ) : null}
        </div>
    );
};