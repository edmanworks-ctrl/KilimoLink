import { query } from '../db.js';

export class OrderModel {
  static async findById(id) {
    const result = await query(
      'SELECT * FROM orders WHERE id = $1 AND deleted_at IS NULL',
      [id]
    );
    return result.rows[0] || null;
  }

  static async findByBuyer(buyerId) {
    const result = await query(
      'SELECT * FROM orders WHERE buyer_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC',
      [buyerId]
    );
    return result.rows;
  }

  static async findByProduct(productId) {
    const result = await query(
      'SELECT * FROM orders WHERE product_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC',
      [productId]
    );
    return result.rows;
  }

  static async create(orderData) {
    const { buyerId, productId, quantityMt, totalKes } = orderData;

    const result = await query(
      `INSERT INTO orders (
        buyer_id, product_id, quantity_mt, total_kes, status
      ) VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [buyerId, productId, quantityMt, totalKes, 'processing']
    );
    return result.rows[0];
  }

  static async update(id, updateData) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    Object.entries(updateData).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    });

    if (fields.length === 0) return null;

    values.push(id);
    const result = await query(
      `UPDATE orders SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  static async updateStatus(id, status) {
    const result = await query(
      'UPDATE orders SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );
    return result.rows[0] || null;
  }

  static async updateTracking(id, tracking) {
    const result = await query(
      'UPDATE orders SET tracking = $1 WHERE id = $2 RETURNING *',
      [tracking, id]
    );
    return result.rows[0] || null;
  }

  static async confirmDelivery(id) {
    const result = await query(
      `UPDATE orders SET
        status = 'delivered',
        accepted = TRUE,
        delivery_accepted_at = NOW()
       WHERE id = $1 RETURNING *`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async raiseDispute(id) {
    const result = await query(
      `UPDATE orders SET
        status = 'disputed',
        dispute_active = TRUE
       WHERE id = $1 RETURNING *`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async delete(id) {
    const result = await query(
      'UPDATE orders SET deleted_at = NOW() WHERE id = $1 RETURNING id',
      [id]
    );
    return result.rowCount > 0;
  }

  static async listAll() {
    const result = await query(
      'SELECT * FROM orders WHERE deleted_at IS NULL ORDER BY created_at DESC'
    );
    return result.rows;
  }

  static async listByStatus(status) {
    const result = await query(
      'SELECT * FROM orders WHERE status = $1 AND deleted_at IS NULL ORDER BY created_at DESC',
      [status]
    );
    return result.rows;
  }
}