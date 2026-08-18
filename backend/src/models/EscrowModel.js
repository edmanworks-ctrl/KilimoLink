import { query } from '../db.js';

export class EscrowModel {
  static async findById(id) {
    const result = await query(
      'SELECT * FROM escrow_records WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  static async findByOrder(orderId) {
    const result = await query(
      'SELECT * FROM escrow_records WHERE order_id = $1',
      [orderId]
    );
    return result.rows[0] || null;
  }

  static async create(escrowData) {
    const { orderId, balanceKes, supplierPct = 90, platformPct = 10 } = escrowData;

    const result = await query(
      `INSERT INTO escrow_records (
        order_id, balance_kes, status, supplier_pct, platform_pct
      ) VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [orderId, balanceKes, 'held', supplierPct, platformPct]
    );
    return result.rows[0];
  }

  static async release(id) {
    const result = await query(
      `UPDATE escrow_records SET
        status = 'released',
        released_at = NOW()
       WHERE id = $1 RETURNING *`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async dispute(id) {
    const result = await query(
      `UPDATE escrow_records SET
        status = 'disputed'
       WHERE id = $1 RETURNING *`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async refund(id) {
    const result = await query(
      `UPDATE escrow_records SET
        status = 'refunded'
       WHERE id = $1 RETURNING *`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async listActive() {
    const result = await query(
      'SELECT * FROM escrow_records WHERE status = $1',
      ['held']
    );
    return result.rows;
  }

  static async listByStatus(status) {
    const result = await query(
      'SELECT * FROM escrow_records WHERE status = $1',
      [status]
    );
    return result.rows;
  }

  static async getTotalHeld() {
    const result = await query(
      'SELECT SUM(balance_kes) as total FROM escrow_records WHERE status = $1',
      ['held']
    );
    return parseFloat(result.rows[0]?.total || '0');
  }
}