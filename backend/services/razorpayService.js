const crypto = require('crypto');
const axios = require('axios');

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';

function getCredentials() {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  return { keyId, keySecret };
}

function isRazorpayConfigured() {
  const { keyId, keySecret } = getCredentials();
  return Boolean(
    keyId &&
    keySecret &&
    !keyId.includes('YOUR_KEY') &&
    !keySecret.includes('YOUR_KEY')
  );
}

function authHeader() {
  const { keyId, keySecret } = getCredentials();
  return 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');
}

async function createRazorpayOrder({ amountPaise, receipt, notes = {} }) {
  const { data } = await axios.post(
    `${RAZORPAY_API_BASE}/orders`,
    {
      amount: Math.round(amountPaise),
      currency: 'INR',
      receipt,
      notes
    },
    {
      headers: {
        Authorization: authHeader(),
        'Content-Type': 'application/json'
      },
      timeout: 15000
    }
  );
  return data;
}

async function fetchRazorpayOrder(razorpayOrderId) {
  const { data } = await axios.get(
    `${RAZORPAY_API_BASE}/orders/${encodeURIComponent(razorpayOrderId)}`,
    {
      headers: { Authorization: authHeader() },
      timeout: 15000
    }
  );
  return data;
}

function verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const { keySecret } = getCredentials();
  if (!keySecret || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(razorpaySignature), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Verifies X-Razorpay-Signature (HMAC-SHA256 of the raw request body with RAZORPAY_WEBHOOK_SECRET)
 */
function verifyRazorpayWebhookSignature(rawBody, signature) {
  const secret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
  if (!secret || secret.includes('YOUR_') || !rawBody || typeof signature !== 'string') return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(signature, 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

module.exports = {
  getCredentials,
  isRazorpayConfigured,
  createRazorpayOrder,
  fetchRazorpayOrder,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature
};

