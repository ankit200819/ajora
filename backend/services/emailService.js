const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

let transporter = null;

function escHtml(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTransporter() {
  if (transporter) return transporter;

  const isEnabled = process.env.ENABLE_EMAIL_NOTIFICATIONS === 'true';
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!isEnabled || !user || !pass || user.includes('your-email')) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user,
      pass
    }
  });

  return transporter;
}

/**
 * Send order confirmation email to customer
 *
 * @param {Object} order - Order object
 */
async function sendOrderConfirmationEmail(order) {
  const mailer = getTransporter();

  if (!mailer) {
    logger.info('Email notifications disabled or SMTP credentials not configured.');
    return { success: false, error: 'Email not configured' };
  }

  if (!order.customerEmail) {
    logger.info(`No customer email provided for Order #${order.orderId}, skipping email.`);
    return { success: false, error: 'No customer email provided' };
  }

  const itemsHtml = (order.products || [])
    .map(
      item => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #eee;">${escHtml(item.name)}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${Number(item.qty) || 0}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">₹${(Number(item.price || 0) * Number(item.qty || 0)).toLocaleString('en-IN')}</td>
      </tr>
    `
    )
    .join('');

  const safeOrderId = escHtml(order.orderId);
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
      <div style="background-color: #1a1a1a; color: #fff; padding: 20px; text-align: center;">
        <h1 style="margin: 0; font-size: 24px; letter-spacing: 2px;">AJORA COLLECTION</h1>
        <p style="margin: 5px 0 0; color: #d4af37;">Thank you for your order!</p>
      </div>

      <div style="padding: 24px; border: 1px solid #eee; background-color: #fafafa;">
        <h2 style="margin-top: 0; color: #222;">Order Confirmation #${safeOrderId}</h2>
        <p>Hi <strong>${escHtml(order.customerName)}</strong>,</p>
        <p>We've received your order and are currently getting it ready for dispatch.</p>

        <table style="width: 100%; border-collapse: collapse; margin: 20px 0; background: #fff; border: 1px solid #eee;">
          <thead>
            <tr style="background-color: #f5f5f5;">
              <th style="padding: 10px; text-align: left;">Product</th>
              <th style="padding: 10px; text-align: center;">Qty</th>
              <th style="padding: 10px; text-align: right;">Price</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="2" style="padding: 10px; font-weight: bold; text-align: right;">Subtotal:</td>
              <td style="padding: 10px; text-align: right;">₹${Number(order.subtotal || order.totalAmount || 0).toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td colspan="2" style="padding: 10px; font-weight: bold; text-align: right;">Shipping:</td>
              <td style="padding: 10px; text-align: right;">${order.shippingFee === 0 || !order.shippingFee ? 'Free' : '₹' + Number(order.shippingFee)}</td>
            </tr>
            <tr style="background: #fdf8eb;">
              <td colspan="2" style="padding: 12px 10px; font-weight: bold; text-align: right; font-size: 16px;">Total:</td>
              <td style="padding: 12px 10px; text-align: right; font-weight: bold; font-size: 16px; color: #1a1a1a;">₹${Number(order.totalAmount || 0).toLocaleString('en-IN')}</td>
            </tr>
          </tfoot>
        </table>

        <div style="background: #fff; padding: 16px; border: 1px solid #eee; margin-bottom: 20px;">
          <h3 style="margin-top: 0; font-size: 14px; text-transform: uppercase; color: #777;">Delivery Address</h3>
          <p style="margin: 0; color: #444;">${escHtml(order.deliveryAddress?.fullAddress || 'N/A')}</p>
          <p style="margin: 5px 0 0; color: #444;"><strong>Payment Method:</strong> ${escHtml(order.paymentMethod || 'Cash on Delivery')} (${escHtml(order.paymentStatus || 'Pending')})${order.razorpayPaymentId ? ` · Ref: ${escHtml(order.razorpayPaymentId)}` : ''}</p>
        </div>

        <p style="font-size: 13px; color: #777;">If you have any questions, simply reply to this email.</p>
      </div>

      <div style="text-align: center; padding: 15px; color: #888; font-size: 12px;">
        © ${new Date().getFullYear()} Ajora Collection. All rights reserved.
      </div>
    </div>
  `;

  try {
    const fromAddress = process.env.EMAIL_FROM || `Ajora Collection <${process.env.SMTP_USER}>`;
    const cleanSubjectId = String(order.orderId || '').replace(/[\r\n]/g, '');

    const info = await mailer.sendMail({
      from: fromAddress,
      to: order.customerEmail,
      subject: `Order Confirmation #${cleanSubjectId} - Ajora Collection`,
      html: htmlContent
    });

    logger.success(`Confirmation email sent to ${order.customerEmail} (Message ID: ${info.messageId})`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error(`Failed to send confirmation email for Order #${order.orderId}: ${error.message}`);
    return { success: false, error: error.message };
  }
}

/**
 * Send 6-digit cryptographic OTP verification email to customer
 */
async function sendCustomerOtpEmail({ email, name, otp }) {
  const mailer = getTransporter();
  if (!mailer) {
    logger.info('SMTP not configured; customer OTP email skipped.');
    return { success: false, error: 'Email not configured' };
  }
  if (!email || typeof email !== 'string') {
    return { success: false, error: 'Recipient email required' };
  }

  const safeName = escHtml(name || 'Valued Guest');
  const safeOtp = escHtml(String(otp).replace(/[^0-9]/g, '').slice(0, 6));
  const fromAddress = process.env.EMAIL_FROM || `Ajora Collection <${process.env.SMTP_USER}>`;

  try {
    const info = await mailer.sendMail({
      from: fromAddress,
      to: email.trim(),
      subject: 'Your Ajora Collection Verification Code',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #222; border: 1px solid #eee;">
          <div style="background: #1a1a1a; color: #fff; padding: 18px; text-align: center;">
            <h2 style="margin: 0; letter-spacing: 2px;">AJORA COLLECTION</h2>
          </div>
          <div style="padding: 24px; background: #fafafa;">
            <p>Hi <strong>${safeName}</strong>,</p>
            <p>Use the verification code below to complete your sign-in. This code expires in <strong>5 minutes</strong>:</p>
            <div style="font-size: 28px; font-weight: bold; letter-spacing: 8px; text-align: center; padding: 16px; background: #fff; border: 1px solid #d4af37; margin: 20px 0;">
              ${safeOtp}
            </div>
            <p style="font-size: 12px; color: #777;">Never share this code with anyone. Ajora staff will never ask for it.</p>
          </div>
        </div>
      `
    });
    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error(`Failed to send OTP email: ${error.message}`);
    return { success: false, error: error.message };
  }
}

/**
 * Send merchant notification when a customer submits Contact Us
 */
async function sendContactInquiryEmail({ name, email, subject, message }) {
  const mailer = getTransporter();
  const adminEmail = process.env.ADMIN_EMAIL || process.env.SMTP_USER;
  if (!mailer || !adminEmail) {
    return { success: false, error: 'Email not configured' };
  }

  try {
    const fromAddress = process.env.EMAIL_FROM || `Ajora Collection <${process.env.SMTP_USER}>`;
    const cleanSubject = String(subject || 'Customer Inquiry').replace(/[\r\n]/g, '').slice(0, 120);
    const info = await mailer.sendMail({
      from: fromAddress,
      to: adminEmail,
      replyTo: email,
      subject: `[Contact Inquiry] ${cleanSubject}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 580px; color: #222;">
          <h3>New Contact Us Submission</h3>
          <p><strong>Name:</strong> ${escHtml(name)}</p>
          <p><strong>Email:</strong> ${escHtml(email)}</p>
          <p><strong>Subject:</strong> ${escHtml(cleanSubject)}</p>
          <p><strong>Message:</strong><br>${escHtml(message)}</p>
        </div>
      `
    });
    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error(`Failed to send contact inquiry email: ${error.message}`);
    return { success: false, error: error.message };
  }
}

module.exports = {
  sendOrderConfirmationEmail,
  sendCustomerOtpEmail,
  sendContactInquiryEmail,
  escHtml
};
