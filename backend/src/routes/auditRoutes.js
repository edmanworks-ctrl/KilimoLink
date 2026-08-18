import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { AuditLogModel } from '../models/AuditLogModel.js';

const router = Router();
router.use(authenticate);

// GET /api/audit/recent
router.get('/recent', async (req, res, next) => {
  try {
    const logs = await AuditLogModel.listRecent(50);
    res.json(logs);
  } catch (err) {
    next(err);
  }
});

export default router;
