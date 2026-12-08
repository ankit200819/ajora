const assert = require('assert');
const crypto = require('crypto');
const {
  isRazorpayConfigured,
  verifyRazorpaySignature
} = require('../services/razorpayService');

// 1. Placeholder or empty credentials must report unconfigured
process.env.RAZORPAY_KEY_ID = 'rzp_test_YOUR_KEY_ID';
process.env.RAZORPAY_KEY_SECRET = 'YOUR_KEY_SECRET';
assert.strictEqual(isRazorpayConfigured(), false, 'Placeholders must not count as configured');

process.env.RAZORPAY_KEY_ID = '';
process.env.RAZORPAY_KEY_SECRET = '';
assert.strictEqual(isRazorpayConfigured(), false, 'Empty keys must not count as configured');

// 2. Real-shaped test keys must report configured
process.env.RAZORPAY_KEY_ID = 'rzp_test_AbCdEf123456';
process.env.RAZORPAY_KEY_SECRET = 'test_secret_987654321';
assert.strictEqual(isRazorpayConfigured(), true, 'Valid test keys should count as configured');

// 3. Valid HMAC-SHA256 signature verification
const orderId = 'order_PjX987654321';
const paymentId = 'pay_PjX123456789';
const validSig = crypto
  .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
  .update(`${orderId}|${paymentId}`)
  .digest('hex');

assert.strictEqual(
  verifyRazorpaySignature({
    razorpayOrderId: orderId,
    razorpayPaymentId: paymentId,
    razorpaySignature: validSig
  }),
  true,
  'Valid Razorpay HMAC signature must pass'
);

// 4. Tampered orderId, paymentId, wrong-length signature, and missing fields must fail safely
assert.strictEqual(
  verifyRazorpaySignature({
    razorpayOrderId: 'order_TAMPERED',
    razorpayPaymentId: paymentId,
    razorpaySignature: validSig
  }),
  false,
  'Tampered orderId must fail verification'
);

assert.strictEqual(
  verifyRazorpaySignature({
    razorpayOrderId: orderId,
    razorpayPaymentId: 'pay_TAMPERED',
    razorpaySignature: validSig
  }),
  false,
  'Tampered paymentId must fail verification'
);

assert.strictEqual(
  verifyRazorpaySignature({
    razorpayOrderId: orderId,
    razorpayPaymentId: paymentId,
    razorpaySignature: 'deadbeef'
  }),
  false,
  'Short/malformed signature must return false without throwing RangeError'
);

assert.strictEqual(
  verifyRazorpaySignature({
    razorpayOrderId: orderId,
    razorpayPaymentId: paymentId,
    razorpaySignature: ''
  }),
  false,
  'Empty signature must fail'
);

console.log('✓ All Razorpay configuration & signature verification assertions passed.');

