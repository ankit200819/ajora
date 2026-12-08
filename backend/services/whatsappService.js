const axios = require('axios');
const logger = require('../utils/logger');

/**
 * Clean phone number to WhatsApp E.164 digits-only format
 * Removes '+', ' ', '-', '(', ')'
 */
function cleanPhoneNumber(phone) {
  if (!phone) return '';
  let cleaned = String(phone).replace(/[^0-9]/g, '');
  // If 10 digits given without India country code, prepend 91
  if (cleaned.length === 10) {
    cleaned = '91' + cleaned;
  }
  return cleaned;
}

/**
 * Formats order data into a clean WhatsApp text notification
 */
function buildWhatsAppOrderMessage(order) {
  const dateStr = new Date(order.createdAt || Date.now()).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  const productList = (order.products || [])
    .map(p => `• ${p.name} × ${p.qty} — ₹${(p.price * p.qty).toLocaleString('en-IN')}`)
    .join('\n');

  const addr = order.deliveryAddress?.fullAddress ||
    [order.deliveryAddress?.street, order.deliveryAddress?.city, order.deliveryAddress?.pincode]
      .filter(Boolean)
      .join(', ') ||
    'N/A';

  const customerEmail = order.customerEmail ? `\nEmail: ${order.customerEmail}` : '';

  return `🛒 *NEW ORDER RECEIVED*

*Order ID:* #${order.orderId}
*Date:* ${dateStr}

👤 *Customer Details:*
Name: ${order.customerName}
Phone: ${order.customerPhone}${customerEmail}

🛍️ *Products:*
${productList}

💰 *Summary:*
*Subtotal:* ₹${(order.subtotal || order.totalAmount).toLocaleString('en-IN')}
*Shipping:* ${order.shippingFee === 0 || !order.shippingFee ? 'Free' : `₹${order.shippingFee}`}
*Total Amount:* ₹${order.totalAmount.toLocaleString('en-IN')}
*Payment Method:* ${order.paymentMethod || 'Cash on Delivery'} (${order.paymentStatus || 'Pending'})${order.razorpayPaymentId ? `\n*Razorpay ID:* ${order.razorpayPaymentId}` : ''}

📍 *Delivery Address:*
${addr}

📦 *Order Status:* ${order.status || 'Order Placed'}

👉 _Please process this order promptly._`;
}

/**
 * Sends order notification to the merchant's WhatsApp number via Meta WhatsApp Business Cloud API
 *
 * @param {Object} order - The saved order document from MongoDB
 * @returns {Promise<{success: boolean, messageId?: string, error?: string}>}
 */
async function sendWhatsAppOrderNotification(order) {
  const accessToken = process.env.META_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const rawRecipientNumber = process.env.MY_WHATSAPP_NUMBER;
  const apiVersion = process.env.META_GRAPH_VERSION || 'v21.0';

  // Check if credentials are placeholders or missing
  if (
    !accessToken ||
    !phoneNumberId ||
    !rawRecipientNumber ||
    accessToken.includes('YOUR_META') ||
    phoneNumberId.includes('YOUR_PHONE')
  ) {
    const warnMsg = 'WhatsApp notification skipped: Meta credentials (META_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, MY_WHATSAPP_NUMBER) are not configured in .env';
    logger.warn(warnMsg);
    return { success: false, error: warnMsg };
  }

  const recipientNumber = cleanPhoneNumber(rawRecipientNumber);
  const messageBody = buildWhatsAppOrderMessage(order);

  const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: recipientNumber,
    type: 'text',
    text: {
      preview_url: false,
      body: messageBody
    }
  };

  try {
    logger.info(`Sending WhatsApp order notification for #${order.orderId} to ${recipientNumber}...`);

    const response = await axios.post(url, payload, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      timeout: 15000
    });

    const messageId = response.data?.messages?.[0]?.id || 'SENT';
    logger.success(`WhatsApp notification sent successfully for Order #${order.orderId} (Message ID: ${messageId})`);

    return {
      success: true,
      messageId
    };
  } catch (error) {
    let errorMessage = error.message;

    if (error.response?.data?.error) {
      const metaErr = error.response.data.error;
      errorMessage = `Meta API Error (${metaErr.code || 'N/A'}): ${metaErr.message}`;
      if (metaErr.error_data?.details) {
        errorMessage += ` - ${metaErr.error_data.details}`;
      }
    }

    logger.error(`WhatsApp notification failed for Order #${order.orderId}: ${errorMessage}`);

    return {
      success: false,
      error: errorMessage
    };
  }
}

module.exports = {
  sendWhatsAppOrderNotification,
  buildWhatsAppOrderMessage,
  cleanPhoneNumber
};
