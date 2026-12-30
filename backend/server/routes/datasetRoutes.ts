import { Router } from 'express';
import {
  getAdmissionCategoriesHandler,
  getAdmissionRoundsHandler,
  getCoursesHandler,
  getDataSourcesHandler,
  getEngineeringCollegesHandler,
  getEngineeringCutoffsHandler,
  getEngineeringIntakeHandler,
  getEntranceExamsHandler,
  getFyjcCutoffsHandler,
  getJuniorCollegesHandler,
} from '../controllers/datasetController.js';

const router = Router();

/**
 * Structured JSON datasets migrated from PDFs & Excel source files.
 * All large list endpoints support server-side filtering and pagination (?page=1&limit=50).
 */
router.get('/sources', getDataSourcesHandler);
router.get('/engineering/colleges', getEngineeringCollegesHandler);
router.get('/engineering/cutoffs', getEngineeringCutoffsHandler);
router.get('/engineering/intake', getEngineeringIntakeHandler);
router.get('/fyjc/colleges', getJuniorCollegesHandler);
router.get('/fyjc/cutoffs', getFyjcCutoffsHandler);
router.get('/courses', getCoursesHandler);
router.get('/admission-categories', getAdmissionCategoriesHandler);
router.get('/admission-rounds', getAdmissionRoundsHandler);
router.get('/entrance-exams', getEntranceExamsHandler);

export default router;
