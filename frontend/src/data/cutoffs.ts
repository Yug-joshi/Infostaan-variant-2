import rawLawData from './lawCutoffs.json';
import type { ExamType, LawCutoffEntry } from '../types';

export const LAW_CUTOFFS_2026: LawCutoffEntry[] =
  (rawLawData as { colleges: LawCutoffEntry[] }).colleges;

export const LAW_CATEGORY_LABELS: Record<keyof LawCutoffEntry['cutoffs'], string> = {
  open: 'Open',
  sc: 'SC',
  st: 'ST',
  obc: 'OBC',
  open_ews: 'Open-EWS',
  nt_1: 'NT 1 (NT-B)',
  nt_2: 'NT 2 (NT-C)',
  nt_3: 'NT 3 (NT-D)',
  sebc: 'SEBC',
  dt_vj: 'DT/VJ',
};

export interface CutoffMetadata {
  id: string;
  slug: string;
  collegeId?: string;
  collegeName?: string;
  courseId?: string;
  academicYear?: string;
  stream?: string;
  exam?: ExamType;
  cutoffType?: 'expected' | 'actual';
  documentTitle: string;
  sourceFile: string;
  description?: string;
}

export const CUTOFFS: CutoffMetadata[] = [
  {
    id: 'cutoff_1',
    slug: 'arts-mumbai-pdf',
    collegeId: 'mithibai',
    collegeName: 'Multiple Mumbai Colleges',
    academicYear: '2025-26',
    stream: 'Arts',
    documentTitle: 'Arts (Mumbai)',
    sourceFile: '/pdfs/Arts (Mumbai).pdf',
    description: 'Official cutoff document for Arts stream in Mumbai.',
  },
  {
    id: 'cutoff_2',
    slug: 'arts-pdf',
    collegeId: 'mithibai',
    collegeName: 'Multiple Mumbai Colleges',
    academicYear: '2025-26',
    stream: 'Arts',
    documentTitle: 'Arts',
    sourceFile: '/pdfs/Arts.pdf',
    description: 'Official cutoff document for Arts stream in Mumbai.',
  },
  {
    id: 'cutoff_3',
    slug: 'commerce-mumbai1-pdf',
    collegeId: 'mithibai',
    collegeName: 'Multiple Mumbai Colleges',
    academicYear: '2025-26',
    stream: 'Commerce',
    documentTitle: 'Commerce Mumbai1)',
    sourceFile: '/pdfs/Commerce Mumbai1).pdf',
    description: 'Official cutoff document for Commerce stream in Mumbai.',
  },
  {
    id: 'cutoff_3_hr',
    slug: 'commerce-mumbai1-pdf',
    collegeId: 'hr-college',
    collegeName: 'Multiple Mumbai Colleges',
    academicYear: '2025-26',
    stream: 'Commerce',
    documentTitle: 'Commerce Mumbai1)',
    sourceFile: '/pdfs/Commerce Mumbai1).pdf',
    description: 'Official cutoff document for Commerce stream in Mumbai.',
  },
  {
    id: 'cutoff_4',
    slug: 'commerce-pdf',
    collegeId: 'mithibai',
    collegeName: 'Multiple Mumbai Colleges',
    academicYear: '2025-26',
    stream: 'Commerce',
    documentTitle: 'Commerce',
    sourceFile: '/pdfs/Commerce.pdf',
    description: 'Official cutoff document for Commerce stream in Mumbai.',
  },
  {
    id: 'cutoff_4_hr',
    slug: 'commerce-pdf',
    collegeId: 'hr-college',
    collegeName: 'Multiple Mumbai Colleges',
    academicYear: '2025-26',
    stream: 'Commerce',
    documentTitle: 'Commerce',
    sourceFile: '/pdfs/Commerce.pdf',
    description: 'Official cutoff document for Commerce stream in Mumbai.',
  },
  {
    id: 'cutoff_5',
    slug: 'science-mumbai-pdf',
    collegeId: 'mithibai',
    collegeName: 'Multiple Mumbai Colleges',
    academicYear: '2025-26',
    stream: 'Science',
    documentTitle: 'Science (Mumbai)',
    sourceFile: '/pdfs/Science (Mumbai).pdf',
    description: 'Official cutoff document for Science stream in Mumbai.',
  },
  {
    id: 'cutoff_6',
    slug: 'science-pdf',
    collegeId: 'mithibai',
    collegeName: 'Multiple Mumbai Colleges',
    academicYear: '2025-26',
    stream: 'Science',
    documentTitle: 'Science',
    sourceFile: '/pdfs/Science.pdf',
    description: 'Official cutoff document for Science stream in Mumbai.',
  },
  {
    id: 'cutoff_law_3yr_2026_mumbai',
    slug: 'mh-law-3yr-mumbai-expected-cutoffs-2026',
    collegeName: 'Multiple Mumbai & MMR Law Colleges',
    academicYear: '2026',
    stream: 'Law',
    exam: 'MH CET Law (3-Year LLB)',
    cutoffType: 'expected',
    documentTitle: 'MH LAW 3 Years Mumbai Colleges Expected Cut-off (2026)',
    sourceFile: 'data/lawCutoffs.json',
    description: 'Expected 2026 category-wise cutoffs for 54 Mumbai/MMR 3-year LLB colleges (Infostaan).',
  },
];