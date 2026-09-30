const Order = require('../models/Order');
const Product = require('../models/Product');
const generateOrderId = require('../utils/generateOrderId');
const { sendWhatsAppOrderNotification } = require('../services/whatsappService');
const { sendOrderConfirmationEmail } = require('../services/emailService');
const logger = require('../utils/logger');

/**
 * @desc    Create a new customer order & trigger WhatsApp/Email notifications
 * @route   POST /api/orders
 * @access  Public
 */
async function createOrder(req, res, next) {
  try {
    const {
      customerName,
      customerPhone,
      customerEmail,
      deliveryAddress,
      products,
      subtotal,
      shippingFee,
      totalAmount,
      paymentMethod,
      notes
    } = req.body;

    // 1. Verify products & check available stock in MongoDB
    const enrichedProducts = [];
    const productsToUpdate = [];

    for (const item of products) {
      let dbProduct = null;
      if (item.productId) {
        dbProduct = await Product.findOne({
          $or: [
            { productId: item.productId },
            { sku: item.productId }
          ]
        });
        if (!dbProduct && item.productId.match(/^[0-9a-fA-F]{24}$/)) {
          dbProduct = await Product.findById(item.productId);
        }
      }

      if (!dbProduct && item.name) {
        dbProduct = await Product.findOne({ name: item.name });
      }

      if (dbProduct) {
        // Stock check
        if (dbProduct.stock < item.qty) {
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for "${dbProduct.name}". Only ${dbProduct.stock} item(s) available.`
          });
        }

        // Deduct stock
        dbProduct.stock -= item.qty;
        if (dbProduct.stock <= 0) {
          dbProduct.stock = 0;
          if (dbProduct.status !== 'Inactive') {
            dbProduct.status = 'out_of_stock';
          }
        }
        productsToUpdate.push(dbProduct);

        enrichedProducts.push({
          productId: dbProduct.productId,
          sku: dbProduct.sku,
          name: dbProduct.name,
          qty: item.qty,
          price: item.price || dbProduct.price,
          image: (dbProduct.images && dbProduct.images[0]) || item.image || ''
        });
      } else {
        enrichedProducts.push({
          productId: item.productId || 'PRD-CUSTOM',
          name: item.name,
          qty: item.qty,
          price: item.price,
          image: item.image || ''
        });
      }
    }

    // 2. Calculate subtotal and total
    const calculatedSubtotal = enrichedProducts.reduce((acc, item) => acc + (item.price * item.qty), 0);
    const finalShippingFee = typeof shippingFee === 'number' ? shippingFee : (calculatedSubtotal >= 999 ? 0 : 79);
    const finalTotalAmount = typeof totalAmount === 'number' && totalAmount > 0 
      ? totalAmount 
      : calculatedSubtotal + finalShippingFee;

    // 3. Normalize delivery address structure
    let normalizedAddress;
    if (typeof deliveryAddress === 'string') {
      normalizedAddress = {
        fullAddress: deliveryAddress.trim()
      };
    } else if (typeof deliveryAddress === 'object') {
      const parts = [
        deliveryAddress.street,
        deliveryAddress.city,
        deliveryAddress.state,
        deliveryAddress.pincode
      ].filter(Boolean);

      normalizedAddress = {
        fullAddress: deliveryAddress.fullAddress || parts.join(', '),
        street: deliveryAddress.street || '',
        city: deliveryAddress.city || '',
        state: deliveryAddress.state || '',
        pincode: deliveryAddress.pincode || ''
      };
    }

    // 4. Generate a unique Order ID
    let uniqueId = generateOrderId('AJR');
    let existing = await Order.findOne({ orderId: uniqueId });
    while (existing) {
      uniqueId = generateOrderId('AJR');
      existing = await Order.findOne({ orderId: uniqueId });
    }

    // 5. Save order to MongoDB
    const newOrder = new Order({
      orderId: uniqueId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail ? customerEmail.trim() : '',
      deliveryAddress: normalizedAddress,
      products: enrichedProducts,
      subtotal: calculatedSubtotal,
      shippingFee: finalShippingFee,
      totalAmount: finalTotalAmount,
      paymentMethod: paymentMethod || 'Cash on Delivery',
      paymentStatus: 'Pending',
      status: 'New Order',
      notes: notes || ''
    });

    const savedOrder = await newOrder.save();

    // 6. Commit stock deductions to MongoDB
    for (const prod of productsToUpdate) {
      await prod.save();
      logger.info(`Stock updated for ${prod.name} -> Remaining: ${prod.stock} (${prod.status})`);
    }

    logger.success(`New order #${savedOrder.orderId} placed for ${savedOrder.customerName}.`);

    // 5. Trigger WhatsApp & Email notifications asynchronously
    // Notice: We don't block the customer checkout if WhatsApp API takes time or fails
    (async () => {
      try {
        // WhatsApp Notification
        const whatsappRes = await sendWhatsAppOrderNotification(savedOrder);
        const updateFields = {
          'notificationStatus.whatsapp.sent': whatsappRes.success,
          'notificationStatus.whatsapp.sentAt': whatsappRes.success ? new Date() : null,
          'notificationStatus.whatsapp.messageId': whatsappRes.messageId || null,
          'notificationStatus.whatsapp.error': whatsappRes.error || null
        };

        // Email Notification
        if (savedOrder.customerEmail) {
          const emailRes = await sendOrderConfirmationEmail(savedOrder);
          updateFields['notificationStatus.email.sent'] = emailRes.success;
          updateFields['notificationStatus.email.sentAt'] = emailRes.success ? new Date() : null;
          updateFields['notificationStatus.email.error'] = emailRes.error || null;
        }

        await Order.findByIdAndUpdate(savedOrder._id, { $set: updateFields });
      } catch (notifyErr) {
        logger.error(`Background notification error for order #${savedOrder.orderId}: ${notifyErr.message}`);
      }
    })();

    // 6. Return response to frontend
    return res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      order: savedOrder
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Get all orders with filtering, search & pagination
 * @route   GET /api/orders
 * @access  Public / Admin
 */
async function getOrders(req, res, next) {
  try {
    const { status, search, paymentStatus, page = 1, limit = 20 } = req.query;

    const query = {};

    if (status) {
      query.status = status;
    }

    if (paymentStatus) {
      query.paymentStatus = paymentStatus;
    }

    if (search) {
      query.$or = [
        { orderId: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { customerPhone: { $regex: search, $options: 'i' } },
        { customerEmail: { $regex: search, $options: 'i' } }
      ];
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      Order.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Order.countDocuments(query)
    ]);

    return res.status(200).json({
      success: true,
      count: orders.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      orders
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Get single order by orderId (e.g. AJR-12345) or MongoDB ObjectId
 * @route   GET /api/orders/:id
 * @access  Public / Admin
 */
async function getOrderById(req, res, next) {
  try {
    const { id } = req.params;

    let order = await Order.findOne({ orderId: id });

    // Fallback: check by Mongo _id if it's a valid 24-char hex string
    if (!order && id.match(/^[0-9a-fA-F]{24}$/)) {
      order = await Order.findById(id);
    }

    if (!order) {
      return res.status(404).json({
        success: false,
        message: `Order #${id} not found.`
      });
    }

    return res.status(200).json({
      success: true,
      order
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Update order status
 * @route   PUT /api/orders/:id/status
 * @access  Public / Admin
 */
async function updateOrderStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status, paymentStatus, notes } = req.body;

    const updateData = { status };
    if (paymentStatus) updateData.paymentStatus = paymentStatus;
    if (notes !== undefined) updateData.notes = notes;

    let order = await Order.findOneAndUpdate(
      { orderId: id },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!order && id.match(/^[0-9a-fA-F]{24}$/)) {
      order = await Order.findByIdAndUpdate(
        id,
        { $set: updateData },
        { new: true, runValidators: true }
      );
    }

    if (!order) {
      return res.status(404).json({
        success: false,
        message: `Order #${id} not found.`
      });
    }

    logger.info(`Order #${order.orderId} status updated to: ${status}`);

    return res.status(200).json({
      success: true,
      message: `Order status updated to "${status}".`,
      order
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Delete / Cancel order
 * @route   DELETE /api/orders/:id
 * @access  Public / Admin
 */
async function deleteOrder(req, res, next) {
  try {
    const { id } = req.params;

    let order = await Order.findOneAndDelete({ orderId: id });

    if (!order && id.match(/^[0-9a-fA-F]{24}$/)) {
      order = await Order.findByIdAndDelete(id);
    }

    if (!order) {
      return res.status(404).json({
        success: false,
        message: `Order #${id} not found.`
      });
    }

    logger.info(`Order #${order.orderId} deleted.`);

    return res.status(200).json({
      success: true,
      message: `Order #${order.orderId} has been successfully removed.`
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
  deleteOrder
};
