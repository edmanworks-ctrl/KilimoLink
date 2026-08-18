import { describe, it, expect } from 'vitest';

const BASE = 'http://localhost:5001';

describe('Health & Auth', () => {
  it('GET /health returns healthy', async () => {
    const res = await fetch(`${BASE}/health`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('healthy');
  });

  it('register creates a user and returns token', async () => {
    const email = `test${Date.now()}@example.com`;
    const res = await fetch(`${BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name: 'Test', password: 'test12345', role: 'buyer' }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.accessToken).toBeDefined();
    expect(body.user.email).toBe(email);
  });

  it('login with wrong password returns 401', async () => {
    const res = await fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@kilimo.com', password: 'wrong' }),
    });
    expect(res.status).toBe(401);
  });
});

describe('Products & Marketplace', () => {
  it('marketplace returns empty when no products', async () => {
    // Register
    const r = await fetch(`${BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `mkt${Date.now()}@example.com`, name: 'Market Buyer', password: 'test12345', role: 'buyer' }),
    });
    const { accessToken } = await r.json();
    const res = await fetch(`${BASE}/api/products/marketplace`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(res.status).toBe(200);
    const list = await res.json();
    expect(Array.isArray(list)).toBe(true);
  });

  it('create product as supplier returns 201', async () => {
    const r = await fetch(`${BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `sup${Date.now()}@example.com`, name: 'Test Supplier', password: 'test12345', role: 'supplier' }),
    });
    const { accessToken } = await r.json();
    const res = await fetch(`${BASE}/api/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({
        productName: 'Test Maize', grade: 'Grade 1', moisture: 13, foreignMatter: 0.5,
        brokenRatio: 1, packing: '50kg', quantityMt: 100, priceTzs: 500000,
        region: 'Arusha', description: 'Test', harvestDate: '2026-08-01', storage: 'Silo',
      }),
    });
    expect(res.status).toBe(201);
    const product = await res.json();
    expect(product.product_name).toBe('Test Maize');
    expect(product.status).toBe('pending');
  });
});
