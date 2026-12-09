const express = require('express');
const router = express.Router();
const {
  createPaymentOrder,
  createOrder,
  razorpayWebhook,
  getOrders,
  getOrderById,
  updateOrderStatus,
  deleteOrder
} = require('../controllers/orderController');
const {
  validatePaymentOrderPayload,
  validateOrderPayload,
  validateStatusUpdate
} = require('../middleware/validateOrder');
const { orderLimiter, trackOrderLimiter } = require('../middleware/rateLimiter');
const { verifyAdminToken } = require('../middleware/auth');

// POST /api/orders/razorpay-webhook - Razorpay server-to-server payment events (HMAC verified)
router.post('/razorpay-webhook', razorpayWebhook);

// POST /api/orders/razorpay-order - Create Razorpay order before Checkout modal opens
router.post('/razorpay-order', orderLimiter, validatePaymentOrderPayload, createPaymentOrder);

// POST /api/orders - Create a new order (with rate limiting & payload validation)
router.post('/', orderLimiter, validateOrderPayload, createOrder);

// GET /api/orders - Get all orders (admin only)
router.get('/', verifyAdminToken, getOrders);

// GET /api/orders/:id - Track a specific order by orderId (rate-limited against enumeration)
router.get('/:id', trackOrderLimiter, getOrderById);

// PUT /api/orders/:id/status - Update order status (admin only)
router.put('/:id/status', verifyAdminToken, validateStatusUpdate, updateOrderStatus);

// DELETE /api/orders/:id - Delete or cancel an order (admin only)
router.delete('/:id', verifyAdminToken, deleteOrder);

module.exports = router;
