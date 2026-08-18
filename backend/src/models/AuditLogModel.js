import { query } from '../db.js';

export class AuditLogModel {
  static async create(logData) {
    const {
      action, entityType, entityId, userId, userEmail,
      ipAddress, userAgent, notes
    } = logData;

    const result = await query(
      `INSERT INTO audit_log (
        action, entity_type, entity_id, user_id, user_email,
        ip_address, user_agent, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        action, entityType, entityId, userId, userEmail,
        ipAddress, userAgent, notes
      ]
    );
    return result.rows[0];
  }

  static async listAll() {
    const result = await query(
      'SELECT * FROM audit_log ORDER BY created_at DESC'
    );
    return result.rows;
  }

  static async listByUser(userId) {
    const result = await query(
      'SELECT * FROM audit_log WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    return result.rows;
  }

  static async listByEntity(entityType, entityId) {
    const result = await query(
      'SELECT * FROM audit_log WHERE entity_type = $1 AND entity_id = $2 ORDER BY created_at DESC',
      [entityType, entityId]
    );
    return result.rows;
  }

  static async listByAction(action) {
    const result = await query(
      'SELECT * FROM audit_log WHERE action = $1 ORDER BY created_at DESC',
      [action]
    );
    return result.rows;
  }

  static async listRecent(limit = 50) {
    const result = await query(
      'SELECT * FROM audit_log ORDER BY created_at DESC LIMIT $1',
      [limit]
    );
    return result.rows;
  }
}