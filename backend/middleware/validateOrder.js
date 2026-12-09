/**
 * Validates cart items array for both Razorpay order creation and order finalization
 */
function validateProductsList(products, requirePriceField = false) {
  const errors = [];
  if (!products || !Array.isArray(products) || products.length === 0) {
    errors.push('At least one product item is required in the order.');
    return errors;
  }
  if (products.length > 50) {
    errors.push('Order cannot contain more than 50 line items.');
    return errors;
  }

  products.forEach((p, idx) => {
    if (!p || typeof p !== 'object' || Array.isArray(p)) {
      errors.push(`Product at index ${idx} must be a valid item object.`);
      return;
    }
    if (p.productId !== undefined && typeof p.productId !== 'string') {
      errors.push(`Product at index ${idx} has an invalid productId.`);
    }
    if (p.name !== undefined && typeof p.name !== 'string') {
      errors.push(`Product at index ${idx} has an invalid name.`);
    }
    if ((!p.productId || !String(p.productId).trim()) && (!p.name || !String(p.name).trim())) {
      errors.push(`Product at index ${idx} is missing a valid productId or name.`);
    }
    if (requirePriceField && (!p.name || typeof p.name !== 'string' || !p.name.trim())) {
      errors.push(`Product at index ${idx} is missing a valid name.`);
    }
    if (typeof p.qty !== 'number' || !Number.isInteger(p.qty) || p.qty < 1 || p.qty > 100) {
      errors.push(`Product at index ${idx} (${p.name || 'item'}) must have an integer quantity between 1 and 100.`);
    }
    if (requirePriceField && (typeof p.price !== 'number' || !Number.isFinite(p.price) || p.price < 0)) {
      errors.push(`Product at index ${idx} (${p.name || 'item'}) must have a valid non-negative price.`);
    }
  });

  return errors;
}

/**
 * Middleware to validate POST /api/orders/razorpay-order payload
 */
function validatePaymentOrderPayload(req, res, next) {
  const { products } = req.body || {};
  const errors = validateProductsList(products, false);

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0],
      errors
    });
  }
  next();
}

/**
 * Returns validation errors for a full order body (shared by middleware and webhook snapshot)
 */
function getOrderPayloadErrors(body) {
  const { customerName, customerPhone, deliveryAddress, products } = body || {};
  const errors = [];

  // 1. Customer Name
  if (!customerName || typeof customerName !== 'string' || customerName.trim().length < 2 || customerName.trim().length > 120) {
    errors.push('Customer name is required and must be between 2 and 120 characters long.');
  }

  // 2. Customer Phone (Accepts 10 to 15 digits)
  if (!customerPhone || (typeof customerPhone !== 'string' && typeof customerPhone !== 'number')) {
    errors.push('Customer phone number is required.');
  } else {
    const cleaned = String(customerPhone).replace(/[^0-9]/g, '');
    if (cleaned.length < 10 || cleaned.length > 15) {
      errors.push('Customer phone number must contain between 10 and 15 digits.');
    }
  }

  // 3. Delivery Address
  if (!deliveryAddress) {
    errors.push('Delivery address is required.');
  } else if (typeof deliveryAddress === 'string') {
    if (deliveryAddress.trim().length < 5 || deliveryAddress.trim().length > 500) {
      errors.push('Delivery address must be between 5 and 500 characters long.');
    }
  } else if (typeof deliveryAddress === 'object' && !Array.isArray(deliveryAddress)) {
    const addr = deliveryAddress.fullAddress || deliveryAddress.street || '';
    if (typeof addr !== 'string' || addr.trim().length < 5 || addr.trim().length > 500) {
      errors.push('A valid delivery address or fullAddress is required.');
    }
  } else {
    errors.push('Delivery address format is invalid.');
  }

  // 4. Products Array
  errors.push(...validateProductsList(products, true));

  // 5. Optional Razorpay & Email fields must be primitive strings
  for (const field of ['razorpayOrderId', 'razorpayPaymentId', 'razorpaySignature', 'paymentMethod', 'notes']) {
    if (body[field] !== undefined && body[field] !== null && typeof body[field] !== 'string') {
      errors.push(`Field "${field}" must be a string.`);
    }
  }
  if (typeof body.notes === 'string' && body.notes.length > 500) {
    errors.push('Order notes cannot exceed 500 characters.');
  }

  if (body.customerEmail) {
    if (typeof body.customerEmail !== 'string') {
      errors.push('Customer email format is invalid.');
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(body.customerEmail.trim())) {
        errors.push('Customer email format is invalid.');
      }
    }
  }

  return errors;
}

/**
 * Middleware to validate incoming order payload before hitting the database
 */
function validateOrderPayload(req, res, next) {
  const errors = getOrderPayloadErrors(req.body);
  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed for order payload.',
      errors
    });
  }

  next();
}

/**
 * Middleware to validate status update payload
 */
function validateStatusUpdate(req, res, next) {
  const { status } = req.body || {};
  const allowedStatuses = [
    'Order Placed',
    'Confirmed',
    'Packed',
    'Shipped',
    'Out for Delivery',
    'Delivered',
    'Cancelled'
  ];

  if (typeof status !== 'string' || !allowedStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Invalid order status. Allowed statuses are: ${allowedStatuses.join(', ')}`
    });
  }

  next();
}

module.exports = {
  getOrderPayloadErrors,
  validatePaymentOrderPayload,
  validateOrderPayload,
  validateStatusUpdate
};
