const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

process.env.NODE_ENV = 'test';

const Order = require('../models/Order');
const Product = require('../models/Product');
const { validateStatusUpdate } = require('../middleware/validateOrder');
const whatsappService = require('../services/whatsappService');
const emailService = require('../services/emailService');
const orderController = require('../controllers/orderController');
const app = require('../server');

const ALL_STATUSES = [
  'Order Placed',
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled'
];

// 1. DATA-1: Order schema & validator support all 7 statuses with default 'Order Placed'
const schemaEnum = Order.schema.path('status').enumValues;
assert.deepStrictEqual(schemaEnum, ALL_STATUSES);
assert.strictEqual(Order.schema.path('status').defaultValue, 'Order Placed');

for (const status of ALL_STATUSES) {
  let calledNext = false;
  validateStatusUpdate(
    { body: { status } },
    { status: () => ({ json: () => {} }) },
    () => { calledNext = true; }
  );
  assert.strictEqual(calledNext, true, `Validator must accept "${status}"`);
}

let rejectedCode = null;
validateStatusUpdate(
  { body: { status: 'UnknownStatus' } },
  { status: (c) => ({ json: () => { rejectedCode = c; } }) },
  () => {}
);
assert.strictEqual(rejectedCode, 400);

// 2. INFRA-1: Express trust proxy & 200kb JSON body limit
assert.strictEqual(app.get('trust proxy'), 1);
const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
assert.ok(serverSrc.includes("express.json({ limit: '200kb' })"));

// Helper mock res
function mockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
  return res;
}

(async () => {
  // 3. DATA-2: Atomic stock deduction + rollback on partial failure
  const dbStock = { id1: 2, id2: 1 };
  const productMeta = {
    id1: { _id: 'id1', productId: 'PRD-1', sku: 'SKU-1', name: 'Gold Ring', price: 1000, discountPrice: 0, status: 'Active', images: [] },
    id2: { _id: 'id2', productId: 'PRD-2', sku: 'SKU-2', name: 'Gold Bangle', price: 1500, discountPrice: 0, status: 'Active', images: [] }
  };

  Product.findOne = async (q) => {
    const pid = q?.$or?.[0]?.productId;
    const entry = Object.values(productMeta).find((p) => p.productId === pid);
    return entry ? { ...entry, stock: dbStock[entry._id] } : null;
  };

  const atomicCalls = [];
  Product.findOneAndUpdate = async (filter, update) => {
    atomicCalls.push({ filter, update });
    const id = filter._id || (filter.$or && (filter.$or[0].productId === 'PRD-1' ? 'id1' : 'id2'));
    const inc = update.$inc.stock;
    if (filter.stock && filter.stock.$gte !== undefined) {
      // Simulate concurrent checkout stealing id2 between pre-check and atomic update
      if (id === 'id2') return null;
      if (dbStock[id] < filter.stock.$gte) return null;
    }
    dbStock[id] += inc;
    return { ...productMeta[id], stock: dbStock[id] };
  };
  Product.updateOne = async () => ({ acknowledged: true });

  let orderSaved = false;
  Order.findOne = async () => null;
  const origSave = Order.prototype.save;
  Order.prototype.save = async function () {
    orderSaved = true;
    return this;
  };

  const failRes = mockRes();
  await orderController.createOrder(
    {
      body: {
        customerName: 'Test Buyer',
        customerPhone: '9876543210',
        deliveryAddress: '123 Test Street, Delhi',
        products: [
          { productId: 'PRD-1', name: 'Gold Ring', qty: 2, price: 1000 },
          { productId: 'PRD-2', name: 'Gold Bangle', qty: 1, price: 1500 }
        ],
        paymentMethod: 'Cash on Delivery'
      }
    },
    failRes,
    (err) => { throw err; }
  );

  assert.strictEqual(failRes.statusCode, 400, 'Partial atomic stock failure must return 400');
  assert.strictEqual(orderSaved, false, 'Order must not be saved when stock deduction fails');
  assert.strictEqual(dbStock.id1, 2, 'Earlier deducted item stock must be rolled back');
  assert.deepStrictEqual(atomicCalls[0], {
    filter: { _id: 'id1', stock: { $gte: 2 } },
    update: { $inc: { stock: -2 } }
  });

  // 4. INFRA-1: Vercel awaits notifications before returning response
  Product.findOneAndUpdate = async (filter, update) => {
    const id = filter._id || 'id1';
    dbStock[id] += update.$inc.stock;
    return { ...productMeta[id], stock: dbStock[id] };
  };

  let notifyFinishedBeforeRes = false;
  let notifyUpdated = false;
  Order.findByIdAndUpdate = async () => {
    notifyUpdated = true;
    return {};
  };

  // Monkey-patch Order.prototype.save & env VERCEL
  Order.prototype.save = async function () {
    this._id = '507f1f77bcf86cd799439011';
    return this;
  };

  const prevVercel = process.env.VERCEL;
  process.env.VERCEL = '1';
  const okRes = mockRes();
  const origJson = okRes.json.bind(okRes);
  okRes.json = function (payload) {
    notifyFinishedBeforeRes = notifyUpdated;
    return origJson(payload);
  };

  await orderController.createOrder(
    {
      body: {
        customerName: 'Vercel Buyer',
        customerPhone: '9876543210',
        customerEmail: 'buyer@example.com',
        deliveryAddress: '123 Test Street, Delhi',
        products: [{ productId: 'PRD-1', name: 'Gold Ring', qty: 1, price: 1000 }],
        paymentMethod: 'Cash on Delivery'
      }
    },
    okRes,
    (err) => { throw err; }
  );
  if (prevVercel === undefined) delete process.env.VERCEL;
  else process.env.VERCEL = prevVercel;

  assert.strictEqual(okRes.statusCode, 201);
  assert.strictEqual(okRes.body.order.status, 'Order Placed');
  assert.strictEqual(dbStock.id1, 1);
  assert.strictEqual(notifyFinishedBeforeRes, true, 'Notifications must complete before res.json on Vercel');

  // 5. DATA-1: Cancelling an unshipped order restores stock once; shipped/cancelled orders do not
  let storedOrder = {
    _id: '507f1f77bcf86cd799439011',
    orderId: 'AJR-55555',
    status: 'Packed',
    products: [{ productId: 'PRD-1', name: 'Gold Ring', qty: 1, price: 1000 }]
  };
  Order.findOne = async () => ({ ...storedOrder });
  Order.findOneAndUpdate = async (filter, update) => {
    if (filter.status && filter.status.$in && !filter.status.$in.includes(storedOrder.status)) {
      return null;
    }
    storedOrder = { ...storedOrder, ...update.$set };
    return storedOrder;
  };
  Order.findByIdAndUpdate = async (_id, update) => {
    storedOrder = { ...storedOrder, ...update.$set };
    return storedOrder;
  };

  const cancelRes = mockRes();
  await orderController.updateOrderStatus(
    { params: { id: 'AJR-55555' }, body: { status: 'Cancelled' } },
    cancelRes,
    (err) => { throw err; }
  );
  assert.strictEqual(cancelRes.statusCode, 200);
  assert.strictEqual(dbStock.id1, 2, 'Cancelling Packed (unshipped) order must restore stock');

  // Second cancel on already-Cancelled order must NOT double-restore
  await orderController.updateOrderStatus(
    { params: { id: 'AJR-55555' }, body: { status: 'Cancelled' } },
    mockRes(),
    (err) => { throw err; }
  );
  assert.strictEqual(dbStock.id1, 2, 'Re-cancelling already Cancelled order must not restore stock again');

  // Cancelling a Shipped order must NOT restore stock
  storedOrder.status = 'Shipped';
  await orderController.updateOrderStatus(
    { params: { id: 'AJR-55555' }, body: { status: 'Cancelled' } },
    mockRes(),
    (err) => { throw err; }
  );
  assert.strictEqual(dbStock.id1, 2, 'Cancelling Shipped order must not restore stock');

  Order.prototype.save = origSave;

  // 6. DATA-1 Frontend: script.js doTrack() maps all 6 statuses + renders .cancelled-banner on Cancelled
  const root = path.join(__dirname, '..', '..');
  const frontendDir = path.join(root, 'frontend');
  const scriptSrc = fs.readFileSync(path.join(frontendDir, 'js', 'script.js'), 'utf8');
  const adminOrdersSrc = fs.readFileSync(path.join(frontendDir, 'js', 'adminOrders.js'), 'utf8');

  for (const s of ALL_STATUSES) {
    assert.ok(adminOrdersSrc.includes(`'${s}'`), `adminOrders.js must map "${s}"`);
  }

  let mockedBackendStatus = 'Delivered';
  const els = {};
  const mk = (id) => ({
    id,
    innerHTML: '',
    textContent: '',
    value: '',
    style: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener() {}
  });
  const ctx = {
    API_BASE_URL: 'http://test/api',
    scrollTo() {},
    addEventListener() {},
    matchMedia: () => ({ matches: false }),
    document: {
      getElementById: (id) => els[id] || (els[id] = mk(id)),
      querySelector: () => mk('q'),
      querySelectorAll: () => [],
      addEventListener() {}
    },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    console,
    setTimeout: () => 1,
    clearTimeout() {},
    setInterval: () => 1,
    clearInterval() {},
    requestAnimationFrame() {},
    fetch: async () => ({
      ok: true,
      json: async () => ({
        order: {
          orderId: 'AJR-99999',
          status: mockedBackendStatus,
          totalAmount: 1999,
          createdAt: new Date().toISOString(),
          products: [{ name: 'Ring', qty: 1, price: 1999 }]
        }
      })
    })
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(scriptSrc, ctx);

  els.trackInput = mk('trackInput');
  els.trackResult = mk('trackResult');

  els.trackInput.value = 'AJR-99999';
  await ctx.doTrack();
  assert.strictEqual(ctx.window.ORDERS['AJR-99999'].status, 5, 'Delivered must map to step 5');
  assert.ok(!els.trackResult.innerHTML.includes('cancelled-banner'));

  delete ctx.window.ORDERS['AJR-99999'];
  mockedBackendStatus = 'Cancelled';
  await ctx.doTrack();
  assert.strictEqual(ctx.window.ORDERS['AJR-99999'].status, -1, 'Cancelled must map to -1');
  assert.ok(els.trackResult.innerHTML.includes('cancelled-banner'), 'Cancelled order must show cancelled-banner');
  assert.ok(!els.trackResult.innerHTML.includes('step done'), 'Cancelled order must not mark steps done');

  console.log('✓ Stage 3 stock atomicity, status alignment & serverless assertions passed.');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
