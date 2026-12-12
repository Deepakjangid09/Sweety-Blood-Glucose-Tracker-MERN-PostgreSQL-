import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getReports } from '../services/reportService.js';

export function createReportsRouter(db, getToday) {
  const router = Router();

  router.use(requireAuth);

  router.get('/', async (req, res, next) => {
    try {
      const selectedDate = req.query.date || getToday();
      const report = await getReports(db, req.user.id, selectedDate);
      res.status(200).json(report);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
