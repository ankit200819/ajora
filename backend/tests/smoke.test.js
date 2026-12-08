const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const Product = require('../models/Product');
const Order = require('../models/Order');
const Admin = require('../models/Admin');
const upload = require('../middleware/upload');
const { getJwtSecret, generateAdminToken, verifyAdminToken, isAdminAuthenticated } = require('../middleware/auth');
const { adminLogin } = require('../controllers/adminAuthController');
const { validateOrderPayload, validateStatusUpdate } = require('../middleware/validateOrder');
const { escHtml } = require('../services/emailService');
const { verifyRazorpaySignature } = require('../services/razorpayService');
const {
  createPaymentOrder,
  createOrder,
  updateOrderStatus,
  maskOrderForPublic
} = require('../controllers/orderController');

const rootDir = path.resolve(__dirname, '..', '..');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

(async () => {
  // ---------------------------------------------------------------------------
  // 1. Security: JWT secret enforcement & Admin token verification
  // ---------------------------------------------------------------------------
  const origEnv = process.env.NODE_ENV;
  const origJwt = process.env.JWT_SECRET;

  process.env.NODE_ENV = 'production';
  process.env.JWT_SECRET = '';
  assert.throws(
    () => getJwtSecret(),
    /JWT_SECRET environment variable is required in production/,
    'Production mode must reject missing JWT_SECRET'
  );

  process.env.JWT_SECRET = 'smoke_test_jwt_secret_key_2026';
  assert.strictEqual(getJwtSecret(), 'smoke_test_jwt_secret_key_2026');

  // Admin login must reject admin123 backdoor in production when DB is disconnected
  const loginRes = mockRes();
  await adminLogin({ body: { email: 'admin@ajoracollection.com', password: 'admin123' } }, loginRes, (err) => {
    throw err;
  });
  assert.strictEqual(loginRes.statusCode, 401, 'Production login must not allow hardcoded admin123 fallback');

  // Missing email/password returns 400
  const missingCredRes = mockRes();
  await adminLogin({ body: { email: '' } }, missingCredRes, (err) => {
    throw err;
  });
  assert.strictEqual(missingCredRes.statusCode, 400);

  process.env.NODE_ENV = origEnv || 'test';

  // Admin JWT sign & verify
  const origAdminFindById = Admin.findById;
  Admin.findById = () => ({ select: async () => null });

  const validToken = generateAdminToken({
    id: '66e312903810293810293810',
    email: 'admin@ajoracollection.com',
    name: 'Store Owner',
    role: 'superadmin'
  });

  assert.strictEqual(await isAdminAuthenticated({ headers: {} }), false);
  assert.strictEqual(await isAdminAuthenticated({ headers: { authorization: 'Bearer invalid.token.here' } }), false);
  assert.strictEqual(await isAdminAuthenticated({ headers: { authorization: `Bearer ${validToken}` } }), true);

  const noAuthRes = mockRes();
  await verifyAdminToken({ headers: {} }, noAuthRes, () => {
    throw new Error('Should not call next without token');
  });
  assert.strictEqual(noAuthRes.statusCode, 401);

  const validAuthReq = { headers: { authorization: `Bearer ${validToken}` } };
  let nextCalled = false;
  await verifyAdminToken(validAuthReq, mockRes(), () => {
    nextCalled = true;
  });
  assert.strictEqual(nextCalled, true, 'Valid admin JWT must pass verifyAdminToken');
  assert.strictEqual(validAuthReq.admin.role, 'superadmin');

  Admin.findById = origAdminFindById;

  // ---------------------------------------------------------------------------
  // 2. Security: XSS HTML Escaping, PII Masking & SVG Upload Blocking
  // ---------------------------------------------------------------------------
  const xssPayload = `<img src=x onerror="alert('xss')">&'`;
  const escaped = escHtml(xssPayload);
  assert.strictEqual(escaped.includes('<'), false);
  assert.strictEqual(escaped.includes('>'), false);
  assert.strictEqual(escaped.includes('"'), false);
  assert.strictEqual(escaped.includes("'"), false);
  assert.strictEqual(escaped, '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;&#39;');

  const masked = maskOrderForPublic({
    orderId: 'AJR-55555',
    customerName: 'Simran Kaur',
    customerPhone: '9876543210',
    customerEmail: 'simran@example.com',
    deliveryAddress: {
      street: 'House 42, Model Town',
      city: 'Ludhiana',
      pincode: '141002',
      fullAddress: 'House 42, Model Town, Ludhiana, 141002'
    },
    products: [{ productId: 'PRD-1', name: 'Aurelia Set', qty: 1, price: 2499, image: 'images/1.png', secret: 'x' }],
    subtotal: 2499,
    shippingFee: 0,
    totalAmount: 2499,
    paymentMethod: 'Cash on Delivery',
    paymentStatus: 'Pending',
    status: 'Shipped'
  });
  assert.strictEqual(masked.customerName, 'Simran', 'Public order must expose first name only');
  assert.strictEqual(masked.customerPhone, undefined, 'Public order must strip phone');
  assert.strictEqual(masked.customerEmail, undefined, 'Public order must strip email');
  assert.strictEqual(masked.deliveryAddress.street, undefined, 'Public order must strip street');
  assert.strictEqual(masked.deliveryAddress.fullAddress, 'Ludhiana - 141002');

  // Multer fileFilter must block SVG and allow PNG/WEBP
  let svgErr = null;
  upload.fileFilter({}, { originalname: 'payload.svg', mimetype: 'image/svg+xml' }, (err) => {
    svgErr = err;
  });
  assert.ok(svgErr instanceof Error, 'SVG upload must be rejected');

  let pngAccepted = false;
  upload.fileFilter({}, { originalname: 'ring.png', mimetype: 'image/png' }, (err, ok) => {
    assert.strictEqual(err, null);
    pngAccepted = ok;
  });
  assert.strictEqual(pngAccepted, true, 'PNG upload must be accepted');

  // ---------------------------------------------------------------------------
  // 3. Sync & Validation: 6-step Order Status Alignment & Payload Validation
  // ---------------------------------------------------------------------------
  const expectedStatuses = [
    'Order Placed',
    'Confirmed',
    'Packed',
    'Shipped',
    'Out for Delivery',
    'Delivered',
    'Cancelled'
  ];
  const schemaEnum = Order.schema.path('status').enumValues;
  expectedStatuses.forEach((st) => {
    assert.ok(schemaEnum.includes(st), `Order schema enum must include "${st}"`);
    let ok = false;
    validateStatusUpdate({ body: { status: st } }, mockRes(), () => {
      ok = true;
    });
    assert.strictEqual(ok, true, `validateStatusUpdate must accept "${st}"`);
  });

  const badStatusRes = mockRes();
  validateStatusUpdate({ body: { status: 'UnknownStatus' } }, badStatusRes, () => {
    throw new Error('Invalid status should not pass');
  });
  assert.strictEqual(badStatusRes.statusCode, 400);

  const badOrderRes = mockRes();
  validateOrderPayload({ body: { customerName: 'A', customerPhone: '123', products: [] } }, badOrderRes, () => {
    throw new Error('Invalid order payload should not pass');
  });
  assert.strictEqual(badOrderRes.statusCode, 400);

  let validOrderPassed = false;
  validateOrderPayload(
    {
      body: {
        customerName: 'Priya Sharma',
        customerPhone: '9876543210',
        deliveryAddress: { street: 'Sector 22, Chandigarh', pincode: '160022' },
        products: [{ name: 'Meera Jhumka', qty: 1, price: 1299 }]
      }
    },
    mockRes(),
    () => {
      validOrderPassed = true;
    }
  );
  assert.strictEqual(validOrderPassed, true);

  // ---------------------------------------------------------------------------
  // 4. Stock Atomicity, Rollback on Concurrent Failure & Restore on Cancel
  // ---------------------------------------------------------------------------
  const origProdFindOne = Product.findOne;
  const origProdFindOneAndUpdate = Product.findOneAndUpdate;
  const origProdUpdateOne = Product.updateOne;
  const origOrderFindOne = Order.findOne;
  const origOrderFindOneAndUpdate = Order.findOneAndUpdate;
  const origOrderFindByIdAndUpdate = Order.findByIdAndUpdate;

  const fakeStock = {
    'PRD-1': { _id: 'id_1', productId: 'PRD-1', sku: 'SKU-1', name: 'Necklace', price: 1200, discountPrice: 0, stock: 5, status: 'Active', images: ['images/1.png'] },
    'PRD-2': { _id: 'id_2', productId: 'PRD-2', sku: 'SKU-2', name: 'Ring', price: 999, discountPrice: 0, stock: 1, status: 'Active', images: ['images/2.png'] }
  };

  Product.findOne = async (q) => {
    if (q.$or) {
      const pid = q.$or[0].productId;
      return fakeStock[pid] ? { ...fakeStock[pid] } : null;
    }
    return null;
  };
  Order.findOne = async () => null;

  // Simulate concurrent checkout exhausting PRD-2 right before atomic deduction
  Product.findOneAndUpdate = async (filter, update) => {
    const entry = Object.values(fakeStock).find(
      (p) => p._id === filter._id || (filter.$or && p.productId === filter.$or[0].productId)
    );
    if (!entry) return null;
    const inc = update.$inc ? update.$inc.stock : 0;
    if (inc < 0) {
      // Simulate race: PRD-2 suddenly has 0 stock during atomic findOneAndUpdate
      if (entry.productId === 'PRD-2') return null;
      if (entry.stock < Math.abs(inc)) return null;
    }
    entry.stock += inc;
    return { ...entry };
  };
  Product.updateOne = async () => ({ acknowledged: true });

  const raceRes = mockRes();
  await createOrder(
    {
      body: {
        customerName: 'Ananya',
        customerPhone: '9876543210',
        deliveryAddress: 'Koramangala, Bengaluru 560034',
        paymentMethod: 'Cash on Delivery',
        products: [
          { productId: 'PRD-1', name: 'Necklace', qty: 2, price: 1200 },
          { productId: 'PRD-2', name: 'Ring', qty: 1, price: 999 }
        ]
      }
    },
    raceRes,
    (err) => {
      throw err;
    }
  );
  assert.strictEqual(raceRes.statusCode, 400, 'Concurrent stock failure must return 400');
  assert.strictEqual(fakeStock['PRD-1'].stock, 5, 'Earlier deducted item stock must roll back on partial failure');

  // Cancelling an unshipped order must atomically restore stock
  let unshippedOrder = {
    _id: 'ord_1',
    orderId: 'AJR-77777',
    status: 'Confirmed',
    products: [{ productId: 'PRD-1', name: 'Necklace', qty: 2, price: 1200 }]
  };
  fakeStock['PRD-1'].stock = 3;

  Order.findOne = async ({ orderId }) => (orderId === 'AJR-77777' ? { ...unshippedOrder } : null);
  Order.findOneAndUpdate = async (_filter, update) => {
    unshippedOrder = { ...unshippedOrder, ...update.$set };
    return unshippedOrder;
  };
  Order.findByIdAndUpdate = async (_id, update) => {
    unshippedOrder = { ...unshippedOrder, ...update.$set };
    return unshippedOrder;
  };

  const cancelRes = mockRes();
  await updateOrderStatus(
    { params: { id: 'AJR-77777' }, body: { status: 'Cancelled' } },
    cancelRes,
    (err) => {
      throw err;
    }
  );
  assert.strictEqual(cancelRes.statusCode, 200);
  assert.strictEqual(fakeStock['PRD-1'].stock, 5, 'Cancelling unshipped order must restore deducted stock');

  // Cancelling an already Shipped order must NOT restore stock automatically
  unshippedOrder.status = 'Shipped';
  await updateOrderStatus(
    { params: { id: 'AJR-77777' }, body: { status: 'Cancelled' } },
    mockRes(),
    (err) => {
      throw err;
    }
  );
  assert.strictEqual(fakeStock['PRD-1'].stock, 5, 'Cancelling shipped order must not double-restore stock');

  // ---------------------------------------------------------------------------
  // 5. Payment: Razorpay unconfigured 503 & tampered online signature rejection
  // ---------------------------------------------------------------------------
  const origRzpId = process.env.RAZORPAY_KEY_ID;
  const origRzpSecret = process.env.RAZORPAY_KEY_SECRET;

  process.env.RAZORPAY_KEY_ID = '';
  process.env.RAZORPAY_KEY_SECRET = '';
  const unconfPayRes = mockRes();
  await createPaymentOrder(
    { body: { products: [{ productId: 'PRD-1', name: 'Necklace', qty: 1, price: 1200 }] } },
    unconfPayRes,
    (err) => {
      throw err;
    }
  );
  assert.strictEqual(unconfPayRes.statusCode, 503, 'Unconfigured Razorpay must return 503');

  process.env.RAZORPAY_KEY_ID = 'rzp_test_smoke123';
  process.env.RAZORPAY_KEY_SECRET = 'smoke_rzp_secret_456';

  const stockBeforeBadSig = fakeStock['PRD-1'].stock;
  const badSigOrderRes = mockRes();
  await createOrder(
    {
      body: {
        customerName: 'Meher',
        customerPhone: '9876543210',
        deliveryAddress: 'Baner, Pune 411045',
        paymentMethod: 'UPI',
        razorpayOrderId: 'order_123',
        razorpayPaymentId: 'pay_123',
        razorpaySignature: 'tampered_sig',
        products: [{ productId: 'PRD-1', name: 'Necklace', qty: 1, price: 1200 }]
      }
    },
    badSigOrderRes,
    (err) => {
      throw err;
    }
  );
  assert.strictEqual(badSigOrderRes.statusCode, 400, 'Online order with invalid signature must be rejected');
  assert.strictEqual(fakeStock['PRD-1'].stock, stockBeforeBadSig, 'Rejected online payment must not deduct stock');

  const sig = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update('order_ok|pay_ok').digest('hex');
  assert.strictEqual(
    verifyRazorpaySignature({ razorpayOrderId: 'order_ok', razorpayPaymentId: 'pay_ok', razorpaySignature: sig }),
    true
  );

  // Restore stubs & env
  Product.findOne = origProdFindOne;
  Product.findOneAndUpdate = origProdFindOneAndUpdate;
  Product.updateOne = origProdUpdateOne;
  Order.findOne = origOrderFindOne;
  Order.findOneAndUpdate = origOrderFindOneAndUpdate;
  Order.findByIdAndUpdate = origOrderFindByIdAndUpdate;
  process.env.JWT_SECRET = origJwt || '';
  process.env.RAZORPAY_KEY_ID = origRzpId || '';
  process.env.RAZORPAY_KEY_SECRET = origRzpSecret || '';

  // ---------------------------------------------------------------------------
  // 6. Stage 4 Storefront Sync, Routing, Persistence & Dead-Code Regression
  // ---------------------------------------------------------------------------
  const frontendDir = path.join(rootDir, 'frontend');
  assert.strictEqual(fs.existsSync(path.join(frontendDir, 'js', 'app.js')), false, 'Unused frontend/js/app.js must be deleted');

  const indexHtml = fs.readFileSync(path.join(frontendDir, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('<meta name="description"'), 'frontend/index.html must include SEO meta description');
  assert.ok(indexHtml.includes('<meta property="og:title"'), 'frontend/index.html must include OpenGraph tags');
  assert.ok(indexHtml.includes('<meta property="og:description"'), 'frontend/index.html must include og:description');

  const scriptJs = fs.readFileSync(path.join(frontendDir, 'js', 'script.js'), 'utf8');
  assert.ok(scriptJs.includes('ajora_cart'), 'script.js must persist cart in localStorage (ajora_cart)');
  assert.ok(scriptJs.includes('hashchange') && scriptJs.includes('location.hash'), 'script.js must sync navigate() with location.hash');
  assert.ok(scriptJs.includes('isOutOfStock') && scriptJs.includes('Out of Stock'), 'script.js must disable Add-to-Cart when stock <= 0');
  assert.strictEqual(scriptJs.includes('function buildHero'), false, 'Dead #heroWrap buildHero() must be removed');
  assert.strictEqual(scriptJs.includes('function onHeroScroll'), false, 'Dead #heroWrap onHeroScroll() must be removed');

  const hero3dJs = fs.readFileSync(path.join(frontendDir, 'js', 'hero3d.js'), 'utf8');
  assert.ok(
    hero3dJs.includes("document.querySelector('.jewel-canvas')"),
    'hero3d.js must stop rAF loop when no .jewel-canvas exists'
  );

  const serverJs = fs.readFileSync(path.join(rootDir, 'backend', 'server.js'), 'utf8');
  assert.strictEqual(serverJs.includes('express.static(rootDir)'), false, 'server.js must not expose repository root');
  assert.ok(serverJs.includes("path.join(__dirname, '..', 'frontend')"), 'server.js must serve static assets from frontend/');

  console.log('✓ All security, sync, stock atomicity, payment, and Stage 4 smoke assertions passed.');
})().catch((err) => {
  console.error('✗ Smoke test failed:', err);
  process.exit(1);
});
