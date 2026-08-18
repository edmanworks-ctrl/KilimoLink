// Mock database for development when PostgreSQL is not available
import fs from "fs";
import path from "path";

const DATA_FILE = path.join(process.cwd(), "data", "mock-data.json");

// Load persisted data or seed defaults
let mockData, nextId;
try {
  if (fs.existsSync(DATA_FILE)) {
    const saved = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    mockData = saved.mockData;
    nextId = saved.nextId;
  } else { throw new Error("No saved data"); }
} catch {
  mockData = {
    users: [{ id: 0, email: "admin@kilimo.com", name: "Admin", role: "admin", password_hash: "AdminPass123!", region: null, phone: null, created_at: new Date().toISOString() }],
    products: [], orders: [], escrows: [], refresh_tokens: []
  };
  nextId = { users: 1, products: 1, orders: 1, escrows: 1 };
}

function persist() {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify({ mockData, nextId }, null, 2));
  } catch (e) {}
}

const mockQuery = async (text, params) => {
  const lower = text.toLowerCase();
  // --- USERS ---
  if (lower.includes('insert into users')) {
    const u = { id: nextId.users++, email: params[0], name: params[1], role: params[2], password_hash: params[3], region: params[4] || null, phone: params[5] || null, created_at: new Date().toISOString(), deleted_at: null };
    mockData.users.push(u); persist();
    return { rows: [u], rowCount: 1 };
  }
  if (/select.*from users.*where email/i.test(text)) {
    const u = mockData.users.find(x => x.email === params[0] && !x.deleted_at);
    return { rows: u ? [u] : [], rowCount: u ? 1 : 0 };
  }
  if (/select.*from users.*where id/i.test(text)) {
    const id = Number(params[0]);
    const u = mockData.users.find(x => x.id === id && !x.deleted_at);
    return { rows: u ? [u] : [], rowCount: u ? 1 : 0 };
  }
  if (/select.*from users.*where deleted_at is null/i.test(text)) {
    const list = mockData.users.filter(x => !x.deleted_at);
    return { rows: list, rowCount: list.length };
  }
  if (lower.includes('update users set deleted_at') && lower.includes('where id')) {
    const u = mockData.users.find(x => x.id === Number(params[0]));
    if (u) { u.deleted_at = new Date().toISOString(); persist(); }
    return { rows: u ? [u] : [], rowCount: u ? 1 : 0 };
  }

  // --- REFRESH TOKENS ---
  if (lower.includes('insert into refresh_tokens')) {
    const t = { id: params[0], user_id: params[1], family: params[2], issued_at: new Date().toISOString(), expires_at: params[3], revoked_at: null, replaced_by: null, user_agent: params[4] || null, ip_address: params[5] || null };
    mockData.refresh_tokens.push(t); persist();
    return { rows: [t], rowCount: 1 };
  }
  if (/select.*from refresh_tokens where id/i.test(text)) {
    const t = mockData.refresh_tokens.find(x => x.id === params[0]);
    return { rows: t ? [t] : [], rowCount: t ? 1 : 0 };
  }
  if (lower.includes('update refresh_tokens set revoked_at') && lower.includes('where family')) {
    const family = params[0];
    mockData.refresh_tokens.forEach(t => { if (t.family === family && !t.revoked_at) { t.revoked_at = new Date().toISOString(); } });
    persist();
    return { rowCount: 1 };
  }
  if (lower.includes('update refresh_tokens set revoked_at') && lower.includes('where id')) {
    const id = params[params.length - 1];
    const t = mockData.refresh_tokens.find(x => x.id === id);
    if (t) { t.revoked_at = new Date().toISOString(); if (params.length > 1) t.replaced_by = params[0]; persist(); }
    return { rowCount: t ? 1 : 0 };
  }
  if (lower.includes('update refresh_tokens set revoked_at') && lower.includes('where user_id')) {
    const uid = params[0];
    mockData.refresh_tokens.forEach(t => { if (t.user_id === uid && !t.revoked_at) t.revoked_at = new Date().toISOString(); });
    persist();
    return { rowCount: 1 };
  }
  // --- PRODUCTS ---
  if (lower.includes('insert into products')) {
    const p = { id: nextId.products++, supplier_id: params[0], product_name: params[1], grade: params[2] || null, moisture: params[3] || null, foreign_matter: params[4] || null, broken_ratio: params[5] || null, packing: params[6] || null, quantity_mt: params[7] || null, price_tzs: params[8] || null, region: params[9] || null, description: params[10] || null, harvest_date: params[11] || null, storage: params[12] || null, certification: params[13] || null, images: params[14] || [], status: 'pending', qc_seal: false, qc_date: null, deleted_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    mockData.products.push(p); persist();
    return { rows: [p], rowCount: 1 };
  }
  if (/select.*from products.*where id/i.test(text)) {
    const id = Number(params[0]);
    const p = mockData.products.find(x => x.id === id && !x.deleted_at);
    return { rows: p ? [p] : [], rowCount: p ? 1 : 0 };
  }
  if (/select.*from products.*where supplier_id/i.test(text)) {
    const sid = Number(params[0]);
    const list = mockData.products.filter(x => x.supplier_id === sid && !x.deleted_at);
    return { rows: list, rowCount: list.length };
  }
  if (/select.*from products.*where status/i.test(text)) {
    const st = params[0];
    const list = mockData.products.filter(x => x.status === st && !x.deleted_at);
    return { rows: list, rowCount: list.length };
  }
  if (/select.*from products.*where deleted_at is null/i.test(text)) {
    const list = mockData.products.filter(x => !x.deleted_at);
    return { rows: list, rowCount: list.length };
  }
  if (lower.includes('update products set quantity_mt') && lower.includes('where id')) {
    const p = mockData.products.find(x => x.id === Number(params[0]));
    if (p) { p.quantity_mt = params[0]; p.updated_at = new Date().toISOString(); persist(); }
    return { rows: p ? [p] : [], rowCount: p ? 1 : 0 };
  }
  if (lower.includes('update products set status') && lower.includes("qc_seal = true")) {
    const p = mockData.products.find(x => x.id === Number(params[0]));
    if (p && p.status === 'pending') { p.status = 'approved'; p.qc_seal = true; p.qc_date = new Date().toISOString().slice(0, 10); p.updated_at = new Date().toISOString(); persist(); }
    return { rows: p ? [p] : [], rowCount: p ? 1 : 0 };
  }
  if (lower.includes('update products set status') && lower.includes("'rejected'")) {
    const p = mockData.products.find(x => x.id === Number(params[0]));
    if (p && p.status === 'pending') { p.status = 'rejected'; p.updated_at = new Date().toISOString(); persist(); }
    return { rows: p ? [p] : [], rowCount: p ? 1 : 0 };
  }
  if (lower.includes('update products set deleted_at') && lower.includes('where id')) {
    const p = mockData.products.find(x => x.id === Number(params[0]));
    if (p) { p.deleted_at = new Date().toISOString(); persist(); }
    return { rows: p ? [p] : [], rowCount: p ? 1 : 0 };
  }
  // --- ORDERS ---
  if (lower.includes('insert into orders')) {
    const o = { id: nextId.orders++, buyer_id: params[0], product_id: params[1], quantity_mt: params[2], total_kes: params[3], status: 'processing', escrow_id: null, tracking: '[]', dispute_active: false, accepted: false, delivery_accepted_at: null, deleted_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    mockData.orders.push(o); persist();
    return { rows: [o], rowCount: 1 };
  }
  if (/select.*from orders.*where id/i.test(text)) {
    const id = Number(params[0]);
    const o = mockData.orders.find(x => x.id === id && !x.deleted_at);
    return { rows: o ? [o] : [], rowCount: o ? 1 : 0 };
  }
  if (/select.*from orders.*where buyer_id/i.test(text)) {
    const bid = Number(params[0]);
    const list = mockData.orders.filter(x => x.buyer_id === bid && !x.deleted_at);
    return { rows: list, rowCount: list.length };
  }
  if (/select.*from orders.*where status/i.test(text)) {
    const st = params[0];
    const list = mockData.orders.filter(x => x.status === st && !x.deleted_at);
    return { rows: list, rowCount: list.length };
  }
  if (lower.includes('update orders set status') && lower.includes('where id')) {
    const id = Number(params[params.length - 1]);
    const o = mockData.orders.find(x => x.id === id);
    if (o) { o.status = params[0]; o.updated_at = new Date().toISOString(); persist(); }
    return { rows: o ? [o] : [], rowCount: o ? 1 : 0 };
  }
  if (lower.includes('update orders set tracking') && lower.includes('where id')) {
    const id = Number(params[params.length - 1]);
    const o = mockData.orders.find(x => x.id === id);
    if (o) { o.tracking = params[0]; o.updated_at = new Date().toISOString(); persist(); }
    return { rows: o ? [o] : [], rowCount: o ? 1 : 0 };
  }
  if (lower.includes('update orders set status') && lower.includes("accepted = true")) {
    const o = mockData.orders.find(x => x.id === Number(params[0]));
    if (o) { o.status = 'delivered'; o.accepted = true; o.delivery_accepted_at = new Date().toISOString(); o.updated_at = new Date().toISOString(); persist(); }
    return { rows: o ? [o] : [], rowCount: o ? 1 : 0 };
  }
  if (lower.includes('update orders set status') && lower.includes("dispute_active = true")) {
    const o = mockData.orders.find(x => x.id === Number(params[0]));
    if (o) { o.status = 'disputed'; o.dispute_active = true; o.updated_at = new Date().toISOString(); persist(); }
    return { rows: o ? [o] : [], rowCount: o ? 1 : 0 };
  }
  if (lower.includes('update orders set') && lower.includes('where id')) {
    const id = Number(params[params.length - 1]);
    const o = mockData.orders.find(x => x.id === id);
    if (o) { for (let i = 0; i < Math.min(params.length - 1, Object.keys(o).length); i++) o[Object.keys(o)[i]] = params[i]; o.updated_at = new Date().toISOString(); persist(); }
    return { rows: o ? [o] : [], rowCount: o ? 1 : 0 };
  }
  // --- ESCROW ---
  if (lower.includes('insert into escrow_records')) {
    const e = { id: nextId.escrows++, order_id: params[0], balance_kes: params[1], status: 'held', supplier_pct: params[3] || 90, platform_pct: params[4] || 10, released_at: null, created_at: new Date().toISOString() };
    mockData.escrows.push(e); persist();
    return { rows: [e], rowCount: 1 };
  }
  if (/select.*from escrow_records.*where order_id/i.test(text)) {
    const oid = Number(params[0]);
    const e = mockData.escrows.find(x => x.order_id === oid || (x.order_id == oid));
    return { rows: e ? [e] : [], rowCount: e ? 1 : 0 };
  }
  if (/select.*from escrow_records.*where status/i.test(text)) {
    const st = params[0];
    const list = mockData.escrows.filter(x => x.status === st);
    return { rows: list, rowCount: list.length };
  }
  if (lower.includes('sum(balance_kes)') && lower.includes('from escrow_records')) {
    const total = mockData.escrows.filter(e => e.status === params[0]).reduce((sum, e) => sum + (Number(e.balance_kes) || 0), 0);
    return { rows: [{ total }], rowCount: 1 };
  }
  if (lower.includes('update escrow_records set status') && lower.includes("released_at = now()")) {
    const e = mockData.escrows.find(x => x.id === Number(params[0]));
    if (e) { e.status = 'released'; e.released_at = new Date().toISOString(); persist(); }
    return { rows: e ? [e] : [], rowCount: e ? 1 : 0 };
  }
  if (lower.includes('update escrow_records set status') && lower.includes("'disputed'")) {
    const e = mockData.escrows.find(x => x.id === Number(params[0]));
    if (e) { e.status = 'disputed'; persist(); }
    return { rows: e ? [e] : [], rowCount: e ? 1 : 0 };
  }
  if (lower.includes('update escrow_records set status') && lower.includes("'refunded'")) {
    const e = mockData.escrows.find(x => x.id === Number(params[0]));
    if (e) { e.status = 'refunded'; persist(); }
    return { rows: e ? [e] : [], rowCount: e ? 1 : 0 };
  }

  return { rows: [], rowCount: 0 };
};

export const query = mockQuery;
export const isDbConnected = () => true;