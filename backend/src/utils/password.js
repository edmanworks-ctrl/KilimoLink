import bcrypt from 'bcrypt';

const isMockMode = () => process.env.MOCK_DB === 'true';

export const hashPassword = async (plain) => {
  // In mock mode (no real DB), store plain text for development convenience.
  // In production with a real PostgreSQL, always use bcrypt.
  if (isMockMode()) {
    return plain;
  }
  return bcrypt.hash(plain, 12);
};

export const comparePassword = async (plain, hash) => {
  if (isMockMode()) {
    return plain === hash;
  }
  return bcrypt.compare(plain, hash);
};
