#!/usr/bin/env node
/**
 * KilimoLink API Test Script
 */

import http from 'http';

const COLORS = { reset: '\x1b[0m', green: '\x1b[32m', red: '\x1b[31m', yellow: '\x1b[33m', blue: '\x1b[34m', cyan: '\x1b[36m' };

function log(msg, color = 'reset') { console.log(`${COLORS[color]}${msg}${COLORS.reset}`); }

async function testEndpoint(method, path, data = null, token = null) {
  const opts = { hostname: 'localhost', port: 5001, path, method, headers: { 'Content-Type': 'application/json' } };
  if (token) opts.headers.Authorization = `Bearer ${token}`;
  return new Promise((resolve) => {
    const req = http.request(opts, (res) => {
      let body = '';
      res.on('data', (c) => body += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(body) }); }
        catch { resolve({ status: res.statusCode, body }); }
      });
    });
    req.on('error', (err) => resolve({ status: null, error: err.message }));
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runTests() {
  log('\n🚀 KilimoLink API Test Suite\n', 'cyan');
  log('='.repeat(50), 'blue');
  let authToken = null, suppToken = null, productId = null;

  // 1. Health Check
  log('\n[1/10] Health Check...', 'yellow');
  const health = await testEndpoint('GET', '/health');
  if (health.status === 200) log(`   ✅ Status: ${health.body.status}`, 'green');
  else log(`   ❌ Failed: ${health.status}`, 'red');

  // 2. Server Info
  log('\n[2/10] Server Info...', 'yellow');
  const info = await testEndpoint('GET', '/');
  if (info.status === 200) log(`   ✅ Status: ${info.body.status}`, 'green');
  else log(`   ❌ Failed: ${info.status}`, 'red');

  // 3. Register Buyer
  log('\n[3/10] Register Buyer...', 'yellow');
  const buyerEmail = `buyer${Date.now()}@test.com`;
  const regBuyer = await testEndpoint('POST', '/api/auth/register', { email: buyerEmail, name: 'Test Buyer', password: 'password123', role: 'buyer', region: 'Dar es Salaam', phone: '+255123456789' });
  if (regBuyer.status === 201) {
    log(`   ✅ Registered: ${regBuyer.body.user.email}`, 'green');
    authToken = regBuyer.body.accessToken || regBuyer.body.token;
  }
  else log(`   ❌ Failed: ${regBuyer.status}`, 'red');

  // 4. Register Supplier
  log('\n[4/10] Register Supplier...', 'yellow');
  const suppEmail = `supplier${Date.now()}@test.com`;
  const regSupp = await testEndpoint('POST', '/api/auth/register', { email: suppEmail, name: 'Test Supplier', password: 'password123', role: 'supplier', region: 'Arusha', phone: '+255987654321' });
  if (regSupp.status === 201) { log(`   ✅ Registered: ${regSupp.body.user.email}`, 'green'); suppToken = regSupp.body.accessToken || regSupp.body.token; }
  else log(`   ❌ Failed: ${regSupp.status}`, 'red');

  // 5. Login
  log('\n[5/10] Login...', 'yellow');
  if (authToken) {
    const login = await testEndpoint('POST', '/api/auth/login', { email: buyerEmail, password: 'password123' });
    if (login.status === 200) { log(`   ✅ Logged in`, 'green'); authToken = login.body.accessToken || login.body.token; }
    else log(`   ❌ Failed: ${login.status}`, 'red');
  } else log(`   ⚠️  Skipping (no token)`, 'yellow');

  // 6. Get Current User
  log('\n[6/10] Get Current User...', 'yellow');
  if (authToken) {
    const me = await testEndpoint('GET', '/api/auth/me', null, authToken);
    if (me.status === 200) log(`   ✅ User: ${me.body.user.email} (${me.body.user.role})`, 'green');
    else log(`   ❌ Failed: ${me.status}`, 'red');
  } else log(`   ⚠️  Skipping (no token)`, 'yellow');

  // 7. Create Product (Supplier only)
  log('\n[7/10] Create Product...', 'yellow');
  if (suppToken) {
    const createProd = await testEndpoint('POST', '/api/products', { productName: 'Premium White Maize', grade: 'Grade 1', moisture: 12.5, foreignMatter: 1.2, brokenRatio: 2.5, packing: '50kg bags', quantityMt: 100, priceTzs: 5000000, region: 'Arusha', description: 'Premium quality white maize', harvestDate: '2026-08-01', storage: 'Warehouse', certification: 'SGS Certified', images: [] }, suppToken);
    if (createProd.status === 201) { log(`   ✅ Product created: ${createProd.body.product_name}`, 'green'); productId = createProd.body.id; }
    else log(`   ❌ Failed: ${createProd.status}`, 'red');
  } else log(`   ⚠️  Skipping (no supplier token)`, 'yellow');

  // 8. Get Marketplace
  log('\n[8/10] Get Marketplace...', 'yellow');
  const market = await testEndpoint('GET', '/api/products/marketplace', null, authToken);
  if (market.status === 200) { log(`   ✅ Found ${market.body.length} products`, 'green'); market.body.forEach(p => log(`      - ${p.product_name} (${p.grade})`, 'cyan')); }
  else log(`   ❌ Failed: ${market.status}`, 'red');

  // 9. Get Supplier Products
  log('\n[9/10] Get Supplier Products...', 'yellow');
  if (authToken) {
    const supplierProd = await testEndpoint('GET', '/api/products/supplier', null, suppToken);
    if (supplierProd.status === 200) log(`   ✅ Found ${supplierProd.body.length} products`, 'green');
    else log(`   ❌ Failed: ${supplierProd.status}`, 'red');
  } else log(`   ⚠️  Skipping (no token)`, 'yellow');

  // 10. Get Product Details
  if (productId) {
    log('\n[10/10] Get Product Details...', 'yellow');
    const prodDetails = await testEndpoint('GET', `/api/products/${productId}`, null, authToken);
    if (prodDetails.status === 200) { log(`   ✅ Product details retrieved`, 'green'); log(`      Name: ${prodDetails.body.product_name}`, 'cyan'); log(`      Price: TZS ${prodDetails.body.price_tzs.toLocaleString()}`, 'cyan'); log(`      Quantity: ${prodDetails.body.quantity_mt} MT`, 'cyan'); }
    else log(`   ❌ Failed: ${prodDetails.status}`, 'red');
  }

  log('\n' + '='.repeat(50), 'blue');
  log('\n✅ Test Suite Complete!\n', 'green');
  log('   Frontend: http://localhost:4173', 'cyan');
  log('   Backend: http://localhost:5001', 'cyan');
  log('   API Health: http://localhost:5001/health', 'cyan');
}

runTests().catch(err => { log(`\n❌ Error: ${err.message}`, 'red'); process.exit(1); });
