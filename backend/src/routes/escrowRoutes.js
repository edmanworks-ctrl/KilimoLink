import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { EscrowService } from '../services/EscrowService.js';

const router = Router();

// Apply authentication to all escrow routes
router.use(authenticate);

// Get escrow by order ID — must be BEFORE /:id so 'order' isn't treated as an id
router.get('/order/:orderId', async (req, res, next) => {
  try {
    const escrow = await EscrowService.getEscrowByOrder(req.params.orderId, req.user);
    res.json(escrow);
  } catch (err) {
    next(err);
  }
});

// Get escrow summary — must be BEFORE /:id so 'summary' isn't treated as an id
router.get('/summary', async (req, res, next) => {
  try {
    const summary = await EscrowService.getEscrowSummary();
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

// Get escrow details by ID
router.get('/:id', async (req, res, next) => {
  try {
    const escrow = await EscrowService.getEscrowDetails(req.params.id, req.user);
    res.json(escrow);
  } catch (err) {
    next(err);
  }
});

// Admin-only routes
router.use(requireRole('admin'));

// Release escrow funds (admin only)
router.post('/:id/release', async (req, res, next) => {
  try {
    const escrow = await EscrowService.releaseEscrow(req.params.id, req.user);
    res.json(escrow);
  } catch (err) {
    next(err);
  }
});

// Mark escrow as disputed (admin only)
router.post('/:id/dispute', async (req, res, next) => {
  try {
    const escrow = await EscrowService.disputeEscrow(req.params.id, req.user);
    res.json(escrow);
  } catch (err) {
    next(err);
  }
});

// Refund escrow (admin only)
router.post('/:id/refund', async (req, res, next) => {
  try {
    const escrow = await EscrowService.refundEscrow(req.params.id, req.user);
    res.json(escrow);
  } catch (err) {
    next(err);
  }
});

// List escrows by status (admin only)
router.get('/status/:status', async (req, res, next) => {
  try {
    const escrows = await EscrowService.listEscrowsByStatus(req.params.status);
    res.json(escrows);
  } catch (err) {
    next(err);
  }
});

export default router;