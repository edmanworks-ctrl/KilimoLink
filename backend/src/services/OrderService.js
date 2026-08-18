import { OrderModel } from '../models/OrderModel.js';
import { ProductModel } from '../models/ProductModel.js';
import { EscrowModel } from '../models/EscrowModel.js';
import { AuditLogModel } from '../models/AuditLogModel.js';

export class OrderService {
  static async createOrder(orderData, user) {
    const { productId, quantityMt } = orderData;

    // Validate order data
    if (!productId || !quantityMt || quantityMt <= 0) {
      throw new Error('Invalid order data');
    }

    // Get product details
    const product = await ProductModel.findById(productId);
    if (!product) {
      throw new Error('Product not found');
    }

    if (product.status !== 'approved') {
      throw new Error('Product is not available for purchase');
    }

    if (product.quantity_mt < quantityMt) {
      throw new Error('Insufficient quantity available');
    }

    // Calculate total in KES (convert from TZS)
    const EXCHANGE_RATE = 0.0493; // TZS to KES
    const totalKes = quantityMt * product.price_tzs * EXCHANGE_RATE;

    // Create the order
    const order = await OrderModel.create({
      buyerId: user.id,
      productId: product.id,
      quantityMt: quantityMt,
      totalKes: totalKes
    });

    // Update product quantity
    const newQuantity = product.quantity_mt - quantityMt;
    await ProductModel.updateQuantity(product.id, newQuantity);

    // Create escrow record
    const escrow = await EscrowModel.create({
      orderId: order.id,
      balanceKes: totalKes
    });

    // Update order with escrow ID
    await OrderModel.update(order.id, { escrow_id: escrow.id });

    // Log audit entries
    await AuditLogModel.create({
      action: 'ORDER_CREATED',
      entityType: 'order',
      entityId: order.id,
      userId: user.id,
      userEmail: user.email,
      ipAddress: null,
      userAgent: null,
      notes: `Order ${order.id} created for ${quantityMt} MT of ${product.product_name}`
    });

    await AuditLogModel.create({
      action: 'ESCROW_CREATED',
      entityType: 'escrow',
      entityId: escrow.id,
      userId: user.id,
      userEmail: user.email,
      ipAddress: null,
      userAgent: null,
      notes: `Escrow ${escrow.id} created for order ${order.id} with ${totalKes} KES`
    });

    return {
      order: await OrderModel.findById(order.id),
      escrow
    };
  }

  static async updateOrderStatus(orderId, status, user) {
    const order = await OrderModel.findById(orderId);
    if (!order) {
      throw new Error('Order not found');
    }

    // Verify supplier/admin ownership
    if (user.role !== 'admin') {
      // Supplier must own the product in this order
      const product = await ProductModel.findById(order.product_id);
      if (!product || product.supplier_id !== user.id) {
        throw new Error('Unauthorized to update this order');
      }
    }

    // Validate status transition
    const validTransitions = {
      'processing': ['in_transit'],
      'in_transit': ['delivered'],
      'delivered': [],
      'disputed': [],
      'cancelled': []
    };

    if (!validTransitions[order.status].includes(status)) {
      throw new Error(`Invalid status transition from ${order.status} to ${status}`);
    }

    const updatedOrder = await OrderModel.updateStatus(orderId, status);

    // Log audit entry
    await AuditLogModel.create({
      action: 'ORDER_STATUS_UPDATED',
      entityType: 'order',
      entityId: order.id,
      userId: user.id,
      userEmail: user.email,
      ipAddress: null,
      userAgent: null,
      notes: `Order ${order.id} status updated from ${order.status} to ${status}`
    });

    return updatedOrder;
  }

  static async updateTracking(orderId, trackingData, user) {
    const order = await OrderModel.findById(orderId);
    if (!order) {
      throw new Error('Order not found');
    }

    // Verify supplier/admin ownership
    if (user.role !== 'admin') {
      const product = await ProductModel.findById(order.product_id);
      if (!product || product.supplier_id !== user.id) {
        throw new Error('Unauthorized to update tracking');
      }
    }

    const updatedOrder = await OrderModel.updateTracking(orderId, trackingData);

    // Log audit entry
    await AuditLogModel.create({
      action: 'ORDER_TRACKING_UPDATED',
      entityType: 'order',
      entityId: order.id,
      userId: user.id,
      userEmail: user.email,
      ipAddress: null,
      userAgent: null,
      notes: `Order ${order.id} tracking updated`
    });

    return updatedOrder;
  }

  static async confirmDelivery(orderId, user) {
    const order = await OrderModel.findById(orderId);
    if (!order) {
      throw new Error('Order not found');
    }

    // Only the buyer who placed the order can confirm
    if (order.buyer_id !== user.id) {
      throw new Error('Only the buyer can confirm delivery');
    }

    if (order.status !== 'delivered') {
      throw new Error('Order is not in delivered state');
    }

    if (order.accepted) {
      throw new Error('Order already confirmed');
    }

    const confirmedOrder = await OrderModel.confirmDelivery(orderId);

    // Release escrow funds
    const escrow = await EscrowModel.findByOrder(orderId);
    if (escrow && escrow.status === 'held') {
      await EscrowModel.release(escrow.id);

      // Log escrow release
      await AuditLogModel.create({
        action: 'ESCROW_RELEASED',
        entityType: 'escrow',
        entityId: escrow.id,
        userId: user.id,
        userEmail: user.email,
        ipAddress: null,
        userAgent: null,
        notes: `Escrow ${escrow.id} released for order ${order.id}`
      });
    }

    // Log order confirmation
    await AuditLogModel.create({
      action: 'ORDER_CONFIRMED',
      entityType: 'order',
      entityId: order.id,
      userId: user.id,
      userEmail: user.email,
      ipAddress: null,
      userAgent: null,
      notes: `Order ${order.id} delivery confirmed by buyer`
    });

    return confirmedOrder;
  }

  static async raiseDispute(orderId, user) {
    const order = await OrderModel.findById(orderId);
    if (!order) {
      throw new Error('Order not found');
    }

    // Only the buyer who placed the order can raise a dispute
    if (order.buyer_id !== user.id) {
      throw new Error('Only the buyer can raise a dispute');
    }

    if (order.dispute_active) {
      throw new Error('Dispute already raised for this order');
    }

    if (order.status === 'disputed') {
      throw new Error('Order is already in disputed state');
    }

    const disputedOrder = await OrderModel.raiseDispute(orderId);

    // Mark escrow as disputed
    const escrow = await EscrowModel.findByOrder(orderId);
    if (escrow && escrow.status === 'held') {
      await EscrowModel.dispute(escrow.id);
    }

    // Log audit entries
    await AuditLogModel.create({
      action: 'DISPUTE_RAISED',
      entityType: 'order',
      entityId: order.id,
      userId: user.id,
      userEmail: user.email,
      ipAddress: null,
      userAgent: null,
      notes: `Dispute raised for order ${order.id}`
    });

    return disputedOrder;
  }

  static async getOrderDetails(orderId, user) {
    const order = await OrderModel.findById(orderId);
    if (!order) {
      throw new Error('Order not found');
    }

    // Check authorization
    if (order.buyer_id !== user.id && user.role !== 'admin') {
      throw new Error('Unauthorized to access this order');
    }

    return order;
  }

  static async listUserOrders(user) {
    if (user.role === 'admin') {
      return OrderModel.listAll();
    }
    return OrderModel.findByBuyer(user.id);
  }

  static async listOrdersByStatus(status) {
    return OrderModel.listByStatus(status);
  }
}