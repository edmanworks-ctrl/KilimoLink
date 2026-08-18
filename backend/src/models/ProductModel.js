import { query } from '../db.js';

export class ProductModel {
  static async findById(id) {
    const result = await query(
      'SELECT * FROM products WHERE id = $1 AND deleted_at IS NULL',
      [id]
    );
    return result.rows[0] || null;
  }

  static async findBySupplier(supplierId) {
    const result = await query(
      'SELECT * FROM products WHERE supplier_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC',
      [supplierId]
    );
    return result.rows;
  }

  static async listApproved() {
    const result = await query(
      'SELECT * FROM products WHERE status = $1 AND deleted_at IS NULL AND quantity_mt > 0 ORDER BY created_at DESC',
      ['approved']
    );
    return result.rows;
  }

  static async listPending() {
    const result = await query(
      'SELECT * FROM products WHERE status = $1 AND deleted_at IS NULL ORDER BY created_at DESC',
      ['pending']
    );
    return result.rows;
  }

  static async create(productData) {
    const {
      supplierId, productName, grade, moisture, foreignMatter, brokenRatio,
      packing, quantityMt, priceTzs, region, description, harvestDate,
      storage, certification, images = []
    } = productData;

    const result = await query(
      `INSERT INTO products (
        supplier_id, product_name, grade, moisture, foreign_matter, broken_ratio,
        packing, quantity_mt, price_tzs, region, description, harvest_date,
        storage, certification, images, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      RETURNING *`,
      [
        supplierId, productName, grade, moisture, foreignMatter, brokenRatio,
        packing, quantityMt, priceTzs, region, description, harvestDate,
        storage, certification, images, 'pending'
      ]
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
      `UPDATE products SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  static async approve(id, adminId) {
    const result = await query(
      `UPDATE products SET status = 'approved', qc_seal = TRUE, qc_date = NOW()
       WHERE id = $1 AND status = 'pending' RETURNING *`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async reject(id, adminId) {
    const result = await query(
      `UPDATE products SET status = 'rejected'
       WHERE id = $1 AND status = 'pending' RETURNING *`,
      [id]
    );
    return result.rows[0] || null;
  }

  static async delete(id) {
    const result = await query(
      'UPDATE products SET deleted_at = NOW() WHERE id = $1 RETURNING id',
      [id]
    );
    return result.rowCount > 0;
  }

  static async updateQuantity(id, quantityMt) {
    const result = await query(
      'UPDATE products SET quantity_mt = $1 WHERE id = $2 RETURNING *',
      [quantityMt, id]
    );
    return result.rows[0] || null;
  }
}