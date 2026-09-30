const express = require('express');
const router = express.Router();
const {
  getPublicProducts,
  getPublicProductById
} = require('../controllers/productController');

// Public storefront endpoints
router.get('/', getPublicProducts);
router.get('/:id', getPublicProductById);

module.exports = router;
