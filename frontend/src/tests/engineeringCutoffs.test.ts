import fs from 'node:fs';
import path from 'node:path';
import {
  ENGINEERING_PERCENTILE_RANGES,
  ENGINEERING_SIDEBAR_REGIONS,
  filterEngineeringInstitutes,
  getEngineeringInstituteBySlug,
  loadEngineeringCutoffs,
} from '../lib/engineeringCutoffs';

async function runTests() {
  console.log('=== Running Engineering Cutoffs Tests ===');
  let passed = 0;
  let total = 0;

  function assert(condition: boolean, name: string) {
    total++;
    if (condition) {
      console.log(`PASS [${total}]: ${name}`);
      passed++;
    } else {
      console.error(`FAIL [${total}]: ${name}`);
      process.exitCode = 1;
    }
  }

  const dataset = await loadEngineeringCutoffs();
  assert(dataset.institutes.length === 380, `Dataset has 380 institutes (got ${dataset.institutes.length})`);

  // 1. All Maharashtra vs All Mumbai (MMR)
  const allMah = filterEngineeringInstitutes(dataset, { region: 'All Maharashtra' });
  const mmrOnly = filterEngineeringInstitutes(dataset, { region: 'All Mumbai (MMR)' });
  assert(allMah.length === 380, `All Maharashtra returns all 380 institutes (got ${allMah.length})`);
  assert(mmrOnly.length === 62, `All Mumbai (MMR) returns 62 MMR institutes (got ${mmrOnly.length})`);

  // 2. Western Suburbs includes SPIT & DJ Sanghvi, excludes VJTI & COEP
  const western = filterEngineeringInstitutes(dataset, { region: 'Western Suburbs' });
  assert(
    western.some((i) => i.collegeId === 'eng-03215'),
    'Western Suburbs includes Sardar Patel Institute of Technology (03215)'
  );
  assert(
    western.some((i) => i.collegeId === 'eng-03199'),
    'Western Suburbs includes D.J. Sanghvi College of Engineering (03199)'
  );
  assert(
    !western.some((i) => i.collegeId === 'eng-03012'),
    'Western Suburbs excludes VJTI Matunga (03012)'
  );
  assert(
    !western.some((i) => i.collegeId === 'eng-16006'),
    'Western Suburbs excludes COEP Pune (16006)'
  );

  // 3. Multi-region OR logic (South Mumbai, Central Suburbs)
  const southCentral = filterEngineeringInstitutes(dataset, {
    region: 'South Mumbai, Central Suburbs',
  });
  assert(
    southCentral.some((i) => i.collegeId === 'eng-03183') &&
      southCentral.some((i) => i.collegeId === 'eng-03012'),
    'Multi-region includes Saboo Siddik (South Mumbai) and VJTI (Central Suburbs)'
  );

  // 4. Branch + Percentile Range + Extra Sidebar Filters (CAP Round, Category, Institute Type)
  const topCsMmr = filterEngineeringInstitutes(dataset, {
    region: 'All Mumbai (MMR)',
    branch: 'Computer Engineering & CSE',
    range: '95-100',
    capRound: 'CAP Round 1',
    seatCategory: 'General / Open',
    status: 'Autonomous',
  });
  assert(
    topCsMmr.length > 0 && topCsMmr.some((i) => i.collegeId === 'eng-03215'),
    'Autonomous MMR CS/CSE 95-100% CAP R1 General includes SPIT'
  );
  assert(
    topCsMmr.every((i) => i.badgeCategory.toLowerCase().includes('autonomous')),
    'Status filter Autonomous only returns Autonomous institutes'
  );

  // 5. Exact percentile filtering (<=)
  const under80 = filterEngineeringInstitutes(dataset, {
    region: 'All Mumbai (MMR)',
    branch: 'Mechanical Engineering',
    percentage: '80',
    capRound: 'CAP Round 1',
  });
  assert(
    under80.length > 0 &&
      under80.every((i) => {
        const num = parseFloat((i.badgeSub || '').split('%')[0]);
        return !isNaN(num) && num <= 80;
      }),
    'Exact percentile <= 80 only returns colleges with matching branch cutoff <= 80'
  );

  // 6. Detail lookup by slug
  const vjti = getEngineeringInstituteBySlug(dataset, 'eng-03012');
  assert(
    Boolean(vjti && vjti.intake > 0 && vjti.branches.length > 0),
    'getEngineeringInstituteBySlug finds VJTI with intake and branches'
  );

  // 7. Verify CutoffModal removed JEE Main wording
  const modalPath = path.resolve(process.cwd(), 'src/components/CutoffModal.tsx');
  const modalSrc = fs.readFileSync(modalPath, 'utf-8');
  assert(!/jee\s*main|jeemain/i.test(modalSrc), 'CutoffModal contains no JEE Main / jeemain wording');

  // 8. Verify ResultFilterDrawer has no FYJC / 11th switcher button
  const drawerPath = path.resolve(process.cwd(), 'src/components/ResultFilterDrawer.tsx');
  const drawerSrc = fs.readFileSync(drawerPath, 'utf-8');
  assert(
    !drawerSrc.includes('Education Level') && !drawerSrc.includes("'FYJC / 11th'"),
    'ResultFilterDrawer does not render FYJC / 11th Education Level switcher'
  );

  // 9. Verify Engineering sidebar regions only include All Maharashtra + Mumbai zones
  assert(
    ENGINEERING_SIDEBAR_REGIONS.length === 7 &&
      ENGINEERING_SIDEBAR_REGIONS.includes('All Maharashtra') &&
      !ENGINEERING_SIDEBAR_REGIONS.some((r) => /Pune|Nashik|Nagpur|Aurangabad|Amravati|Konkan|Thane/i.test(r)),
    'ENGINEERING_SIDEBAR_REGIONS has only All Maharashtra, All Mumbai (MMR), and Mumbai zones'
  );

  // 10. Verify percentile ranges start from lowest available (> 0)
  const lowestRange = ENGINEERING_PERCENTILE_RANGES[ENGINEERING_PERCENTILE_RANGES.length - 1];
  assert(
    lowestRange.id === '0.01-50' && lowestRange.min === 0.01 && lowestRange.label === '0.01–50%',
    'Lowest percentile range starts from 0.01% rather than 0'
  );

  // 11. Verify college card titles do not repeat trailing location
  const djCard = western.find((i) => i.collegeId === 'eng-03199');
  assert(
    Boolean(djCard && !djCard.title.includes('Vile Parle,Mumbai') && !djCard.title.endsWith('Mumbai')),
    'D.J. Sanghvi title strips repeated trailing location'
  );
  const allMahCards = filterEngineeringInstitutes(dataset, { region: 'All Maharashtra' });
  const dattaCard = allMahCards.find((i) => i.collegeId === 'eng-06628');
  assert(
    Boolean(dattaCard && dattaCard.title === 'Dattakala Group Of Institutions'),
    'Dattakala Group Of Institutions strips trailing address suffix'
  );

  console.log(`\nSummary: ${passed}/${total} Engineering cutoff tests passed.`);
}

runTests();
