import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const JSON_DATA_DIR = process.env.JSON_DATA_DIR || path.resolve(__dirname, 'json');

interface DatasetEnvelope<T> {
  meta?: Record<string, unknown>;
  [key: string]: unknown;
}

const cache = new Map<string, unknown>();

function loadJsonFile<T>(filename: string): T {
  const cached = cache.get(filename);
  if (cached !== undefined) {
    return cached as T;
  }
  const filePath = path.join(JSON_DATA_DIR, filename);
  if (!fs.existsSync(filePath)) {
    throw new Error(`JSON dataset not found: ${filePath}`);
  }
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
  cache.set(filename, parsed);
  return parsed;
}

export function clearDatasetCache(): void {
  cache.clear();
}

export interface EngineeringCollegeRecord {
  id: string;
  instituteCode: string;
  collegeName: string;
  district: string | null;
  city: string | null;
  mumbaiZone: string | null;
  dteRegion: string;
  state: string;
  isMumbai: boolean;
  isMMR: boolean;
  homeUniversity: string | null;
  institutionType: string | null;
  ownership: string | null;
  statusFull: string | null;
  approvedIntakeTotal: number | null;
  courses: { courseCode: string; courseName: string; branchGroup: string }[];
  source: Record<string, unknown>;
}

export interface EngineeringCutoffRecord {
  id: string;
  academicYear: string;
  exam: string;
  instituteCode: string;
  collegeName: string;
  courseCode: string;
  courseName: string;
  admissionRound: string;
  roundNumber: number;
  stage: string;
  seatSection: string | null;
  category: string;
  canonicalCategory: string;
  gender: string | null;
  seatType: string;
  quota: string | null;
  cutoff: {
    type: 'percentile';
    value: number;
    rank: number | null;
  };
  isMumbai: boolean;
  isMMR: boolean;
  source: { file: string; page: number };
}

export interface EngineeringIntakeRecord {
  id: string;
  academicYear: string;
  instituteCode: string;
  collegeName: string | null;
  statusFull: string | null;
  courseCode: string | null;
  courseName: string | null;
  intakeLevel: string;
  approvedIntake: number | null;
  city: string | null;
  district: string | null;
  state: string;
  isMumbai: boolean;
  isMMR: boolean;
  source: Record<string, unknown>;
}

export interface JuniorCollegeRecord {
  id: string;
  collegeName: string;
  region: string;
  state: string;
  isMumbaiDivision: boolean;
  isMumbai: boolean | null;
  locationNote: string;
  choiceCodes: string[];
  streams: string[];
  statuses: string[];
  mediums: string[];
  sources: { file: string; page: number }[];
}

export interface FyjcCutoffRecord {
  id: string;
  academicYear: string | null;
  stream: string;
  region: string;
  collegeName: string;
  status: string | null;
  medium: string | null;
  choiceCode: string;
  category: string;
  admissionRound: string | null;
  cutoff: {
    type: 'percentage';
    value: number;
    marks: number | null;
    outOf: number | null;
  };
  isMumbaiDivision: boolean;
  isMumbai: boolean | null;
  locationNote: string;
  source: { file: string; page: number; extractionMethod?: string };
  alsoInSources?: { file: string; page: number }[];
}

export interface CourseRecord {
  id: string;
  courseName: string;
  shortName?: string;
  courseCode: string | null;
  qualificationLevel: string | null;
  stream: string | null;
  awardingBody?: string | null;
  duration: string | null;
  eligibility: string | null;
  source: Record<string, unknown>;
  [key: string]: unknown;
}

export class JsonDatasetRepository {
  public static getDataSources(): DatasetEnvelope<unknown> {
    return loadJsonFile<DatasetEnvelope<unknown>>('data-sources.json');
  }

  public static getEngineeringColleges(): { meta?: Record<string, unknown>; colleges: EngineeringCollegeRecord[] } {
    return loadJsonFile('engineering-colleges.json');
  }

  public static getEngineeringCutoffs(): { meta?: Record<string, unknown>; cutoffs: EngineeringCutoffRecord[] } {
    return loadJsonFile('engineering-cutoffs.json');
  }

  public static getEngineeringIntake(): { meta?: Record<string, unknown>; intakeCapacity: EngineeringIntakeRecord[] } {
    return loadJsonFile('engineering-intake-capacity.json');
  }

  public static getJuniorColleges(): { meta?: Record<string, unknown>; colleges: JuniorCollegeRecord[] } {
    return loadJsonFile('junior-colleges.json');
  }

  public static getFyjcCutoffs(): { meta?: Record<string, unknown>; cutoffs: FyjcCutoffRecord[] } {
    return loadJsonFile('fyjc-cutoffs.json');
  }

  public static getCourses(): { meta?: Record<string, unknown>; courses: CourseRecord[] } {
    return loadJsonFile('courses.json');
  }

  public static getAdmissionCategories(): DatasetEnvelope<unknown> {
    return loadJsonFile('admission-categories.json');
  }

  public static getAdmissionRounds(): DatasetEnvelope<unknown> {
    return loadJsonFile('admission-rounds.json');
  }

  public static getEntranceExams(): DatasetEnvelope<unknown> {
    return loadJsonFile('entrance-exams.json');
  }

  public static paginate<T>(items: T[], pageRaw: unknown, limitRaw: unknown, defaultLimit = 50, maxLimit = 200) {
    const parsedPage = Number.parseInt(String(pageRaw ?? '1'), 10);
    const parsedLimit = Number.parseInt(String(limitRaw ?? String(defaultLimit)), 10);
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, maxLimit)
      : defaultLimit;
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;
    return {
      items: items.slice(offset, offset + limit),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }
}
