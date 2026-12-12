import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  createReading,
  deleteReading,
  listReadings,
  updateReading,
} from '../services/readingService.js';

export function createReadingsRouter(db, getToday) {
  const router = Router();

  router.use(requireAuth);

  router.get('/', async (req, res, next) => {
    try {
      const result = await listReadings(db, req.user.id, {
        page: req.query.page,
        limit: req.query.limit,
        date: req.query.date,
      });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const reading = await createReading(
        db,
        req.user.id,
        req.body || {},
        getToday()
      );
      res.status(201).json({ reading });
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', async (req, res, next) => {
    try {
      const reading = await updateReading(
        db,
        req.user.id,
        req.params.id,
        req.body || {},
        getToday()
      );
      res.status(200).json({ reading });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const result = await deleteReading(db, req.user.id, req.params.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
