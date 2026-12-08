const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const root = path.join(__dirname, '..', '..');
const frontendDir = path.join(root, 'frontend');
const html = fs.readFileSync(path.join(frontendDir, 'index.html'), 'utf8');
const adminProductsSrc = fs.readFileSync(path.join(frontendDir, 'js', 'adminProducts.js'), 'utf8');
const adminOrdersSrc = fs.readFileSync(path.join(frontendDir, 'js', 'adminOrders.js'), 'utf8');
const adminChartsSrc = fs.readFileSync(path.join(frontendDir, 'js', 'adminCharts.js'), 'utf8');
const adminDataSrc = fs.readFileSync(path.join(frontendDir, 'js', 'adminData.js'), 'utf8');
const scriptSrc = fs.readFileSync(path.join(frontendDir, 'js', 'script.js'), 'utf8');

// BUG-1: OTP modal elements in index.html
assert.ok(html.includes('id="otpOverlay"'), '#otpOverlay must exist');
assert.ok(html.includes('id="otpResendBtn"'), '#otpResendBtn must exist');
assert.ok(html.includes('id="otpTimer"'), '#otpTimer must exist');

// SYNC-2, SYNC-3, SYNC-4 static checks
assert.ok(!adminProductsSrc.includes('saveLS'), 'saveLS must be removed from adminProducts.js');
assert.ok(adminProductsSrc.includes('saveStore()') && adminProductsSrc.includes('syncWindowGlobals()'));
assert.ok(adminOrdersSrc.includes('getAuthHeaders(false)') && adminOrdersSrc.includes('getAuthHeaders(true)'));
assert.ok(adminChartsSrc.includes('/admin/products/dashboard/stats'));

// SYNC-1, SYNC-2, BUG-1 runtime checks
const els = {};
const mk = (id) => ({
  id,
  innerHTML: '',
  textContent: '',
  value: 'featured',
  style: {},
  classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
  addEventListener() {}
});
const doc = {
  getElementById: (id) => els[id] || (els[id] = mk(id)),
  querySelector: () => mk('q'),
  querySelectorAll: () => [],
  addEventListener() {}
};
const ctx = {
  API_BASE_URL: 'http://test/api',
  scrollTo() {},
  addEventListener() {},
  matchMedia: () => ({ matches: false }),
  document: doc,
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  console,
  setTimeout: () => 1,
  clearTimeout() {},
  setInterval: () => 1,
  clearInterval() {},
  requestAnimationFrame() {},
  fetch: async (url) => {
    assert.strictEqual(url, 'http://test/api/products');
    return {
      ok: true,
      json: async () => ({
        products: [
          { productId: 'p1', name: 'Item1', category: 'rings', price: 1000, status: 'Active' },
          { productId: 'p2', name: 'Draft', category: 'rings', price: 900, status: 'Inactive' },
          { productId: 'p3', name: 'Best', category: 'earrings', price: 1500, discountPrice: 1200, badge: 'Bestseller', status: 'out_of_stock' }
        ]
      })
    };
  }
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(adminDataSrc, ctx);
vm.runInContext(scriptSrc, ctx);

(async () => {
  ctx.initStore();

  // Null-guarded OTP timer
  doc.getElementById = (id) => (id === 'otpTimer' || id === 'otpResendBtn' ? null : (els[id] || (els[id] = mk(id))));
  assert.doesNotThrow(() => ctx.startOtpTimer());

  doc.getElementById = (id) => els[id] || (els[id] = mk(id));
  ctx.startOtpTimer();
  assert.strictEqual(els.otpResendBtn.disabled, true);
  assert.strictEqual(els.otpTimer.textContent, '(30s)');

  // Storefront boot sync & Inactive filtering
  await ctx.loadStorefrontProducts();
  assert.strictEqual(ctx.window.PRODUCTS.length, 2);
  assert.strictEqual(ctx.window.FEATURED_IDS[0], 'p3');
  assert.ok(els.bestGrid.innerHTML.includes('Best') && !els.bestGrid.innerHTML.includes('Draft'));
  assert.ok(els.shopGrid.innerHTML.includes('Item1') && !els.shopGrid.innerHTML.includes('Draft'));

  // Admin syncWindowGlobals hides Inactive products from storefront
  ctx.window.STORE.products = [
    { id: 'a1', name: 'LiveOne', cat: 'rings', price: 500, status: 'Active' },
    { id: 'a2', name: 'HiddenOne', cat: 'rings', price: 500, status: 'Inactive' }
  ];
  ctx.syncWindowGlobals();
  assert.strictEqual(ctx.window.PRODUCTS.length, 1);
  assert.strictEqual(ctx.window.PRODUCTS[0].id, 'a1');

  console.log('✓ Stage 2 sync & OTP assertions passed.');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
