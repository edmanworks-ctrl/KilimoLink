import { query } from '../db.js';

export class UserModel {
  static async findById(id) {
    const result = await query(
      'SELECT id, email, name, role, region, phone, created_at FROM users WHERE id = $1 AND deleted_at IS NULL',
      [id]
    );
    return result.rows[0] || null;
  }

  static async findByEmail(email) {
    const result = await query(
      'SELECT id, email, name, role, password_hash, region, phone, created_at FROM users WHERE email = $1 AND deleted_at IS NULL',
      [email]
    );
    return result.rows[0] || null;
  }

  static async create(userData) {
    const { email, name, role, passwordHash, region, phone } = userData;
    const result = await query(
      `INSERT INTO users (email, name, role, password_hash, region, phone)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, email, name, role, region, phone, created_at`,
      [email, name, role, passwordHash, region || null, phone || null]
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
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING id, email, name, role, region, phone, created_at`,
      values
    );
    return result.rows[0] || null;
  }

  static async delete(id) {
    const result = await query(
      'UPDATE users SET deleted_at = NOW() WHERE id = $1 RETURNING id',
      [id]
    );
    return result.rowCount > 0;
  }

  static async listAll() {
    const result = await query(
      'SELECT id, email, name, role, region, phone, created_at FROM users WHERE deleted_at IS NULL ORDER BY created_at DESC'
    );
    return result.rows;
  }

  static async listByRole(role) {
    const result = await query(
      'SELECT id, email, name, role, region, phone, created_at FROM users WHERE role = $1 AND deleted_at IS NULL ORDER BY created_at DESC',
      [role]
    );
    return result.rows;
  }
}