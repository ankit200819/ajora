const assert = require('assert');
const { getJwtSecret } = require('../middleware/auth');
const { escHtml } = require('../services/emailService');
const { maskOrderForPublic } = require('../controllers/orderController');
const upload = require('../middleware/upload');

// 1. SEC-2: JWT_SECRET required in production
const prevNodeEnv = process.env.NODE_ENV;
const prevJwt = process.env.JWT_SECRET;
process.env.NODE_ENV = 'production';
delete process.env.JWT_SECRET;
assert.throws(() => getJwtSecret(), /JWT_SECRET/, 'Missing JWT_SECRET in production must throw');
process.env.JWT_SECRET = 'prod_test_secret_1234567890';
assert.strictEqual(getJwtSecret(), 'prod_test_secret_1234567890');
process.env.NODE_ENV = prevNodeEnv || 'test';
if (prevJwt === undefined) delete process.env.JWT_SECRET;
else process.env.JWT_SECRET = prevJwt;

// 2. SEC-3: escHtml escapes all HTML metacharacters
assert.strictEqual(
  escHtml(`<img src=x onerror="alert('xss')">&`),
  '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;'
);

// 3. SEC-5: maskOrderForPublic strips phone, email, street, and payment IDs
const masked = maskOrderForPublic({
  orderId: 'AJR-12345',
  customerName: 'Simran Kaur',
  customerPhone: '9876543210',
  customerEmail: 'simran@example.com',
  deliveryAddress: {
    fullAddress: 'House 42, Model Town, Ludhiana, 141002',
    street: 'House 42, Model Town',
    city: 'Ludhiana',
    pincode: '141002'
  },
  products: [{ productId: 'p1', name: 'Ring', qty: 1, price: 999 }],
  subtotal: 999,
  shippingFee: 0,
  totalAmount: 999,
  paymentMethod: 'UPI',
  paymentStatus: 'Paid',
  razorpayPaymentId: 'pay_secret123',
  status: 'Shipped'
});
assert.strictEqual(masked.customerName, 'Simran');
assert.strictEqual(masked.customerPhone, undefined);
assert.strictEqual(masked.customerEmail, undefined);
assert.strictEqual(masked.razorpayPaymentId, undefined);
assert.strictEqual(masked.deliveryAddress.street, undefined);
assert.strictEqual(masked.deliveryAddress.city, 'Ludhiana');
assert.strictEqual(masked.deliveryAddress.pincode, '141002');

// 4. SEC-6: Multer fileFilter blocks SVG and allows PNG
let svgErr = null;
upload.fileFilter({}, { originalname: 'xss.svg', mimetype: 'image/svg+xml' }, err => {
  svgErr = err;
});
assert.ok(svgErr instanceof Error, 'SVG upload must be rejected');

let pngErr = null;
let pngAccepted = false;
upload.fileFilter({}, { originalname: 'ring.png', mimetype: 'image/png' }, (err, ok) => {
  pngErr = err;
  pngAccepted = ok;
});
assert.strictEqual(pngErr, null);
assert.strictEqual(pngAccepted, true);

console.log('✓ Stage 1 security assertions passed.');
