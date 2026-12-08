/**
 * Middleware to validate incoming order payload before hitting the database
 */
function validateOrderPayload(req, res, next) {
  const { customerName, customerPhone, deliveryAddress, products } = req.body;
  const errors = [];

  // 1. Customer Name
  if (!customerName || typeof customerName !== 'string' || customerName.trim().length < 2) {
    errors.push('Customer name is required and must be at least 2 characters long.');
  }

  // 2. Customer Phone (Accepts 10 to 15 digits)
  if (!customerPhone) {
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
    if (deliveryAddress.trim().length < 5) {
      errors.push('Delivery address must be at least 5 characters long.');
    }
  } else if (typeof deliveryAddress === 'object') {
    const addr = deliveryAddress.fullAddress || deliveryAddress.street || '';
    if (!addr || addr.trim().length < 5) {
      errors.push('A valid delivery address or fullAddress is required.');
    }
  }

  // 4. Products Array
  if (!products || !Array.isArray(products) || products.length === 0) {
    errors.push('At least one product item is required in the order.');
  } else {
    products.forEach((p, idx) => {
      if (!p.name || typeof p.name !== 'string') {
        errors.push(`Product at index ${idx} is missing a valid name.`);
      }
      if (typeof p.qty !== 'number' || p.qty < 1) {
        errors.push(`Product at index ${idx} (${p.name || 'item'}) must have quantity >= 1.`);
      }
      if (typeof p.price !== 'number' || p.price < 0) {
        errors.push(`Product at index ${idx} (${p.name || 'item'}) must have a valid non-negative price.`);
      }
    });
  }

  // 5. Customer Email (Optional validation if supplied)
  if (req.body.customerEmail) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(req.body.customerEmail.trim())) {
      errors.push('Customer email format is invalid.');
    }
  }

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
  const { status } = req.body;
  const allowedStatuses = [
    'Order Placed',
    'Confirmed',
    'Packed',
    'Shipped',
    'Out for Delivery',
    'Delivered',
    'Cancelled'
  ];

  if (!status || !allowedStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Invalid order status. Allowed statuses are: ${allowedStatuses.join(', ')}`
    });
  }

  next();
}

module.exports = {
  validateOrderPayload,
  validateStatusUpdate
};
