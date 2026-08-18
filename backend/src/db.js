import { Pool } from 'pg';
import dotenv from 'dotenv';
import { query as mockQuery, isDbConnected as mockIsDbConnected } from './db-mock.js';

dotenv.config();

// ─── Mode detection ───────────────────────────────────────────
// When DATABASE_URL is 'mock' or unset, use the in-memory mock DB.
const dbUrl = process.env.DATABASE_URL;
const useMock = !dbUrl || dbUrl === 'mock';
if (useMock) {
  process.env.MOCK_DB = 'true';
}

let pool = null;
let isDatabaseConnected = false;

if (useMock) {
  console.log('🧪 Mock database mode active (DATABASE_URL is "mock" or unset).');
} else {
  try {
    pool = new Pool({
      connectionString: dbUrl,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    pool.on('error', (err) => {
      console.error('❌ PostgreSQL connection error:', err.message);
      isDatabaseConnected = false;
    });

    // Test the connection (non-blocking; fall back to mock on failure)
    pool.query('SELECT 1')
      .then(() => { isDatabaseConnected = true; })
      .catch(() => {
        isDatabaseConnected = false;
        process.env.MOCK_DB = 'true';
        console.warn('⚠️  Using mock database (PostgreSQL not available)');
      });
  } catch (err) {
    isDatabaseConnected = false;
    process.env.MOCK_DB = 'true';
    console.warn('⚠️  Using mock database (failed to initialize PostgreSQL pool):', err.message);
  }
}

// Graceful database functions
export const query = async (text, params) => {
  if (useMock || !isDatabaseConnected || !pool) {
    return mockQuery(text, params);
  }
  return pool.query(text, params);
};

export const getClient = async () => {
  if (!isDatabaseConnected || !pool) {
    throw new Error('Database is not connected. Please set up PostgreSQL and update your .env file.');
  }
  return pool.connect();
};

export const isRealDbConnected = () => isDatabaseConnected;
export const isDbConnected = () => isDatabaseConnected || mockIsDbConnected();

export default pool;
