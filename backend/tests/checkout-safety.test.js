/** Duplicate-payment and COD-limit checks (models stubbed, no MongoDB or Razorpay needed) */
const assert = require('assert');
const crypto = require('crypto');
const axios = require('axios');

Object.assign(process.env, { NODE_ENV: 'test', RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 'sekret' });
delete process.env.VERCEL;

const Order = require('../models/Order');
const Product = require('../models/Product');
const PendingCheckout = require('../models/PendingCheckout');

let orders = [];
let product;
let amount = 150000;
axios.get = async () => ({ data: { amount } });
Order.findOne = async (q) => {
  const wanted = q.$or || [q];
  return orders.find((o) => wanted.some((w) => Object.entries(w).every(([k, v]) => o[k] === v))) || null;
};
Order.findByIdAndUpdate = async () => null;
Order.prototype.save = async function () {
  if (this.razorpayOrderId && orders.some((o) => o.razorpayOrderId === this.razorpayOrderId)) {
    throw Object.assign(new Error('E11000'), { code: 11000 });
  }
  orders.push(this);
  return this;
};
Product.findOne = async () => ({ ...product });
Product.findOneAndUpdate = async (filter, update) => {
  const need = filter.stock && filter.stock.$gte;
  if (need && product.stock < need) return null;
  product.stock += update.$inc.stock;
  return { ...product };
};
Product.updateOne = async () => ({});
PendingCheckout.deleteOne = async () => ({});

const { createOrder } = require('../controllers/orderController');

const reset = (price, stock) => {
  orders = [];
  product = { _id: 'p1', productId: 'p1', name: 'Ring', price, stock, status: 'Active' };
};
const call = async (qty, extra = {}, lines = 1) => {
  const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  const body = {
    customerName: 'Test Buyer',
    customerPhone: '9876543210',
    deliveryAddress: '12 Test Street, Pune',
    products: Array.from({ length: lines }, () => ({ productId: 'p1', name: 'Ring', qty, price: 1 })),
    ...extra
  };
  await createOrder({ body, headers: {} }, res, (e) => { throw e; });
  return res;
};
const paid = {
  paymentMethod: 'UPI',
  razorpayOrderId: 'order_1',
  razorpayPaymentId: 'pay_1',
  razorpaySignature: crypto.createHmac('sha256', 'sekret').update('order_1|pay_1').digest('hex')
};

(async () => {
  const idx = Order.schema.indexes().find(([key]) => key.razorpayOrderId);
  assert.ok(idx && idx[1].unique, 'razorpayOrderId must be unique');

  for (const stock of [10, 1]) {
    reset(1500, stock);
    const both = await Promise.all([call(1, paid), call(1, paid)]);
    assert.deepStrictEqual(both.map((r) => r.code).sort(), [200, 201], `concurrent, stock ${stock}`);
    assert.strictEqual(orders.length, 1);
    assert.strictEqual(product.stock, stock - 1);
    assert.strictEqual((await call(1, paid)).code, 200, `repeat, stock ${stock}`);
  }

  reset(100, 50);
  assert.strictEqual((await call(6)).code, 400, 'more than 5 of one item');
  assert.strictEqual((await call(3, {}, 2)).code, 400, 'split lines must not bypass the cap');
  assert.strictEqual((await call(5)).code, 201);
  reset(6000, 5);
  assert.strictEqual((await call(1)).code, 400, 'COD value cap');
  assert.strictEqual(product.stock, 5);

  console.log('✓ Checkout safety assertions passed.');
  process.exit(0);
})().catch((e) => {
  console.error('✗ Checkout safety test failed:', e.message);
  process.exit(1);
});
