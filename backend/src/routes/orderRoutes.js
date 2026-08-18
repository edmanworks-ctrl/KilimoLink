import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { OrderService } from '../services/OrderService.js';
import { validate } from '../middleware/validator.js';

const router = Router();

// Apply authentication to all order routes
router.use(authenticate);

// Create a new order
router.post('/', validate('createOrder'), async (req, res, next) => {
  try {
    const orderData = {
      productId: req.body.productId,
      quantityMt: req.body.quantityMt
    };

    const result = await OrderService.createOrder(orderData, req.user);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

// List user's orders
router.get('/', async (req, res, next) => {
  try {
    const orders = await OrderService.listUserOrders(req.user);
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// List all orders (admin only) — must be BEFORE /:id so 'all' isn't treated as an id
router.get('/all', requireRole('admin'), async (req, res, next) => {
  try {
    const orders = await OrderService.listUserOrders(req.user); // Admin can see all
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// List orders by status (admin only) — must be BEFORE /:id so 'status' isn't treated as an id
router.get('/status/:status', requireRole('admin'), async (req, res, next) => {
  try {
    const orders = await OrderService.listOrdersByStatus(req.params.status);
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// Get order details
router.get('/:id', async (req, res, next) => {
  try {
    const order = await OrderService.getOrderDetails(req.params.id, req.user);
    res.json(order);
  } catch (err) {
    next(err);
  }
});

// Update order status (supplier/admin only)
router.patch('/:id/status', requireRole(['supplier', 'admin']), async (req, res, next) => {
  try {
    const { status } = req.body;
    const order = await OrderService.updateOrderStatus(req.params.id, status, req.user);
    res.json(order);
  } catch (err) {
    next(err);
  }
});

// Update tracking information (supplier/admin only)
router.patch('/:id/tracking', requireRole(['supplier', 'admin']), async (req, res, next) => {
  try {
    const { tracking } = req.body;
    const order = await OrderService.updateTracking(req.params.id, tracking, req.user);
    res.json(order);
  } catch (err) {
    next(err);
  }
});

// Confirm delivery (buyer only)
router.post('/:id/confirm', requireRole('buyer'), async (req, res, next) => {
  try {
    const order = await OrderService.confirmDelivery(req.params.id, req.user);
    res.json(order);
  } catch (err) {
    next(err);
  }
});

// Raise dispute (buyer only)
router.post('/:id/dispute', requireRole('buyer'), async (req, res, next) => {
  try {
    const order = await OrderService.raiseDispute(req.params.id, req.user);
    res.json(order);
  } catch (err) {
    next(err);
  }
});

// Admin-only routes
router.use(requireRole('admin'));

// Order status by filter (admin only)

// List orders by status (admin only)
router.get('/status/:status', async (req, res, next) => {
  try {
    const orders = await OrderService.listOrdersByStatus(req.params.status);
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

export default router;