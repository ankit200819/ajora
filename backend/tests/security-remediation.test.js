const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');
const vm = require('vm');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'remediation_test_jwt_secret_key_2026_strong';

const app = require('../server');
const Admin = require('../models/Admin');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const PendingCheckout = require('../models/PendingCheckout');
const Inquiry = require('../models/Inquiry');
const upload = require('../middleware/upload');
const { stripMongoOperators } = require('../middleware/sanitizeMongo');
const {
  generateAdminToken,
  verifyAdminToken,
  generateCustomerToken
} = require('../middleware/auth');
const { adminLogin } = require('../controllers/adminAuthController');
const {
  customerSignup,
  customerLogin,
  verifyCustomerOtp,
  deleteCustomerAccount
} = require('../controllers/userAuthController');
const {
  createPaymentOrder,
  createOrder,
  getOrderById
} = require('../controllers/orderController');
const { deleteProduct } = require('../controllers/adminProductController');
const { errorHandler } = require('../middleware/errorHandler');
const emailService = require('../services/emailService');
const { verifyRazorpayWebhookSignature } = require('../services/razorpayService');
const generateOrderId = require('../utils/generateOrderId');
const { generateProductId, generateSku } = require('../utils/generateSku');
const logger = require('../utils/logger');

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

function httpRequest(port, { method = 'GET', urlPath = '/', headers = {}, body = null }) {
  return new Promise((resolve, reject) => {
    const payload =
      body === null ? null : typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
    const reqHeaders = { ...headers };
    if (payload !== null && !reqHeaders['Content-Type']) {
      reqHeaders['Content-Type'] = 'application/json';
    }
    if (payload !== null) {
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request(
      { hostname: '127.0.0.1', port, path: urlPath, method, headers: reqHeaders },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          let json = null;
          try {
            json = JSON.parse(raw);
          } catch (_) {}
          resolve({ status: res.statusCode, headers: res.headers, raw, json });
        });
      }
    );
    req.on('error', reject);
    if (payload !== null) req.write(payload);
    req.end();
  });
}

(async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;

  try {
    // =========================================================================
    // VULN-01: Unprefixed route rate-limit enforcement & brute-force login cap
    // =========================================================================
    const origDefaultPass = process.env.ADMIN_DEFAULT_PASSWORD;
    delete process.env.ADMIN_DEFAULT_PASSWORD;

    for (let i = 1; i <= 5; i++) {
      const r = await httpRequest(port, {
        method: 'POST',
        urlPath: '/admin/auth/login', // unprefixed path previously bypassed rate limiting!
        headers: { 'X-Forwarded-For': '203.0.113.10' },
        body: { email: 'admin@ajoracollection.com', password: `wrongpass_${i}` }
      });
      assert.strictEqual(r.status, 401, `Attempt ${i} on unprefixed /admin/auth/login must return 401`);
      assert.ok(r.headers['ratelimit-limit'], 'Unprefixed route must carry RateLimit headers');
    }

    const sixthAttempt = await httpRequest(port, {
      method: 'POST',
      urlPath: '/admin/auth/login',
      headers: { 'X-Forwarded-For': '203.0.113.10' },
      body: { email: 'admin@ajoracollection.com', password: 'wrongpass_6' }
    });
    assert.strictEqual(
      sixthAttempt.status,
      429,
      '6th failed attempt on unprefixed /admin/auth/login must be throttled with 429'
    );

    // =========================================================================
    // VULN-02: Hardcoded 'admin123' rejected in BOTH dev & prod; DB pool/index
    // =========================================================================
    process.env.NODE_ENV = 'development';
    const devBackdoorRes = mockRes();
    await adminLogin(
      { body: { email: 'admin@ajoracollection.com', password: 'admin123' } },
      devBackdoorRes,
      (e) => { throw e; }
    );
    assert.strictEqual(
      devBackdoorRes.statusCode,
      401,
      'Offline dev mode must reject admin123 when ADMIN_DEFAULT_PASSWORD is unset'
    );
    process.env.NODE_ENV = 'test';
    if (origDefaultPass !== undefined) process.env.ADMIN_DEFAULT_PASSWORD = origDefaultPass;

    const dbSrc = fs.readFileSync(path.join(rootDir, 'backend', 'config', 'db.js'), 'utf8');
    assert.ok(dbSrc.includes('maxPoolSize'), 'db.js must configure maxPoolSize');
    assert.ok(dbSrc.includes("process.env.NODE_ENV !== 'production'"), 'db.js must disable autoIndex in production');

    // =========================================================================
    // VULN-03: NoSQL operator stripping & /razorpay-order input validation
    // =========================================================================
    const polluted = {
      email: { $ne: null },
      nested: { 'a.b': 1, $gt: '', safe: 'ok' }
    };
    stripMongoOperators(polluted);
    assert.deepStrictEqual(polluted, { email: {}, nested: { safe: 'ok' } });

    const rzpInject = await httpRequest(port, {
      method: 'POST',
      urlPath: '/api/orders/razorpay-order',
      headers: { 'X-Forwarded-For': '203.0.113.20' },
      body: { products: [{ productId: { $ne: null }, qty: 1 }] }
    });
    assert.strictEqual(rzpInject.status, 400, '/razorpay-order must reject object-typed productId');

    // =========================================================================
    // VULN-04: PRD-CUSTOM price-tampering removal & Inactive product blocking
    // =========================================================================
    const origProdFindOne = Product.findOne;
    const origProdFindById = Product.findById;

    Product.findOne = async (q) => {
      if (q?.$or?.[0]?.productId === 'PRD-INACTIVE') {
        return {
          _id: '507f1f77bcf86cd799439099',
          productId: 'PRD-INACTIVE',
          name: 'Draft Necklace',
          price: 2999,
          discountPrice: 0,
          stock: 10,
          status: 'Inactive'
        };
      }
      return null;
    };
    Product.findById = async () => null;

    const tamperRes = mockRes();
    await createOrder(
      {
        body: {
          customerName: 'Tamper Buyer',
          customerPhone: '9876543210',
          deliveryAddress: 'MG Road, Bengaluru 560001',
          paymentMethod: 'Cash on Delivery',
          products: [{ productId: 'PRD-UNKNOWN-999', name: 'Fake Gold Set', qty: 1, price: 1 }]
        }
      },
      tamperRes,
      (e) => { throw e; }
    );
    assert.strictEqual(tamperRes.statusCode, 400, 'Unknown productId must fail with 400 (no PRD-CUSTOM price fallback)');

    const inactiveRes = mockRes();
    await createOrder(
      {
        body: {
          customerName: 'Buyer Two',
          customerPhone: '9876543210',
          deliveryAddress: 'MG Road, Bengaluru 560001',
          paymentMethod: 'Cash on Delivery',
          products: [{ productId: 'PRD-INACTIVE', name: 'Draft Necklace', qty: 1, price: 2999 }]
        }
      },
      inactiveRes,
      (e) => { throw e; }
    );
    assert.strictEqual(inactiveRes.statusCode, 400, 'Ordering an Inactive product must be rejected with 400');

    Product.findOne = origProdFindOne;
    Product.findById = origProdFindById;

    // =========================================================================
    // VULN-05: Vulnerable dependency replacements verified
    // =========================================================================
    const rootPkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
    const backendPkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'backend', 'package.json'), 'utf8'));
    assert.strictEqual(rootPkg.dependencies['multer-storage-cloudinary'], undefined);
    assert.strictEqual(backendPkg.dependencies['multer-storage-cloudinary'], undefined);
    assert.ok(backendPkg.dependencies.cloudinary.startsWith('^2.'));
    assert.ok(backendPkg.dependencies.multer.startsWith('^2.'));
    assert.ok(backendPkg.dependencies.nodemailer.startsWith('^10.'));

    // =========================================================================
    // VULN-06: CSP header, Admin.password select:false, 8h JWT & revocation
    // =========================================================================
    const healthResp = await httpRequest(port, {
      method: 'GET',
      urlPath: '/api/health',
      headers: { 'X-Forwarded-For': '203.0.113.30' }
    });
    const csp = healthResp.headers['content-security-policy'] || '';
    assert.ok(csp.includes("default-src 'self'"), 'CSP must set default-src self');
    assert.ok(csp.includes("object-src 'none'"), 'CSP must disable object-src');
    assert.ok(csp.includes("frame-ancestors 'none'"), 'CSP must prevent clickjacking via frame-ancestors none');

    assert.strictEqual(
      Admin.schema.path('password').options.select,
      false,
      'Admin.password must set select: false'
    );

    const adminTok = generateAdminToken({
      _id: '507f1f77bcf86cd799439011',
      email: 'admin@ajoracollection.com',
      role: 'superadmin',
      tokenVersion: 2
    });
    const decodedAdmin = jwt.decode(adminTok);
    assert.strictEqual(decodedAdmin.exp - decodedAdmin.iat, 8 * 3600, 'Admin JWT expiry must be 8 hours');

    // Customer token must never pass verifyAdminToken
    const custTokForAdmin = generateCustomerToken({ _id: '507f1f77bcf86cd799439012', email: 'c@example.com', tokenVersion: 0 });
    const roleBlockRes = mockRes();
    await verifyAdminToken({ headers: { authorization: `Bearer ${custTokForAdmin}` } }, roleBlockRes, () => {
      throw new Error('Customer JWT must never pass verifyAdminToken');
    });
    assert.strictEqual(roleBlockRes.statusCode, 403);

    // Production mode must revoke deleted admin or mismatched tokenVersion
    const origAdminFindById = Admin.findById;
    process.env.NODE_ENV = 'production';
    Admin.findById = () => ({ select: async () => null });
    const deletedAdminRes = mockRes();
    await verifyAdminToken({ headers: { authorization: `Bearer ${adminTok}` } }, deletedAdminRes, () => {
      throw new Error('Deleted admin must be rejected in production');
    });
    assert.strictEqual(deletedAdminRes.statusCode, 401);

    Admin.findById = () => ({
      select: async () => ({ _id: '507f1f77bcf86cd799439011', email: 'admin@ajoracollection.com', role: 'superadmin', tokenVersion: 3 })
    });
    const revokedVerRes = mockRes();
    await verifyAdminToken({ headers: { authorization: `Bearer ${adminTok}` } }, revokedVerRes, () => {
      throw new Error('Incremented tokenVersion must revoke older JWT');
    });
    assert.strictEqual(revokedVerRes.statusCode, 401);

    process.env.NODE_ENV = 'test';
    Admin.findById = origAdminFindById;

    // =========================================================================
    // VULN-07 & VULN-16: Real Customer Auth, Cryptographic OTP & Delete Account
    // =========================================================================
    const scriptSrc = fs.readFileSync(path.join(rootDir, 'frontend', 'js', 'script.js'), 'utf8');
    assert.strictEqual(scriptSrc.includes('OTP Code (demo)'), false, 'Console OTP leak must be removed from script.js');
    assert.strictEqual(scriptSrc.includes('function generateOtp'), false, 'Client Math.random OTP generator must be removed');

    const origUserFindOne = User.findOne;
    const origUserFindByIdAndDelete = User.findByIdAndDelete;
    const origSendOtp = emailService.sendCustomerOtpEmail;

    let savedUserDoc = null;
    let capturedOtp = null;
    emailService.sendCustomerOtpEmail = async ({ otp }) => {
      capturedOtp = otp;
      return { success: true, messageId: 'mock_otp_msg' };
    };
    User.findOne = (q) => ({
      select: async () => (savedUserDoc && savedUserDoc.email === q.email ? savedUserDoc : null)
    });
    const origUserSave = User.prototype.save;
    User.prototype.save = async function () {
      if (this.isModified('password') && !String(this.password).startsWith('$2')) {
        const bcrypt = require('bcryptjs');
        this.password = await bcrypt.hash(this.password, 10);
      }
      savedUserDoc = this;
      return this;
    };

    const signupRes = mockRes();
    await customerSignup(
      {
        body: {
          name: 'Kavya Nair',
          email: 'kavya@example.com',
          mobile: '9876543210',
          password: 'StrongPassword123!'
        }
      },
      signupRes,
      (e) => { throw e; }
    );
    assert.strictEqual(signupRes.statusCode, 200);
    assert.strictEqual(signupRes.body.otp, undefined, 'Signup response must never expose OTP');
    assert.ok(/^\d{6}$/.test(capturedOtp), 'Server must email a 6-digit OTP');

    // Wrong password on login must return 401
    const badLoginRes = mockRes();
    await customerLogin(
      { body: { email: 'kavya@example.com', password: 'WrongPassword999!' } },
      badLoginRes,
      (e) => { throw e; }
    );
    assert.strictEqual(badLoginRes.statusCode, 401, 'Customer login must verify password hash');

    // Wrong OTP must return 401
    const wrongOtpCode = capturedOtp === '111111' ? '222222' : '111111';
    const badOtpRes = mockRes();
    await verifyCustomerOtp(
      { body: { email: 'kavya@example.com', otp: wrongOtpCode } },
      badOtpRes,
      (e) => { throw e; }
    );
    assert.strictEqual(badOtpRes.statusCode, 401);

    // Correct OTP must return JWT with role 'customer'
    const okOtpRes = mockRes();
    await verifyCustomerOtp(
      { body: { email: 'kavya@example.com', otp: capturedOtp } },
      okOtpRes,
      (e) => { throw e; }
    );
    assert.strictEqual(okOtpRes.statusCode, 200);
    assert.ok(okOtpRes.body.token);
    assert.strictEqual(jwt.decode(okOtpRes.body.token).role, 'customer');

    // Delete Account must delete User record in DB
    let deletedUserId = null;
    User.findByIdAndDelete = async (id) => {
      deletedUserId = String(id);
      return savedUserDoc;
    };
    const delAcctRes = mockRes();
    await deleteCustomerAccount({ user: savedUserDoc }, delAcctRes, (e) => { throw e; });
    assert.strictEqual(delAcctRes.statusCode, 200);
    assert.strictEqual(deletedUserId, String(savedUserDoc._id));

    User.findOne = origUserFindOne;
    User.findByIdAndDelete = origUserFindByIdAndDelete;
    User.prototype.save = origUserSave;
    emailService.sendCustomerOtpEmail = origSendOtp;

    // =========================================================================
    // VULN-08: Production CORS must not reflect arbitrary Origin when CLIENT_URL unset
    // =========================================================================
    const serverSrc = fs.readFileSync(path.join(rootDir, 'backend', 'server.js'), 'utf8');
    assert.ok(serverSrc.includes("isProd ? [] : ['*']"), 'Production CORS fallback must default to [] not [*]');

    // =========================================================================
    // VULN-09: 50-bit Order ID entropy, expanded SKU entropy & admin-only _id lookup
    // =========================================================================
    const newOrderId = generateOrderId('AJR');
    assert.ok(
      /^AJR-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{10}$/.test(newOrderId),
      `Expected 10-char Base32 Order ID, got ${newOrderId}`
    );
    assert.ok(/^PRD-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/.test(generateProductId('PRD')));
    assert.ok(/^AJR-RNG-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/.test(generateSku('rings')));

    const origOrderFindOne = Order.findOne;
    const origOrderFindById = Order.findById;
    let findByIdCalled = false;
    Order.findOne = async () => null;
    Order.findById = async () => {
      findByIdCalled = true;
      return { orderId: 'AJR-SECRET1234', customerName: 'Hidden' };
    };

    const publicIdLookupRes = mockRes();
    await getOrderById(
      { params: { id: '507f1f77bcf86cd799439011' }, headers: {} },
      publicIdLookupRes,
      (e) => { throw e; }
    );
    assert.strictEqual(publicIdLookupRes.statusCode, 404, 'Public user must not enumerate orders by Mongo _id');
    assert.strictEqual(findByIdCalled, false);

    Order.findOne = origOrderFindOne;
    Order.findById = origOrderFindById;

    // =========================================================================
    // VULN-10: Razorpay webhook HMAC verification & dropped-tab order creation
    // =========================================================================
    process.env.RAZORPAY_KEY_ID = 'rzp_test_wh123';
    process.env.RAZORPAY_KEY_SECRET = 'rzp_secret_wh123';
    process.env.RAZORPAY_WEBHOOK_SECRET = 'whsec_test_secret_987654';

    const rawWebhookPayload = JSON.stringify({
      event: 'order.paid',
      payload: {
        payment: {
          entity: { id: 'pay_WH_001', order_id: 'order_WH_001', amount: 127900 }
        }
      }
    });
    const validWhSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(Buffer.from(rawWebhookPayload))
      .digest('hex');

    assert.strictEqual(verifyRazorpayWebhookSignature(Buffer.from(rawWebhookPayload), validWhSig), true);
    assert.strictEqual(verifyRazorpayWebhookSignature(Buffer.from(rawWebhookPayload), 'bad_sig'), false);

    const origPendingFindOne = PendingCheckout.findOne;
    const origPendingDeleteOne = PendingCheckout.deleteOne;
    const origProdFindOneWh = Product.findOne;
    const origProdFindOneAndUpdateWh = Product.findOneAndUpdate;
    const origOrderFindOneWh = Order.findOne;
    const origOrderSaveWh = Order.prototype.save;
    const origOrderFindByIdAndUpdateWh = Order.findByIdAndUpdate;
    const razorpayService = require('../services/razorpayService');
    const axios = require('axios');
    const origAxiosGet = axios.get;

    let webhookSavedOrder = null;
    PendingCheckout.findOne = async ({ razorpayOrderId }) =>
      razorpayOrderId === 'order_WH_001'
        ? {
            razorpayOrderId: 'order_WH_001',
            payload: {
              customerName: 'Riya Kapoor',
              customerPhone: '9876543210',
              customerEmail: '',
              deliveryAddress: 'Indiranagar, Bengaluru 560038',
              paymentMethod: 'UPI',
              products: [{ productId: 'PRD-WH1', name: 'Kundan Choker', qty: 1, price: 1200 }]
            }
          }
        : null;
    PendingCheckout.deleteOne = async () => ({ acknowledged: true });
    Product.findOne = async () => ({
      _id: '507f1f77bcf86cd799439055',
      productId: 'PRD-WH1',
      sku: 'AJR-NCK-WH1',
      name: 'Kundan Choker',
      price: 1200,
      discountPrice: 0,
      stock: 4,
      status: 'Active',
      images: ['images/1.png']
    });
    Product.findOneAndUpdate = async () => ({
      _id: '507f1f77bcf86cd799439055',
      productId: 'PRD-WH1',
      name: 'Kundan Choker',
      stock: 3,
      status: 'Active'
    });
    Order.findOne = async ({ razorpayOrderId, $or }) => {
      if (webhookSavedOrder && (razorpayOrderId === 'order_WH_001' || ($or && $or[0].razorpayOrderId === 'order_WH_001'))) {
        return webhookSavedOrder;
      }
      return null;
    };
    axios.get = async () => ({ data: { id: 'order_WH_001', amount: 120000 } });
    Order.prototype.save = async function () {
      this._id = '507f1f77bcf86cd799439088';
      webhookSavedOrder = this;
      return this;
    };
    Order.findByIdAndUpdate = async () => ({});

    // Reject forged webhook signature over HTTP
    const badWhHttp = await httpRequest(port, {
      method: 'POST',
      urlPath: '/api/orders/razorpay-webhook',
      headers: { 'x-razorpay-signature': 'forged_signature', 'X-Forwarded-For': '203.0.113.40' },
      body: rawWebhookPayload
    });
    assert.strictEqual(badWhHttp.status, 400);
    assert.strictEqual(webhookSavedOrder, null);

    // Accept valid HMAC webhook over HTTP and persist Paid order
    const okWhHttp = await httpRequest(port, {
      method: 'POST',
      urlPath: '/api/orders/razorpay-webhook',
      headers: { 'x-razorpay-signature': validWhSig, 'X-Forwarded-For': '203.0.113.40' },
      body: rawWebhookPayload
    });
    assert.strictEqual(okWhHttp.status, 200);
    assert.ok(webhookSavedOrder, 'Valid Razorpay webhook must finalize PendingCheckout into an Order');
    assert.strictEqual(webhookSavedOrder.paymentStatus, 'Paid');

    // Subsequent browser createOrder with same razorpayOrderId must return 200 idempotently
    const browserSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update('order_WH_001|pay_WH_001')
      .digest('hex');
    const idemRes = mockRes();
    await createOrder(
      {
        body: {
          customerName: 'Riya Kapoor',
          customerPhone: '9876543210',
          deliveryAddress: 'Indiranagar, Bengaluru 560038',
          paymentMethod: 'UPI',
          razorpayOrderId: 'order_WH_001',
          razorpayPaymentId: 'pay_WH_001',
          razorpaySignature: browserSig,
          products: [{ productId: 'PRD-WH1', name: 'Kundan Choker', qty: 1, price: 1200 }]
        }
      },
      idemRes,
      (e) => { throw e; }
    );
    assert.strictEqual(idemRes.statusCode, 200, 'Browser follow-up after webhook must succeed idempotently');

    PendingCheckout.findOne = origPendingFindOne;
    PendingCheckout.deleteOne = origPendingDeleteOne;
    Product.findOne = origProdFindOneWh;
    Product.findOneAndUpdate = origProdFindOneAndUpdateWh;
    Order.findOne = origOrderFindOneWh;
    Order.prototype.save = origOrderSaveWh;
    Order.findByIdAndUpdate = origOrderFindByIdAndUpdateWh;
    axios.get = origAxiosGet;
    void razorpayService;

    // =========================================================================
    // VULN-11: Root lockfile, non-root Dockerfile & CI verify gate
    // =========================================================================
    assert.strictEqual(fs.existsSync(path.join(rootDir, 'package-lock.json')), true, 'Root package-lock.json must exist');
    const dockerfile = fs.readFileSync(path.join(rootDir, 'Dockerfile'), 'utf8');
    assert.ok(dockerfile.includes('npm ci --omit=dev'), 'Dockerfile must use reproducible npm ci');
    assert.ok(dockerfile.includes('USER node'), 'Dockerfile must run as non-root USER node');
    const workflow = fs.readFileSync(path.join(rootDir, '.github', 'workflows', 'docker-publish.yml'), 'utf8');
    assert.ok(workflow.includes('npm audit --omit=dev --audit-level=high'), 'CI must gate on npm audit');
    assert.ok(workflow.includes('needs: verify'), 'Docker push must depend on verify job');

    // =========================================================================
    // VULN-12: Upload magic-byte check, Cloudinary cleanup & /uploads removal
    // =========================================================================
    const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpgBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
    const webpBuf = Buffer.from('RIFF\x00\x00\x00\x00WEBP', 'binary');
    const fakeSvgAsPng = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>');

    assert.strictEqual(upload.hasValidImageMagicBytes(pngBuf), true);
    assert.strictEqual(upload.hasValidImageMagicBytes(jpgBuf), true);
    assert.strictEqual(upload.hasValidImageMagicBytes(webpBuf), true);
    assert.strictEqual(upload.hasValidImageMagicBytes(fakeSvgAsPng), false, 'Spoofed SVG bytes must fail magic-byte check');

    assert.strictEqual(
      upload.extractCloudinaryPublicId('https://res.cloudinary.com/demo/image/upload/v1700000/ajora-products/ring_abc12.webp'),
      'ajora-products/ring_abc12'
    );
    assert.strictEqual(upload.extractCloudinaryPublicId('images/1.png'), null);

    let destroyedPid = null;
    const origDestroy = upload.cloudinary.uploader.destroy;
    const origFindOneAndDelete = Product.findOneAndDelete;
    upload.cloudinary.uploader.destroy = async (pid) => {
      destroyedPid = pid;
      return { result: 'ok' };
    };
    Product.findOneAndDelete = async () => ({
      productId: 'PRD-DEL1',
      name: 'Old Ring',
      images: ['https://res.cloudinary.com/demo/image/upload/v123/ajora-products/old_ring_99.jpg']
    });
    const delProdRes = mockRes();
    await deleteProduct({ params: { id: 'PRD-DEL1' } }, delProdRes, (e) => { throw e; });
    assert.strictEqual(delProdRes.statusCode, 200);
    assert.strictEqual(destroyedPid, 'ajora-products/old_ring_99', 'deleteProduct must destroy Cloudinary asset');
    upload.cloudinary.uploader.destroy = origDestroy;
    Product.findOneAndDelete = origFindOneAndDelete;

    assert.strictEqual(serverSrc.includes("app.use('/uploads'"), false, 'Unused /uploads static mount must be removed');

    // =========================================================================
    // VULN-13: No fake demo orders seeded on boot & PII purged on admin logout
    // =========================================================================
    const lsMap = new Map();
    const vmCtx = {
      document: { addEventListener() {} },
      localStorage: {
        getItem: (k) => (lsMap.has(k) ? lsMap.get(k) : null),
        setItem: (k, v) => lsMap.set(k, String(v)),
        removeItem: (k) => lsMap.delete(k)
      },
      setTimeout: (fn) => {
        if (typeof fn === 'function') fn();
        return 1;
      },
      clearTimeout: () => {},
      console
    };
    vmCtx.window = vmCtx;
    vm.createContext(vmCtx);
    vm.runInContext(fs.readFileSync(path.join(rootDir, 'frontend', 'js', 'adminData.js'), 'utf8'), vmCtx);

    vmCtx.initStore();
    assert.strictEqual(Object.keys(vmCtx.STORE.orders).length, 0, 'Live boot must not seed fake demo orders');
    assert.strictEqual(vmCtx.STORE.users.length, 0, 'Live boot must not seed fake demo users');

    // Simulate admin caching orders & PII, then logging out
    lsMap.set('ajora_admin_jwt', 'tok');
    vmCtx.STORE.orders = { 'AJR-1': { customer: { name: 'PII Name', phone: '9876543210' } } };
    vmCtx.STORE.users = [{ email: 'pii@example.com' }];
    vmCtx.saveStore();
    assert.strictEqual(lsMap.has('ajora_orders'), true);
    vmCtx.adminLogout();
    assert.strictEqual(lsMap.has('ajora_admin_jwt'), false);
    assert.strictEqual(lsMap.has('ajora_orders'), false, 'Admin logout must purge cached order PII');
    assert.strictEqual(lsMap.has('ajora_users'), false, 'Admin logout must purge cached user PII');
    assert.strictEqual(lsMap.has('ajora_logs'), false, 'Admin logout must purge admin logs');

    // =========================================================================
    // VULN-14: Minimal public /api/health, safe 11000/Multer errors & circular logger
    // =========================================================================
    assert.strictEqual(healthResp.status, 200);
    assert.strictEqual(healthResp.json.status, 'ok');
    assert.strictEqual(healthResp.json.razorpayConfigured, undefined, 'Public /api/health must hide integration flags');
    assert.strictEqual(healthResp.json.database, undefined, 'Public /api/health must hide DB connection state');

    const dupErrRes = mockRes();
    errorHandler(
      { code: 11000, keyValue: { email: 'secret-victim@example.com' }, message: 'E11000' },
      { method: 'POST', originalUrl: '/test' },
      dupErrRes,
      () => {}
    );
    assert.strictEqual(dupErrRes.statusCode, 400);
    assert.strictEqual(
      dupErrRes.body.message.includes('secret-victim@example.com'),
      false,
      'Duplicate key error must not echo submitted PII value'
    );
    assert.strictEqual(dupErrRes.body.stack, undefined, 'Non-development error response must omit stack trace');

    const multerErrRes = mockRes();
    errorHandler(
      { name: 'MulterError', code: 'LIMIT_FILE_SIZE', message: 'File too large' },
      { method: 'POST', originalUrl: '/api/upload' },
      multerErrRes,
      () => {}
    );
    assert.strictEqual(multerErrRes.statusCode, 400);

    const circular = { a: 1 };
    circular.self = circular;
    assert.doesNotThrow(() => logger.info('Circular metadata check', circular));

    // =========================================================================
    // VULN-15: Mongoose bounds, URL protocol & discountPrice < price checks
    // =========================================================================
    const badImgProd = new Product({
      productId: 'PRD-XSS1',
      name: 'Ring',
      category: 'rings',
      price: 1000,
      stock: 5,
      sku: 'AJR-RNG-XSS1',
      images: ['javascript:alert(1)']
    });
    assert.ok(badImgProd.validateSync(), 'Product must reject javascript: image URLs');

    const badDiscProd = new Product({
      productId: 'PRD-DISC1',
      name: 'Ring',
      category: 'rings',
      price: 1000,
      discountPrice: 1200,
      stock: 5,
      sku: 'AJR-RNG-DISC1',
      images: ['images/1.png']
    });
    assert.ok(badDiscProd.validateSync(), 'Product must reject discountPrice >= price');

    // =========================================================================
    // VULN-16: Contact Us & Newsletter inquiry endpoints
    // =========================================================================
    const origInquiryCreate = Inquiry.create;
    const origInquiryFindOne = Inquiry.findOne;
    const savedInquiries = [];
    Inquiry.create = async (doc) => {
      savedInquiries.push(doc);
      return doc;
    };
    Inquiry.findOne = async () => null;

    const contactHttp = await httpRequest(port, {
      method: 'POST',
      urlPath: '/api/inquiries/contact',
      headers: { 'X-Forwarded-For': '203.0.113.50' },
      body: { name: 'Aarti Verma', email: 'aarti@example.com', subject: 'Custom Bridal Order', message: 'Do you ship to Jaipur?' }
    });
    assert.strictEqual(contactHttp.status, 201);
    assert.strictEqual(savedInquiries[0].type, 'contact');

    const newsHttp = await httpRequest(port, {
      method: 'POST',
      urlPath: '/api/inquiries/newsletter',
      headers: { 'X-Forwarded-For': '203.0.113.50' },
      body: { email: 'subscriber@example.com' }
    });
    assert.strictEqual(newsHttp.status, 201);
    assert.strictEqual(savedInquiries[1].type, 'newsletter');

    Inquiry.create = origInquiryCreate;
    Inquiry.findOne = origInquiryFindOne;

    console.log('✓ All 16 security remediation assertions (VULN-01 through VULN-16) passed.');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((err) => {
  console.error('✗ Security remediation test failed:', err);
  process.exit(1);
});
