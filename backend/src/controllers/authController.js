import { query } from '../db.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { v4 as uuidv4 } from 'uuid';

// POST /api/auth/register
export const register = async (req, res, next) => {
  try {
    const { email, name, password, role, region, phone } = req.body;

    if (!email || !name || !password || !role) {
      return res.status(400).json({ error: 'Email, name, password, and role are required' });
    }

    const validRoles = ['supplier', 'buyer'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: 'Role must be supplier or buyer' });
    }

    // Check existing
    const existing = await query('SELECT id FROM users WHERE email = $1 AND deleted_at IS NULL', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const passwordHash = await hashPassword(password);

    const result = await query(
      `INSERT INTO users (email, name, role, password_hash, region, phone)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, email, name, role, region, created_at`,
      [email, name, role, passwordHash, region || null, phone || null]
    );

    const user = result.rows[0];
    const accessToken = generateAccessToken({ id: user.id, email: user.email, role: user.role });
    const refreshToken = await createRefreshToken(user.id, req);

    res.status(201).json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const result = await query(
      'SELECT id, email, name, role, password_hash FROM users WHERE email = $1 AND deleted_at IS NULL',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];
    const valid = await comparePassword(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const accessToken = generateAccessToken({ id: user.id, email: user.email, role: user.role });
    const refreshToken = await createRefreshToken(user.id, req);

    res.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/refresh
export const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    // Check token in DB
    const tokenResult = await query(
      `SELECT id, user_id, family, revoked_at, replaced_by, expires_at
       FROM refresh_tokens WHERE id = $1`,
      [decoded.jti]
    );

    if (tokenResult.rows.length === 0) {
      return res.status(401).json({ error: 'Token not found' });
    }

    const tokenRow = tokenResult.rows[0];

    // Reuse detection: if token is revoked but has no replaced_by, it was stolen
    if (tokenRow.revoked_at && !tokenRow.replaced_by) {
      // Revoke entire family
      await query('UPDATE refresh_tokens SET revoked_at = NOW() WHERE family = $1', [tokenRow.family]);
      return res.status(401).json({ error: 'Token reuse detected. Please login again.' });
    }

    if (tokenRow.revoked_at || new Date(tokenRow.expires_at) < new Date()) {
      return res.status(401).json({ error: 'Token revoked or expired' });
    }

    // Get user
    const userResult = await query(
      'SELECT id, email, name, role FROM users WHERE id = $1 AND deleted_at IS NULL',
      [tokenRow.user_id]
    );
    if (userResult.rows.length === 0) {
      return res.status(401).json({ error: 'User not found' });
    }

    const user = userResult.rows[0];

    // Revoke old token, create new one
    const newRefreshToken = await createRefreshToken(user.id, req, tokenRow.family);
    await query('UPDATE refresh_tokens SET revoked_at = NOW(), replaced_by = $1 WHERE id = $2', [
      newRefreshToken.jti,
      tokenRow.id,
    ]);

    const accessToken = generateAccessToken({ id: user.id, email: user.email, role: user.role });

    res.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      accessToken,
      refreshToken: newRefreshToken.token,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/logout
export const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      try {
        const decoded = verifyRefreshToken(refreshToken);
        await query('UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1', [decoded.jti]);
      } catch {
        // ignore invalid token on logout
      }
    }
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/logout-all
export const logoutAll = async (req, res, next) => {
  try {
    const userId = req.user.id;
    await query('UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL', [userId]);
    res.json({ message: 'All sessions terminated' });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
export const me = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, email, name, role, region, phone, created_at FROM users WHERE id = $1 AND deleted_at IS NULL',
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ user: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// Helper: create refresh token in DB
async function createRefreshToken(userId, req, family = null) {
  const jti = uuidv4();
  const fam = family || uuidv4();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  await query(
    `INSERT INTO refresh_tokens (id, user_id, family, expires_at, user_agent, ip_address)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [jti, userId, fam, expiresAt, req.headers['user-agent'] || null, req.ip || null]
  );

  const token = generateRefreshToken({ sub: userId, jti, family: fam });
  return { token, jti };
}
