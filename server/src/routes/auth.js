import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getCurrentUser, loginUser, registerUser } from '../services/authService.js';

export function createAuthRouter(db) {
  const router = Router();

  router.post('/register', async (req, res, next) => {
    try {
      const result = await registerUser(db, req.body || {});
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const result = await loginUser(db, req.body || {});
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', requireAuth, async (req, res, next) => {
    try {
      const user = await getCurrentUser(db, req.user.id);
      res.status(200).json({ user });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
