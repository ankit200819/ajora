const express = require('express');
const router = express.Router();
const {
  createPaymentOrder,
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
  deleteOrder
} = require('../controllers/orderController');
const {
  validateOrderPayload,
  validateStatusUpdate
} = require('../middleware/validateOrder');
const { orderLimiter } = require('../middleware/rateLimiter');
const { verifyAdminToken } = require('../middleware/auth');

// POST /api/orders/razorpay-order - Create Razorpay order before Checkout modal opens
router.post('/razorpay-order', orderLimiter, createPaymentOrder);

// POST /api/orders - Create a new order (with rate limiting & payload validation)
router.post('/', orderLimiter, validateOrderPayload, createOrder);

// GET /api/orders - Get all orders (admin only)
router.get('/', verifyAdminToken, getOrders);

// GET /api/orders/:id - Get specific order by orderId (e.g. AJR-84920) or _id
router.get('/:id', getOrderById);

// PUT /api/orders/:id/status - Update order status (admin only)
router.put('/:id/status', verifyAdminToken, validateStatusUpdate, updateOrderStatus);

// DELETE /api/orders/:id - Delete or cancel an order (admin only)
router.delete('/:id', verifyAdminToken, deleteOrder);

module.exports = router;
