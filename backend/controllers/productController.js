const Product = require('../models/Product');

/**
 * @desc    Get public active products for the customer storefront
 * @route   GET /api/products
 * @access  Public
 */
async function getPublicProducts(req, res, next) {
  try {
    const { category, search, sort, limit = 50 } = req.query;

    const query = {
      status: { $in: ['Active', 'out_of_stock'] } // Allow customer to see products (with out of stock badge)
    };

    if (category && category !== 'all') {
      query.category = category.toLowerCase().trim();
    }

    if (search && search.trim()) {
      const safe = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { name: { $regex: safe, $options: 'i' } },
        { description: { $regex: safe, $options: 'i' } },
        { category: { $regex: safe, $options: 'i' } }
      ];
    }

    let sortObj = { createdAt: -1 };
    switch (sort) {
      case 'price_asc':
        sortObj = { price: 1 };
        break;
      case 'price_desc':
        sortObj = { price: -1 };
        break;
      case 'name_asc':
        sortObj = { name: 1 };
        break;
      default:
        sortObj = { createdAt: -1 };
    }

    const limitNum = parseInt(limit, 10) || 50;
    const products = await Product.find(query).sort(sortObj).limit(limitNum);

    return res.status(200).json({
      success: true,
      count: products.length,
      products
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Get single public product detail
 * @route   GET /api/products/:id
 * @access  Public
 */
async function getPublicProductById(req, res, next) {
  try {
    const { id } = req.params;

    let product = await Product.findOne({ productId: id });
    if (!product && id.match(/^[0-9a-fA-F]{24}$/)) {
      product = await Product.findById(id);
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.'
      });
    }

    return res.status(200).json({
      success: true,
      product
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getPublicProducts,
  getPublicProductById
};
