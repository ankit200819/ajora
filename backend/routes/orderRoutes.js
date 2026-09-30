const express = require('express');
const router = express.Router();
const {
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

// POST /api/orders - Create a new order (with rate limiting & payload validation)
router.post('/', orderLimiter, validateOrderPayload, createOrder);

// GET /api/orders - Get all orders (supports filtering by ?status, ?search, pagination)
router.get('/', getOrders);

// GET /api/orders/:id - Get specific order by orderId (e.g. AJR-84920) or _id
router.get('/:id', getOrderById);

// PUT /api/orders/:id/status - Update order status (e.g. New Order -> Shipped)
router.put('/:id/status', validateStatusUpdate, updateOrderStatus);

// DELETE /api/orders/:id - Delete or cancel an order
router.delete('/:id', deleteOrder);

module.exports = router;
