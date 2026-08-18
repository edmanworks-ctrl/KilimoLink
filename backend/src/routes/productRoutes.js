import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { ProductService } from '../services/ProductService.js';
import { validate } from '../middleware/validator.js';

const router = Router();

// Apply authentication to all product routes
router.use(authenticate);

// Create a new product (supplier only)
router.post('/', requireRole('supplier'), validate('createProduct'), async (req, res, next) => {
  try {
    const productData = {
      supplierId: req.user.id,
      productName: req.body.productName,
      grade: req.body.grade,
      moisture: req.body.moisture,
      foreignMatter: req.body.foreignMatter,
      brokenRatio: req.body.brokenRatio,
      packing: req.body.packing,
      quantityMt: req.body.quantityMt,
      priceTzs: req.body.priceTzs,
      region: req.body.region,
      description: req.body.description,
      harvestDate: req.body.harvestDate,
      storage: req.body.storage,
      certification: req.body.certification,
      images: req.body.images || []
    };

    const product = await ProductService.createProduct(productData, req.user);
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
});

// List all approved products (marketplace)
router.get('/marketplace', async (req, res, next) => {
  try {
    const products = await ProductService.listApprovedProducts();
    res.json(products);
  } catch (err) {
    next(err);
  }
});

// List products by supplier (supplier's own products)
router.get('/supplier', async (req, res, next) => {
  try {
    const products = await ProductService.listSupplierProducts(req.user.id);
    res.json(products);
  } catch (err) {
    next(err);
  }
});

// List pending products (admin only) — must be BEFORE /:id so 'pending' isn't treated as an id
router.get('/pending', requireRole('admin'), async (req, res, next) => {
  try {
    const products = await ProductService.listPendingProducts();
    res.json(products);
  } catch (err) {
    next(err);
  }
});

// Get product details
router.get('/:id', async (req, res, next) => {
  try {
    const product = await ProductService.getProductDetails(req.params.id);
    res.json(product);
  } catch (err) {
    next(err);
  }
});

// Update product quantity
router.patch('/:id/quantity', async (req, res, next) => {
  try {
    const { quantityMt } = req.body;
    const product = await ProductService.updateProductQuantity(req.params.id, quantityMt, req.user);
    res.json(product);
  } catch (err) {
    next(err);
  }
});

// Admin-only routes
router.use(requireRole('admin'));

// Approve a product (admin only)
router.post('/:id/approve', async (req, res, next) => {
  try {
    const product = await ProductService.approveProduct(req.params.id, req.user);
    res.json(product);
  } catch (err) {
    next(err);
  }
});

// Reject a product (admin only)
router.post('/:id/reject', async (req, res, next) => {
  try {
    const product = await ProductService.rejectProduct(req.params.id, req.user);
    res.json(product);
  } catch (err) {
    next(err);
  }
});

export default router;