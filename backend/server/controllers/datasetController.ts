import { Request, Response } from 'express';
import { JsonDatasetRepository } from '../data/jsonDatasetRepository.js';

function strParam(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

function numParam(val: unknown): number | null {
  if (typeof val !== 'string' || val.trim() === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function boolParam(val: unknown): boolean | null {
  if (typeof val !== 'string') return null;
  const v = val.trim().toLowerCase();
  if (v === 'true' || v === '1') return true;
  if (v === 'false' || v === '0') return false;
  return null;
}

export const getDataSourcesHandler = (_req: Request, res: Response): void => {
  res.json({ success: true, ...JsonDatasetRepository.getDataSources() });
};

export const getEngineeringCollegesHandler = (req: Request, res: Response): void => {
  const { colleges, meta } = JsonDatasetRepository.getEngineeringColleges();
  const q = strParam(req.query.search).toLowerCase();
  const city = strParam(req.query.city).toLowerCase();
  const district = strParam(req.query.district).toLowerCase();
  const zone = strParam(req.query.zone).toLowerCase();
  const region = strParam(req.query.region).toLowerCase();
  const ownership = strParam(req.query.ownership).toLowerCase();
  const course = strParam(req.query.course).toLowerCase();
  const isMumbai = boolParam(req.query.isMumbai);
  const isMMR = boolParam(req.query.isMMR);

  let filtered = colleges;
  if (isMumbai !== null) filtered = filtered.filter((c) => c.isMumbai === isMumbai);
  if (isMMR !== null) filtered = filtered.filter((c) => c.isMMR === isMMR);
  if (city) filtered = filtered.filter((c) => (c.city || '').toLowerCase() === city);
  if (district) filtered = filtered.filter((c) => (c.district || '').toLowerCase() === district);
  if (zone) filtered = filtered.filter((c) => (c.mumbaiZone || '').toLowerCase().includes(zone));
  if (region) filtered = filtered.filter((c) => c.dteRegion.toLowerCase().includes(region));
  if (ownership) filtered = filtered.filter((c) => (c.ownership || '').toLowerCase().includes(ownership));
  if (course) {
    filtered = filtered.filter((c) =>
      c.courses.some(
        (b) =>
          b.courseCode.toLowerCase() === course ||
          b.courseName.toLowerCase().includes(course) ||
          b.branchGroup.toLowerCase().includes(course)
      )
    );
  }
  if (q) {
    filtered = filtered.filter(
      (c) =>
        c.collegeName.toLowerCase().includes(q) ||
        c.instituteCode.toLowerCase().includes(q) ||
        (c.city || '').toLowerCase().includes(q) ||
        (c.mumbaiZone || '').toLowerCase().includes(q)
    );
  }

  const paged = JsonDatasetRepository.paginate(filtered, req.query.page, req.query.limit, 50, 200);
  res.json({
    success: true,
    meta,
    pagination: paged.pagination,
    colleges: paged.items,
  });
};

export const getEngineeringCutoffsHandler = (req: Request, res: Response): void => {
  const { cutoffs, meta } = JsonDatasetRepository.getEngineeringCutoffs();
  const q = strParam(req.query.search).toLowerCase();
  const instituteCode = strParam(req.query.instituteCode);
  const courseCode = strParam(req.query.courseCode);
  const course = strParam(req.query.course).toLowerCase();
  const exam = strParam(req.query.exam).toLowerCase();
  const category = strParam(req.query.category).toUpperCase();
  const canonicalCategory = strParam(req.query.canonicalCategory).toUpperCase();
  const year = strParam(req.query.academicYear);
  const round = strParam(req.query.round).toLowerCase();
  const roundNumber = numParam(req.query.roundNumber);
  const seatType = strParam(req.query.seatType).toLowerCase();
  const minCutoff = numParam(req.query.minCutoff);
  const maxCutoff = numParam(req.query.maxCutoff);
  const isMumbai = boolParam(req.query.isMumbai);
  const isMMR = boolParam(req.query.isMMR);
  const sort = strParam(req.query.sort).toLowerCase();

  let filtered = cutoffs;
  if (isMumbai !== null) filtered = filtered.filter((r) => r.isMumbai === isMumbai);
  if (isMMR !== null) filtered = filtered.filter((r) => r.isMMR === isMMR);
  if (instituteCode) filtered = filtered.filter((r) => r.instituteCode === instituteCode);
  if (courseCode) filtered = filtered.filter((r) => r.courseCode === courseCode);
  if (year) filtered = filtered.filter((r) => r.academicYear === year);
  if (roundNumber !== null) filtered = filtered.filter((r) => r.roundNumber === roundNumber);
  if (round) filtered = filtered.filter((r) => r.admissionRound.toLowerCase() === round);
  if (exam) filtered = filtered.filter((r) => r.exam.toLowerCase().includes(exam));
  if (category) filtered = filtered.filter((r) => r.category.toUpperCase() === category);
  if (canonicalCategory) filtered = filtered.filter((r) => r.canonicalCategory.toUpperCase() === canonicalCategory);
  if (seatType) filtered = filtered.filter((r) => r.seatType.toLowerCase().includes(seatType));
  if (course) filtered = filtered.filter((r) => r.courseName.toLowerCase().includes(course));
  if (minCutoff !== null) filtered = filtered.filter((r) => r.cutoff.value >= minCutoff);
  if (maxCutoff !== null) filtered = filtered.filter((r) => r.cutoff.value <= maxCutoff);
  if (q) {
    filtered = filtered.filter(
      (r) =>
        r.collegeName.toLowerCase().includes(q) ||
        r.courseName.toLowerCase().includes(q) ||
        r.instituteCode.includes(q) ||
        r.courseCode.includes(q)
    );
  }

  if (sort === 'cutoff_desc') {
    filtered = [...filtered].sort((a, b) => b.cutoff.value - a.cutoff.value);
  } else if (sort === 'cutoff_asc') {
    filtered = [...filtered].sort((a, b) => a.cutoff.value - b.cutoff.value);
  } else if (sort === 'name_asc') {
    filtered = [...filtered].sort((a, b) => a.collegeName.localeCompare(b.collegeName, undefined, { sensitivity: 'base' }));
  } else if (sort === 'rank_asc') {
    filtered = [...filtered].sort((a, b) => (a.cutoff.rank ?? Infinity) - (b.cutoff.rank ?? Infinity));
  }

  const paged = JsonDatasetRepository.paginate(filtered, req.query.page, req.query.limit, 50, 200);
  res.json({
    success: true,
    meta,
    pagination: paged.pagination,
    cutoffs: paged.items,
  });
};

export const getEngineeringIntakeHandler = (req: Request, res: Response): void => {
  const { intakeCapacity, meta } = JsonDatasetRepository.getEngineeringIntake();
  const q = strParam(req.query.search).toLowerCase();
  const instituteCode = strParam(req.query.instituteCode);
  const isMumbai = boolParam(req.query.isMumbai);
  const isMMR = boolParam(req.query.isMMR);

  let filtered = intakeCapacity;
  if (isMumbai !== null) filtered = filtered.filter((r) => r.isMumbai === isMumbai);
  if (isMMR !== null) filtered = filtered.filter((r) => r.isMMR === isMMR);
  if (instituteCode) filtered = filtered.filter((r) => r.instituteCode === instituteCode);
  if (q) {
    filtered = filtered.filter(
      (r) =>
        (r.collegeName || '').toLowerCase().includes(q) ||
        r.instituteCode.includes(q)
    );
  }

  const paged = JsonDatasetRepository.paginate(filtered, req.query.page, req.query.limit, 50, 200);
  res.json({
    success: true,
    meta,
    pagination: paged.pagination,
    intakeCapacity: paged.items,
  });
};

export const getJuniorCollegesHandler = (req: Request, res: Response): void => {
  const { colleges, meta } = JsonDatasetRepository.getJuniorColleges();
  const q = strParam(req.query.search).toLowerCase();
  const region = strParam(req.query.region).toLowerCase();
  const stream = strParam(req.query.stream).toLowerCase();
  const medium = strParam(req.query.medium).toLowerCase();
  const isMumbaiDivision = boolParam(req.query.isMumbaiDivision);
  const isMumbai = boolParam(req.query.isMumbai);

  let filtered = colleges;
  if (isMumbaiDivision !== null) filtered = filtered.filter((c) => c.isMumbaiDivision === isMumbaiDivision);
  if (isMumbai !== null) filtered = filtered.filter((c) => c.isMumbai === isMumbai);
  if (region) filtered = filtered.filter((c) => c.region.toLowerCase() === region);
  if (stream) filtered = filtered.filter((c) => c.streams.some((s) => s.toLowerCase() === stream));
  if (medium) filtered = filtered.filter((c) => c.mediums.some((m) => m.toLowerCase() === medium));
  if (q) {
    filtered = filtered.filter(
      (c) =>
        c.collegeName.toLowerCase().includes(q) ||
        c.choiceCodes.some((cc) => cc.toLowerCase().includes(q))
    );
  }

  const paged = JsonDatasetRepository.paginate(filtered, req.query.page, req.query.limit, 50, 200);
  res.json({
    success: true,
    meta,
    pagination: paged.pagination,
    colleges: paged.items,
  });
};

export const getFyjcCutoffsHandler = (req: Request, res: Response): void => {
  const { cutoffs, meta } = JsonDatasetRepository.getFyjcCutoffs();
  const q = strParam(req.query.search).toLowerCase();
  const stream = strParam(req.query.stream).toLowerCase();
  const region = strParam(req.query.region).toLowerCase();
  const status = strParam(req.query.status).toLowerCase();
  const medium = strParam(req.query.medium).toLowerCase();
  const choiceCode = strParam(req.query.choiceCode).toUpperCase();
  const minCutoff = numParam(req.query.minCutoff);
  const maxCutoff = numParam(req.query.maxCutoff);
  const isMumbaiDivision = boolParam(req.query.isMumbaiDivision);
  const isMumbai = boolParam(req.query.isMumbai);
  const sort = strParam(req.query.sort).toLowerCase();

  let filtered = cutoffs;
  if (isMumbaiDivision !== null) filtered = filtered.filter((r) => r.isMumbaiDivision === isMumbaiDivision);
  if (isMumbai !== null) filtered = filtered.filter((r) => r.isMumbai === isMumbai);
  if (stream) filtered = filtered.filter((r) => r.stream.toLowerCase() === stream);
  if (region) filtered = filtered.filter((r) => r.region.toLowerCase() === region);
  if (status) filtered = filtered.filter((r) => (r.status || '').toLowerCase() === status);
  if (medium) filtered = filtered.filter((r) => (r.medium || '').toLowerCase() === medium);
  if (choiceCode) filtered = filtered.filter((r) => r.choiceCode.toUpperCase() === choiceCode);
  if (minCutoff !== null) filtered = filtered.filter((r) => r.cutoff.value >= minCutoff);
  if (maxCutoff !== null) filtered = filtered.filter((r) => r.cutoff.value <= maxCutoff);
  if (q) {
    filtered = filtered.filter(
      (r) =>
        r.collegeName.toLowerCase().includes(q) ||
        r.choiceCode.toLowerCase().includes(q)
    );
  }

  if (sort === 'cutoff_desc') {
    filtered = [...filtered].sort((a, b) => b.cutoff.value - a.cutoff.value);
  } else if (sort === 'cutoff_asc') {
    filtered = [...filtered].sort((a, b) => a.cutoff.value - b.cutoff.value);
  } else if (sort === 'name_asc') {
    filtered = [...filtered].sort((a, b) => a.collegeName.localeCompare(b.collegeName, undefined, { sensitivity: 'base' }));
  }

  const paged = JsonDatasetRepository.paginate(filtered, req.query.page, req.query.limit, 50, 200);
  res.json({
    success: true,
    meta,
    pagination: paged.pagination,
    cutoffs: paged.items,
  });
};

export const getCoursesHandler = (req: Request, res: Response): void => {
  const { courses, meta } = JsonDatasetRepository.getCourses();
  const q = strParam(req.query.search).toLowerCase();
  const stream = strParam(req.query.stream).toLowerCase();

  let filtered = courses;
  if (stream) filtered = filtered.filter((c) => (c.stream || '').toLowerCase().includes(stream));
  if (q) {
    filtered = filtered.filter(
      (c) =>
        c.courseName.toLowerCase().includes(q) ||
        (c.shortName || '').toLowerCase().includes(q) ||
        (c.stream || '').toLowerCase().includes(q)
    );
  }

  res.json({
    success: true,
    meta,
    count: filtered.length,
    courses: filtered,
  });
};

export const getAdmissionCategoriesHandler = (_req: Request, res: Response): void => {
  res.json({ success: true, ...JsonDatasetRepository.getAdmissionCategories() });
};

export const getAdmissionRoundsHandler = (_req: Request, res: Response): void => {
  res.json({ success: true, ...JsonDatasetRepository.getAdmissionRounds() });
};

export const getEntranceExamsHandler = (_req: Request, res: Response): void => {
  res.json({ success: true, ...JsonDatasetRepository.getEntranceExams() });
};
