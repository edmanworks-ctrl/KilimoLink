import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pino from 'pino';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import authRoutes from './src/routes/auth.js';
import productRoutes from './src/routes/productRoutes.js';
import orderRoutes from './src/routes/orderRoutes.js';
import escrowRoutes from './src/routes/escrowRoutes.js';
import auditRoutes from './src/routes/auditRoutes.js';
import { upload, uploadDir } from './src/middleware/upload.js';
import { authenticate } from './src/middleware/auth.js';
import { generalLimiter } from './src/middleware/rateLimit.js';
import { errorHandler } from './src/middleware/errorHandler.js';
import db from './src/db.js';

// Load environment variables from .env file
dotenv.config();

// ─── Startup validation ──────────────────────────────────────
const requiredEnv = ['JWT_SECRET'];
const missing = requiredEnv.filter((key) => !process.env[key]);

if (missing.length > 0) {
  console.error(`❌ Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.warn('⚠️  DATABASE_URL not set. Using mock database (in-memory storage).');
}

const app = express();
const port = process.env.PORT || 5001;
const isProd = process.env.NODE_ENV === 'production';

// Logger
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: !isProd ? { target: 'pino-pretty', options: { colorize: true } } : undefined,
});

// ─── Database connection ─────────────────────────────────────
// ─── Security middleware ─────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      connectSrc: ["'self'", process.env.FRONTEND_URL || 'http://localhost:5173'],
      imgSrc: ["'self'", 'data:', 'blob:'],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

app.use(cors({
  origin: isProd
    ? process.env.FRONTEND_URL || 'http://localhost:5173'
    : [/^http:\/\/localhost:\d+$/],
  credentials: true,
}));

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));

// Attach logger to requests
app.use((req, res, next) => {
  req.log = logger.child({ reqId: Math.random().toString(36).slice(2, 10) });
  next();
});

// ─── Rate limiting ───────────────────────────────────────────
app.use(generalLimiter);

// ─── Health probes ───────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ status: 'KilimoLink backend running', env: isProd ? 'production' : 'development' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'KilimoLink backend' });
});

// ─── API Routes ──────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/escrow', escrowRoutes);
app.use('/api/audit', auditRoutes);

// ─── Uploaded images (static) ───
app.use('/uploads', express.static(uploadDir, { maxAge: '7d' }));

// ─── Image upload (auth required, max 5 images) ───
app.post('/api/upload', authenticate, upload.array('images', 5), (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No image files uploaded' });
    }
    const origin = `${req.protocol}://${req.get('host')}`;
    const urls = req.files.map((f) => `${origin}/uploads/${f.filename}`);
    res.status(201).json({ urls, count: urls.length });
  } catch (err) {
    next(err);
  }
});

// ─── 404 ─────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// ─── Global error handler ────────────────────────────────────
app.use(errorHandler);

// ─── Start ───────────────────────────────────────────────────
try {
  app.listen(port, () => {
    logger.info(`🚀 Backend listening on port ${port} [${isProd ? 'production' : 'development'}]`);
  });
} catch (err) {
  logger.error(`❌ Failed to start server: ${err.message}`);
  process.exit(1);
}
