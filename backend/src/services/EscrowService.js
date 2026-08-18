import { EscrowModel } from '../models/EscrowModel.js';
import { OrderModel } from '../models/OrderModel.js';
import { AuditLogModel } from '../models/AuditLogModel.js';

export class EscrowService {
  static async getEscrowDetails(escrowId, user) {
    const escrow = await EscrowModel.findById(escrowId);
    if (!escrow) {
      throw new Error('Escrow record not found');
    }

    // Admin can see any escrow; non-admin can see escrow for their own orders
    if (user.role !== 'admin') {
      const order = await OrderModel.findById(escrow.order_id);
      if (!order || order.buyer_id !== user.id) {
        throw new Error('Unauthorized to access this escrow record');
      }
    }

    return escrow;
  }

  static async getEscrowByOrder(orderId, user) {
    const escrow = await EscrowModel.findByOrder(orderId);
    if (!escrow) {
      throw new Error('Escrow record not found for this order');
    }

    // Verify ownership: admin or buyer of the related order
    if (user.role !== 'admin') {
      const order = await OrderModel.findById(orderId);
      if (!order || order.buyer_id !== user.id) {
        throw new Error('Unauthorized to access this escrow record');
      }
    }

    return escrow;
  }

  static async releaseEscrow(escrowId, user) {
    const escrow = await EscrowModel.findById(escrowId);
    if (!escrow) {
      throw new Error('Escrow record not found');
    }

    if (escrow.status !== 'held') {
      throw new Error('Escrow is not in held state');
    }

    const releasedEscrow = await EscrowModel.release(escrowId);

    // Log audit entry
    await AuditLogModel.create({
      action: 'ESCROW_RELEASED',
      entityType: 'escrow',
      entityId: escrow.id,
      userId: user.id,
      userEmail: user.email,
      ipAddress: null,
      userAgent: null,
      notes: `Escrow ${escrow.id} manually released by ${user.role} ${user.id}`
    });

    return releasedEscrow;
  }

  static async disputeEscrow(escrowId, user) {
    const escrow = await EscrowModel.findById(escrowId);
    if (!escrow) {
      throw new Error('Escrow record not found');
    }

    if (escrow.status !== 'held') {
      throw new Error('Escrow is not in held state');
    }

    const disputedEscrow = await EscrowModel.dispute(escrowId);

    // Log audit entry
    await AuditLogModel.create({
      action: 'ESCROW_DISPUTED',
      entityType: 'escrow',
      entityId: escrow.id,
      userId: user.id,
      userEmail: user.email,
      ipAddress: null,
      userAgent: null,
      notes: `Escrow ${escrow.id} marked as disputed by ${user.role} ${user.id}`
    });

    return disputedEscrow;
  }

  static async refundEscrow(escrowId, user) {
    const escrow = await EscrowModel.findById(escrowId);
    if (!escrow) {
      throw new Error('Escrow record not found');
    }

    if (escrow.status !== 'disputed') {
      throw new Error('Escrow is not in disputed state');
    }

    const refundedEscrow = await EscrowModel.refund(escrowId);

    // Log audit entry
    await AuditLogModel.create({
      action: 'ESCROW_REFUNDED',
      entityType: 'escrow',
      entityId: escrow.id,
      userId: user.id,
      userEmail: user.email,
      ipAddress: null,
      userAgent: null,
      notes: `Escrow ${escrow.id} refunded to buyer by ${user.role} ${user.id}`
    });

    return refundedEscrow;
  }

  static async getEscrowSummary() {
    const totalHeld = await EscrowModel.getTotalHeld();
    const activeEscrows = await EscrowModel.listActive();

    return {
      totalHeld,
      activeEscrowsCount: activeEscrows.length,
      activeEscrows
    };
  }

  static async listEscrowsByStatus(status) {
    return EscrowModel.listByStatus(status);
  }
}