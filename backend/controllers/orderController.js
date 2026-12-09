const Order = require('../models/Order');
const Product = require('../models/Product');
const PendingCheckout = require('../models/PendingCheckout');
const generateOrderId = require('../utils/generateOrderId');
const { isAdminAuthenticated } = require('../middleware/auth');
const { sendWhatsAppOrderNotification } = require('../services/whatsappService');
const { sendOrderConfirmationEmail } = require('../services/emailService');
const {
  getCredentials,
  isRazorpayConfigured,
  createRazorpayOrder,
  fetchRazorpayOrder,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature
} = require('../services/razorpayService');
const logger = require('../utils/logger');
const { getOrderPayloadErrors } = require('../middleware/validateOrder');

function snapshotBody(body, enrichedProducts) {
  return {
    ...body,
    products: enrichedProducts.map((p) => ({ productId: p.productId, name: p.name, qty: p.qty, price: p.price }))
  };
}

const FREE_SHIP_THRESHOLD = 999;
const FLAT_SHIPPING_FEE = 79;
const UNSHIPPED_STATUSES = ['Order Placed', 'Confirmed', 'Packed', 'New Order', 'Processing'];
const VERCEL_NOTIFY_TIMEOUT_MS = 4500;
const COD_MAX_TOTAL = 5000; // FAQ: COD only on orders under ₹5,000
const COD_MAX_QTY_PER_PRODUCT = 5;
const CONCURRENT_SAVE_WAIT_MS = 2000;

function alreadyRecorded(res, order) {
  return res.status(200).json({
    success: true,
    message: 'Order already recorded for this payment.',
    order
  });
}

async function restoreProductStock(items) {
  for (const item of items || []) {
    const qty = Number(item.qty);
    if (!Number.isFinite(qty) || qty <= 0) continue;

    let restored = null;
    if (item._id) {
      restored = await Product.findOneAndUpdate(
        { _id: item._id },
        { $inc: { stock: qty } },
        { new: true }
      );
    } else {
      if (item.productId) {
        restored = await Product.findOneAndUpdate(
          { $or: [{ productId: item.productId }, { sku: item.productId }] },
          { $inc: { stock: qty } },
          { new: true }
        );
        if (!restored && String(item.productId).match(/^[0-9a-fA-F]{24}$/)) {
          restored = await Product.findOneAndUpdate(
            { _id: item.productId },
            { $inc: { stock: qty } },
            { new: true }
          );
        }
      }
      if (!restored && item.name) {
        restored = await Product.findOneAndUpdate(
          { name: item.name },
          { $inc: { stock: qty } },
          { new: true }
        );
      }
    }

    if (restored && restored.stock > 0 && restored.status === 'out_of_stock') {
      await Product.updateOne(
        { _id: restored._id, stock: { $gt: 0 }, status: 'out_of_stock' },
        { $set: { status: 'Active' } }
      );
      restored.status = 'Active';
    }

    if (restored) {
      logger.info(`Stock restored for ${restored.name} (+${qty}) -> Remaining: ${restored.stock}`);
    }
  }
}

async function dispatchOrderNotifications(savedOrder) {
  try {
    const [whatsappRes, emailRes] = await Promise.all([
      sendWhatsAppOrderNotification(savedOrder),
      savedOrder.customerEmail ? sendOrderConfirmationEmail(savedOrder) : Promise.resolve(null)
    ]);

    const updateFields = {
      'notificationStatus.whatsapp.sent': Boolean(whatsappRes && whatsappRes.success),
      'notificationStatus.whatsapp.sentAt': whatsappRes && whatsappRes.success ? new Date() : null,
      'notificationStatus.whatsapp.messageId': (whatsappRes && whatsappRes.messageId) || null,
      'notificationStatus.whatsapp.error': (whatsappRes && whatsappRes.error) || null
    };

    if (emailRes) {
      updateFields['notificationStatus.email.sent'] = Boolean(emailRes.success);
      updateFields['notificationStatus.email.sentAt'] = emailRes.success ? new Date() : null;
      updateFields['notificationStatus.email.error'] = emailRes.error || null;
    }

    await Order.findByIdAndUpdate(savedOrder._id, { $set: updateFields });
  } catch (notifyErr) {
    logger.error(`Background notification error for order #${savedOrder.orderId}: ${notifyErr.message}`);
  }
}

async function resolveOrderItems(products) {
  const enrichedProducts = [];
  const productsToUpdate = [];

  for (const item of products) {
    const qty = Number(item.qty);
    if (!Number.isFinite(qty) || qty < 1) {
      const err = new Error(`Invalid quantity for "${item.name || 'item'}".`);
      err.statusCode = 400;
      throw err;
    }

    const productId = typeof item.productId === 'string' ? item.productId.trim() : '';
    const itemName = typeof item.name === 'string' ? item.name.trim() : '';

    let dbProduct = null;
    if (productId) {
      dbProduct = await Product.findOne({
        $or: [{ productId }, { sku: productId }]
      });
      if (!dbProduct && /^[0-9a-fA-F]{24}$/.test(productId)) {
        dbProduct = await Product.findById(productId);
      }
    }
    if (!dbProduct && itemName) {
      dbProduct = await Product.findOne({ name: itemName });
    }

    // Never trust client prices: unknown or unpublished products are rejected
    if (!dbProduct || dbProduct.status === 'Inactive') {
      const err = new Error(`Product "${itemName || productId || 'item'}" is currently unavailable.`);
      err.statusCode = 400;
      throw err;
    }

    if (dbProduct.stock < qty) {
      const err = new Error(
        `Insufficient stock for "${dbProduct.name}". Only ${dbProduct.stock} item(s) available.`
      );
      err.statusCode = 400;
      throw err;
    }

    const activePrice =
      dbProduct.discountPrice > 0 && dbProduct.discountPrice < dbProduct.price
        ? dbProduct.discountPrice
        : dbProduct.price;

    productsToUpdate.push({ doc: dbProduct, qty });
    enrichedProducts.push({
      productId: dbProduct.productId,
      sku: dbProduct.sku,
      name: dbProduct.name,
      qty,
      price: activePrice,
      image: (dbProduct.images && dbProduct.images[0]) || ''
    });
  }

  const calculatedSubtotal = enrichedProducts.reduce((acc, item) => acc + item.price * item.qty, 0);
  const finalShippingFee = calculatedSubtotal >= FREE_SHIP_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const finalTotalAmount = calculatedSubtotal + finalShippingFee;

  return {
    enrichedProducts,
    productsToUpdate,
    calculatedSubtotal,
    finalShippingFee,
    finalTotalAmount
  };
}

/**
 * @desc    Create a Razorpay payment order from server-verified cart items
 * @route   POST /api/orders/razorpay-order
 * @access  Public
 */
async function createPaymentOrder(req, res, next) {
  try {
    const { products } = req.body;

    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one product item is required to initiate payment.'
      });
    }

    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        success: false,
        code: 'RAZORPAY_NOT_CONFIGURED',
        message:
          'Online payments are not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env, or choose Cash on Delivery.'
      });
    }

    const { enrichedProducts, finalTotalAmount } = await resolveOrderItems(products);
    const amountPaise = Math.round(finalTotalAmount * 100);

    if (amountPaise < 100) {
      return res.status(400).json({
        success: false,
        message: 'Order total must be at least ₹1 for online payment.'
      });
    }

    const rzpOrder = await createRazorpayOrder({
      amountPaise,
      receipt: `ajora_${Date.now()}`
    });

    // Snapshot checkout so the Razorpay webhook can finalize the order if the browser tab dies
    const { customerName, customerPhone, customerEmail, deliveryAddress, paymentMethod, notes } = req.body;
    if (typeof customerName === 'string' && customerPhone && deliveryAddress && getOrderPayloadErrors(snapshotBody(req.body, enrichedProducts)).length === 0) {
      try {
        await PendingCheckout.create({
          razorpayOrderId: rzpOrder.id,
          payload: {
            customerName,
            customerPhone: String(customerPhone),
            customerEmail: typeof customerEmail === 'string' ? customerEmail : '',
            deliveryAddress,
            paymentMethod: typeof paymentMethod === 'string' ? paymentMethod : 'UPI',
            notes: typeof notes === 'string' ? notes.slice(0, 500) : '',
            products: enrichedProducts.map((p) => ({ productId: p.productId, name: p.name, qty: p.qty, price: p.price }))
          }
        });
      } catch (snapErr) {
        logger.warn(`Pending checkout snapshot skipped: ${snapErr.message}`);
      }
    }

    const { keyId } = getCredentials();
    return res.status(200).json({
      success: true,
      keyId,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency || 'INR'
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    if (error.response?.data?.error?.description) {
      return res.status(502).json({
        success: false,
        message: `Razorpay error: ${error.response.data.error.description}`
      });
    }
    next(error);
  }
}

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
      paymentMethod,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      notes
    } = req.body;

    const chosenMethod = (paymentMethod || 'Cash on Delivery').trim();
    const isOnlinePayment = chosenMethod !== 'Cash on Delivery';
    let verifiedPaymentStatus = 'Pending';

    // 1. Verify the Razorpay signature and look for an existing order BEFORE checking stock:
    //    the webhook may already have saved this payment and taken the last item
    if (isOnlinePayment) {
      if (
        typeof razorpayOrderId !== 'string' ||
        typeof razorpayPaymentId !== 'string' ||
        (!req.razorpayWebhookVerified && typeof razorpaySignature !== 'string')
      ) {
        return res.status(400).json({
          success: false,
          message: 'Payment verification details are required for online orders.'
        });
      }

      // req.razorpayWebhookVerified is only ever set server-side by razorpayWebhook()
      if (
        !req.razorpayWebhookVerified &&
        !verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature })
      ) {
        return res.status(400).json({
          success: false,
          message: 'Payment signature verification failed.'
        });
      }

      const duplicatePayment = await Order.findOne({
        $or: [{ razorpayOrderId }, { razorpayPaymentId }]
      });
      if (duplicatePayment) {
        // Idempotent: the webhook may have already recorded this exact payment
        if (duplicatePayment.razorpayOrderId === razorpayOrderId) {
          return alreadyRecorded(res, duplicatePayment);
        }
        return res.status(400).json({
          success: false,
          message: 'This payment has already been recorded for an order.'
        });
      }
    }

    // A concurrent request for the same payment may hold the stock but not have saved yet
    const savedByConcurrentRequest = async () => {
      if (!isOnlinePayment) return null;
      await new Promise((resolve) => setTimeout(resolve, CONCURRENT_SAVE_WAIT_MS));
      return Order.findOne({ razorpayOrderId });
    };

    // 2. Verify products, active prices & available stock in MongoDB
    let resolved;
    try {
      resolved = await resolveOrderItems(products);
    } catch (itemErr) {
      if (itemErr.statusCode) {
        const existing = await savedByConcurrentRequest();
        if (existing) return alreadyRecorded(res, existing);
        return res.status(itemErr.statusCode).json({ success: false, message: itemErr.message });
      }
      throw itemErr;
    }

    const {
      enrichedProducts,
      productsToUpdate,
      calculatedSubtotal,
      finalShippingFee,
      finalTotalAmount
    } = resolved;

    if (isOnlinePayment) {
      const rzpOrder = await fetchRazorpayOrder(razorpayOrderId);
      const expectedPaise = Math.round(finalTotalAmount * 100);
      if (!rzpOrder || rzpOrder.amount !== expectedPaise) {
        return res.status(400).json({
          success: false,
          message: 'Paid amount does not match the calculated order total.'
        });
      }

      verifiedPaymentStatus = 'Paid';
    } else {
      // Limit how much stock one unverified COD order can hold
      if (finalTotalAmount >= COD_MAX_TOTAL) {
        return res.status(400).json({
          success: false,
          message: `Cash on Delivery is available on orders under ₹${COD_MAX_TOTAL.toLocaleString('en-IN')}. Please pay online.`
        });
      }
      const qtyByProduct = new Map();
      for (const { doc, qty } of productsToUpdate) {
        const total = (qtyByProduct.get(String(doc._id)) || 0) + qty;
        qtyByProduct.set(String(doc._id), total);
        if (total > COD_MAX_QTY_PER_PRODUCT) {
          return res.status(400).json({
            success: false,
            message: `Cash on Delivery allows up to ${COD_MAX_QTY_PER_PRODUCT} of each item. Please pay online for more.`
          });
        }
      }
    }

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
    let uniqueId = null;
    for (let attempt = 0; attempt < 10 && !uniqueId; attempt++) {
      const candidate = generateOrderId('AJR');
      if (!(await Order.findOne({ orderId: candidate }))) uniqueId = candidate;
    }
    if (!uniqueId) {
      throw new Error('Could not allocate a unique order ID. Please retry.');
    }

    // 5. Deduct stock atomically in MongoDB (rolling back earlier items on partial failure)
    const deductedItems = [];
    for (const { doc: prod, qty } of productsToUpdate) {
      const updatedProd = await Product.findOneAndUpdate(
        { _id: prod._id, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: true }
      );
      if (!updatedProd) {
        await restoreProductStock(deductedItems);
        const existing = await savedByConcurrentRequest();
        if (existing) return alreadyRecorded(res, existing);
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${prod.name}". Please adjust quantity and try again.`
        });
      }
      if (
        updatedProd.stock <= 0 &&
        updatedProd.status !== 'Inactive' &&
        updatedProd.status !== 'out_of_stock'
      ) {
        await Product.updateOne(
          { _id: prod._id, stock: { $lte: 0 }, status: { $ne: 'Inactive' } },
          { $set: { status: 'out_of_stock' } }
        );
        updatedProd.status = 'out_of_stock';
      }
      deductedItems.push({ _id: prod._id, productId: prod.productId, name: prod.name, qty });
      logger.info(`Stock updated for ${prod.name} -> Remaining: ${updatedProd.stock} (${updatedProd.status})`);
    }

    // 6. Save order to MongoDB (restore stock if order persistence fails)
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
      paymentMethod: chosenMethod,
      paymentStatus: verifiedPaymentStatus,
      razorpayOrderId: isOnlinePayment ? razorpayOrderId : null,
      razorpayPaymentId: isOnlinePayment ? razorpayPaymentId : null,
      status: 'Order Placed',
      notes: notes || ''
    });

    let savedOrder;
    try {
      savedOrder = await newOrder.save();
    } catch (saveErr) {
      await restoreProductStock(deductedItems);
      if (saveErr.code === 11000 && isOnlinePayment) {
        const existing = await Order.findOne({ razorpayOrderId });
        if (existing) return alreadyRecorded(res, existing);
      }
      throw saveErr;
    }

    logger.success(`New order #${savedOrder.orderId} placed for ${savedOrder.customerName}.`);
    if (isOnlinePayment) {
      PendingCheckout.deleteOne({ razorpayOrderId }).catch(() => {});
    }

    // 7. Trigger WhatsApp & Email notifications (await with timeout on Vercel serverless)
    const notifyPromise = dispatchOrderNotifications(savedOrder);
    if (process.env.VERCEL) {
      let timer;
      await Promise.race([
        notifyPromise,
        new Promise((resolve) => {
          timer = setTimeout(resolve, VERCEL_NOTIFY_TIMEOUT_MS);
          if (timer && typeof timer.unref === 'function') timer.unref();
        })
      ]);
      clearTimeout(timer);
    }

    // 8. Return response to frontend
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

    if (typeof status === 'string' && status) {
      query.status = status;
    }

    if (typeof paymentStatus === 'string' && paymentStatus) {
      query.paymentStatus = paymentStatus;
    }

    if (search && String(search).trim()) {
      const safe = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { orderId: { $regex: safe, $options: 'i' } },
        { customerName: { $regex: safe, $options: 'i' } },
        { customerPhone: { $regex: safe, $options: 'i' } },
        { customerEmail: { $regex: safe, $options: 'i' } }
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

function maskOrderForPublic(orderDoc) {
  const o = orderDoc && orderDoc.toObject ? orderDoc.toObject() : orderDoc;
  const firstName = String(o.customerName || '').trim().split(/\s+/)[0] || 'Customer';
  const city = o.deliveryAddress?.city || '';
  const pincode = o.deliveryAddress?.pincode || '';
  return {
    orderId: o.orderId,
    customerName: firstName,
    deliveryAddress: {
      city,
      pincode,
      fullAddress: [city, pincode].filter(Boolean).join(' - ')
    },
    products: (o.products || []).map(p => ({
      productId: p.productId,
      name: p.name,
      qty: p.qty,
      price: p.price,
      image: p.image
    })),
    subtotal: o.subtotal,
    shippingFee: o.shippingFee,
    totalAmount: o.totalAmount,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    status: o.status,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt
  };
}

/**
 * @desc    Get single order by orderId (e.g. AJR-12345) or MongoDB ObjectId
 * @route   GET /api/orders/:id
 * @access  Public (masked PII) / Admin (full)
 */
async function getOrderById(req, res, next) {
  try {
    const id = String(req.params.id || '').trim();
    const isAdmin = await isAdminAuthenticated(req);

    let order = await Order.findOne({ orderId: id });

    // Mongo _id lookups are admin-only (ObjectIds are partly guessable)
    if (!order && isAdmin && /^[0-9a-fA-F]{24}$/.test(id)) {
      order = await Order.findById(id);
    }

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found. Please check your Order ID.'
      });
    }

    return res.status(200).json({
      success: true,
      order: isAdmin ? order : maskOrderForPublic(order)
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

    let existingOrder = await Order.findOne({ orderId: id });
    if (!existingOrder && id.match(/^[0-9a-fA-F]{24}$/)) {
      existingOrder = await Order.findById(id);
    }

    if (!existingOrder) {
      return res.status(404).json({
        success: false,
        message: `Order #${id} not found.`
      });
    }

    const updateData = { status };
    if (paymentStatus) updateData.paymentStatus = paymentStatus;
    if (notes !== undefined) updateData.notes = notes;

    let order = null;
    const shouldRestoreOnCancel =
      status === 'Cancelled' && UNSHIPPED_STATUSES.includes(existingOrder.status);

    if (shouldRestoreOnCancel) {
      order = await Order.findOneAndUpdate(
        { _id: existingOrder._id, status: { $in: UNSHIPPED_STATUSES } },
        { $set: updateData },
        { new: true, runValidators: true }
      );
      if (order) {
        await restoreProductStock(order.products);
      }
    }

    if (!order) {
      order = await Order.findByIdAndUpdate(
        existingOrder._id,
        { $set: updateData },
        { new: true, runValidators: true }
      );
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

    if (UNSHIPPED_STATUSES.includes(order.status)) {
      await restoreProductStock(order.products);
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

/**
 * @desc    Razorpay server-to-server webhook (order.paid / payment.captured)
 * @route   POST /api/orders/razorpay-webhook
 * @access  Public (HMAC verified with RAZORPAY_WEBHOOK_SECRET)
 */
async function razorpayWebhook(req, res, next) {
  try {
    const signature = req.headers['x-razorpay-signature'];
    if (!req.rawBody || !verifyRazorpayWebhookSignature(req.rawBody, signature)) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
    }

    const event = req.body && req.body.event;
    if (event !== 'order.paid' && event !== 'payment.captured') {
      return res.status(200).json({ success: true, ignored: true });
    }

    const payment = req.body.payload?.payment?.entity || {};
    const razorpayOrderId = payment.order_id || req.body.payload?.order?.entity?.id;
    const razorpayPaymentId = payment.id;
    if (typeof razorpayOrderId !== 'string' || typeof razorpayPaymentId !== 'string') {
      return res.status(200).json({ success: true, ignored: true });
    }

    if (await Order.findOne({ razorpayOrderId })) {
      return res.status(200).json({ success: true, duplicate: true });
    }

    const pending = await PendingCheckout.findOne({ razorpayOrderId });
    if (!pending) {
      logger.warn(`Webhook: paid Razorpay order ${razorpayOrderId} has no checkout snapshot. Reconcile manually.`);
      return res.status(200).json({ success: true, unmatched: true });
    }

    const innerReq = {
      razorpayWebhookVerified: true,
      headers: {},
      body: { ...pending.payload, razorpayOrderId, razorpayPaymentId }
    };
    let result = null;
    const innerRes = {
      statusCode: 200,
      status(code) { this.statusCode = code; return this; },
      json(payload) { result = payload; return this; }
    };
    await createOrder(innerReq, innerRes, (err) => { throw err; });

    if (innerRes.statusCode >= 400) {
      logger.error(`Webhook could not finalize ${razorpayOrderId}: ${result && result.message}`);
    }
    // Always 200 so Razorpay doesn't hammer retries for business-rule failures; issue is logged
    return res.status(200).json({ success: innerRes.statusCode < 400 });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createPaymentOrder,
  createOrder,
  razorpayWebhook,
  getOrders,
  getOrderById,
  updateOrderStatus,
  deleteOrder,
  maskOrderForPublic
};
