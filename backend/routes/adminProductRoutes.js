const express = require('express');
const router = express.Router();
const {
  createProduct,
  getAdminProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getDashboardStats
} = require('../controllers/adminProductController');
const { verifyAdminToken } = require('../middleware/auth');

// All admin product routes are protected by JWT verification
router.use(verifyAdminToken);

// Dashboard overview stats
router.get('/dashboard/stats', getDashboardStats);

// Product CRUD
router.post('/', createProduct);
router.get('/', getAdminProducts);
router.get('/:id', getProductById);
router.put('/:id', updateProduct);
router.delete('/:id', deleteProduct);

module.exports = router;
