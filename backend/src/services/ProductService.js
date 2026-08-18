import { ProductModel } from '../models/ProductModel.js';
import { AuditLogModel } from '../models/AuditLogModel.js';

export class ProductService {
  static async createProduct(productData, user) {
    // Validate product data
    if (!productData.supplierId || !productData.productName || !productData.priceTzs) {
      throw new Error('Missing required product fields');
    }

    if (productData.quantityMt <= 0) {
      throw new Error('Quantity must be greater than 0');
    }

    if (productData.priceTzs <= 0) {
      throw new Error('Price must be greater than 0');
    }

    // Create the product
    const product = await ProductModel.create(productData);

    // Log audit entry
    await AuditLogModel.create({
      action: 'PRODUCT_CREATED',
      entityType: 'product',
      entityId: product.id,
      userId: user.id,
      userEmail: user.email,
      ipAddress: null,
      userAgent: null,
      notes: `Product ${product.product_name} created by supplier ${user.id}`
    });

    return product;
  }

  static async approveProduct(productId, adminUser) {
    const product = await ProductModel.findById(productId);
    if (!product) {
      throw new Error('Product not found');
    }

    if (product.status !== 'pending') {
      throw new Error('Product is not in pending state');
    }

    const approvedProduct = await ProductModel.approve(productId, adminUser.id);

    // Log audit entry
    await AuditLogModel.create({
      action: 'PRODUCT_APPROVED',
      entityType: 'product',
      entityId: product.id,
      userId: adminUser.id,
      userEmail: adminUser.email,
      ipAddress: null,
      userAgent: null,
      notes: `Product ${product.product_name} approved by admin ${adminUser.id}`
    });

    return approvedProduct;
  }

  static async rejectProduct(productId, adminUser) {
    const product = await ProductModel.findById(productId);
    if (!product) {
      throw new Error('Product not found');
    }

    if (product.status !== 'pending') {
      throw new Error('Product is not in pending state');
    }

    const rejectedProduct = await ProductModel.reject(productId, adminUser.id);

    // Log audit entry
    await AuditLogModel.create({
      action: 'PRODUCT_REJECTED',
      entityType: 'product',
      entityId: product.id,
      userId: adminUser.id,
      userEmail: adminUser.email,
      ipAddress: null,
      userAgent: null,
      notes: `Product ${product.product_name} rejected by admin ${adminUser.id}`
    });

    return rejectedProduct;
  }

  static async updateProductQuantity(productId, quantityMt, user) {
    if (quantityMt < 0) {
      throw new Error('Quantity cannot be negative');
    }

    const product = await ProductModel.findById(productId);
    if (!product) {
      throw new Error('Product not found');
    }

    // Verify user owns the product
    if (product.supplier_id !== user.id && user.role !== 'admin') {
      throw new Error('Unauthorized to update this product');
    }

    const updatedProduct = await ProductModel.updateQuantity(productId, quantityMt);

    // Log audit entry
    await AuditLogModel.create({
      action: 'PRODUCT_UPDATED',
      entityType: 'product',
      entityId: product.id,
      userId: user.id,
      userEmail: user.email,
      ipAddress: null,
      userAgent: null,
      notes: `Product ${product.product_name} quantity updated to ${quantityMt} MT`
    });

    return updatedProduct;
  }

  static async getProductDetails(productId) {
    const product = await ProductModel.findById(productId);
    if (!product) {
      throw new Error('Product not found');
    }
    return product;
  }

  static async listApprovedProducts() {
    return ProductModel.listApproved();
  }

  static async listPendingProducts() {
    return ProductModel.listPending();
  }

  static async listSupplierProducts(supplierId) {
    return ProductModel.findBySupplier(supplierId);
  }
}