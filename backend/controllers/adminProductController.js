const Product = require('../models/Product');
const Order = require('../models/Order');
const { generateProductId, generateSku } = require('../utils/generateSku');
const { cloudinary, extractCloudinaryPublicId } = require('../middleware/upload');
const logger = require('../utils/logger');

function toNumberOrNull(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

async function uniqueValue(generate, field) {
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = generate();
    if (!(await Product.findOne({ [field]: candidate }))) return candidate;
  }
  throw new Error(`Could not allocate a unique ${field}. Please retry.`);
}

/**
 * @desc    Create a new product in MongoDB
 * @route   POST /api/admin/products
 * @access  Private (Admin)
 */
async function createProduct(req, res, next) {
  try {
    const {
      name,
      description,
      category,
      brand,
      price,
      discountPrice,
      stock,
      images,
      sizes,
      colors,
      sku,
      status,
      badge,
      jewel,
      has3D
    } = req.body;

    if (typeof name !== 'string' || !name.trim() || typeof category !== 'string' || !category.trim() || price === undefined || stock === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Name, Category, Price, and Stock are required fields.'
      });
    }

    const numPrice = toNumberOrNull(price);
    const numStock = toNumberOrNull(stock);
    const numDiscount = discountPrice ? toNumberOrNull(discountPrice) : 0;
    if (numPrice === null || numStock === null || numDiscount === null) {
      return res.status(400).json({ success: false, message: 'Price, discount, and stock must be valid numbers.' });
    }

    // Generate unique product ID
    const uniqueProdId = await uniqueValue(() => generateProductId('PRD'), 'productId');

    // Generate unique SKU if not provided
    const finalSku = sku ? String(sku).trim().toUpperCase() : await uniqueValue(() => generateSku(category), 'sku');

    const initialStatus = status || (numStock <= 0 ? 'out_of_stock' : 'Active');

    const newProduct = new Product({
      productId: uniqueProdId,
      name: name.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      category: category.trim().toLowerCase(),
      brand: typeof brand === 'string' && brand.trim() ? brand.trim() : 'Ajora Collection',
      price: numPrice,
      discountPrice: numDiscount,
      stock: numStock,
      images: Array.isArray(images) ? images : (images ? [images] : ['images/1.png']),
      sizes: Array.isArray(sizes) && sizes.length > 0 ? sizes : ['Free Size'],
      colors: Array.isArray(colors) && colors.length > 0 ? colors : ['Gold'],
      sku: finalSku,
      status: initialStatus,
      badge: badge || null,
      jewel: jewel || 'necklace',
      has3D: Boolean(has3D)
    });

    const savedProduct = await newProduct.save();
    logger.success(`Product created: [${savedProduct.productId}] ${savedProduct.name} (SKU: ${savedProduct.sku})`);

    return res.status(201).json({
      success: true,
      message: 'Product created successfully!',
      product: savedProduct
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Get all products for Admin with filtering, search & pagination
 * @route   GET /api/admin/products
 * @access  Private (Admin)
 */
async function getAdminProducts(req, res, next) {
  try {
    const {
      search,
      category,
      status,
      lowStock,
      sort = 'createdAt_desc',
      page = 1,
      limit = 25
    } = req.query;

    const query = {};

    // Search by text query
    if (search && String(search).trim()) {
      const q = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { name: { $regex: q, $options: 'i' } },
        { productId: { $regex: q, $options: 'i' } },
        { sku: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } }
      ];
    }

    // Category filter
    if (typeof category === 'string' && category && category !== 'all') {
      query.category = category.toLowerCase().trim();
    }

    // Status filter
    if (typeof status === 'string' && status && status !== 'all') {
      query.status = status;
    }

    // Low stock filter (< 5)
    if (lowStock === 'true' || lowStock === true) {
      query.stock = { $lt: 5 };
    }

    // Sorting
    let sortObj = { createdAt: -1 };
    switch (sort) {
      case 'price_asc':
        sortObj = { price: 1 };
        break;
      case 'price_desc':
        sortObj = { price: -1 };
        break;
      case 'stock_asc':
        sortObj = { stock: 1 };
        break;
      case 'stock_desc':
        sortObj = { stock: -1 };
        break;
      case 'name_asc':
        sortObj = { name: 1 };
        break;
      case 'name_desc':
        sortObj = { name: -1 };
        break;
      case 'createdAt_asc':
        sortObj = { createdAt: 1 };
        break;
      default:
        sortObj = { createdAt: -1 };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(query).sort(sortObj).skip(skip).limit(limitNum),
      Product.countDocuments(query)
    ]);

    return res.status(200).json({
      success: true,
      count: products.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      products
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Get single product by productId or _id
 * @route   GET /api/admin/products/:id
 * @access  Private (Admin)
 */
async function getProductById(req, res, next) {
  try {
    const { id } = req.params;

    let product = await Product.findOne({ productId: id });
    if (!product && id.match(/^[0-9a-fA-F]{24}$/)) {
      product = await Product.findById(id);
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product #${id} not found.`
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

/**
 * @desc    Update an existing product
 * @route   PUT /api/admin/products/:id
 * @access  Private (Admin)
 */
async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    const updates = req.body;

    let product = await Product.findOne({ productId: id });
    if (!product && id.match(/^[0-9a-fA-F]{24}$/)) {
      product = await Product.findById(id);
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product #${id} not found.`
      });
    }

    // Apply allowed updates
    const allowedFields = [
      'name',
      'description',
      'category',
      'brand',
      'price',
      'discountPrice',
      'stock',
      'images',
      'sizes',
      'colors',
      'sku',
      'status',
      'badge',
      'jewel',
      'has3D'
    ];

    allowedFields.forEach((field) => {
      if (updates[field] !== undefined) {
        if (field === 'price' || field === 'discountPrice' || field === 'stock') {
          const n = toNumberOrNull(updates[field]);
          if (n === null) {
            const err = new Error(`Field "${field}" must be a valid number.`);
            err.statusCode = 400;
            throw err;
          }
          product[field] = n;
        } else if (field === 'sku') {
          product[field] = String(updates[field]).trim().toUpperCase();
        } else {
          product[field] = updates[field];
        }
      }
    });

    // Auto update status based on stock
    if (product.stock <= 0 && product.status !== 'Inactive') {
      product.status = 'out_of_stock';
    } else if (product.stock > 0 && product.status === 'out_of_stock') {
      product.status = 'Active';
    }

    const updatedProduct = await product.save();
    logger.info(`Product updated: [${updatedProduct.productId}] ${updatedProduct.name}`);

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      product: updatedProduct
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Delete a product from MongoDB
 * @route   DELETE /api/admin/products/:id
 * @access  Private (Admin)
 */
async function deleteProduct(req, res, next) {
  try {
    const { id } = req.params;

    let product = await Product.findOneAndDelete({ productId: id });
    if (!product && id.match(/^[0-9a-fA-F]{24}$/)) {
      product = await Product.findByIdAndDelete(id);
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product #${id} not found.`
      });
    }

    logger.info(`Product deleted: [${product.productId}] ${product.name}`);

    // Best-effort cleanup of this product's Cloudinary images (only ajora-products/* assets)
    const publicIds = (product.images || []).map(extractCloudinaryPublicId).filter(Boolean);
    await Promise.all(
      publicIds.map((pid) =>
        cloudinary.uploader.destroy(pid).catch((e) => logger.warn(`Cloudinary cleanup failed for ${pid}: ${e.message}`))
      )
    );

    return res.status(200).json({
      success: true,
      message: `Product "${product.name}" has been removed.`
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Get complete Admin Dashboard overview statistics
 * @route   GET /api/admin/dashboard/stats
 * @access  Private (Admin)
 */
async function getDashboardStats(req, res, next) {
  try {
    const [
      totalProducts,
      activeProducts,
      outOfStockProducts,
      lowStockProducts,
      totalOrders,
      pendingOrders,
      deliveredOrders,
      revenueResult,
      recentOrders,
      recentProducts
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ status: 'Active' }),
      Product.countDocuments({ status: 'out_of_stock' }),
      Product.countDocuments({ stock: { $gt: 0, $lt: 5 } }),
      Order.countDocuments(),
      Order.countDocuments({ status: { $in: ['Order Placed', 'New Order'] } }),
      Order.countDocuments({ status: 'Delivered' }),
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]),
      Order.find().sort({ createdAt: -1 }).limit(5),
      Product.find().sort({ createdAt: -1 }).limit(5)
    ]);

    const totalRevenue = revenueResult.length > 0 ? revenueResult[0].total : 0;

    return res.status(200).json({
      success: true,
      stats: {
        products: {
          total: totalProducts,
          active: activeProducts,
          outOfStock: outOfStockProducts,
          lowStock: lowStockProducts
        },
        orders: {
          total: totalOrders,
          pending: pendingOrders,
          delivered: deliveredOrders,
          totalRevenue
        },
        recentOrders,
        recentProducts
      }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createProduct,
  getAdminProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getDashboardStats
};
