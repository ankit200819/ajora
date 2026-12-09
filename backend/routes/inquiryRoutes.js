const express = require('express');
const router = express.Router();
const Inquiry = require('../models/Inquiry');
const { sendContactInquiryEmail } = require('../services/emailService');
const { orderLimiter } = require('../middleware/rateLimiter');
const logger = require('../utils/logger');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function str(v, max) {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

// POST /api/inquiries/contact
router.post('/contact', orderLimiter, async (req, res, next) => {
  try {
    const name = str(req.body?.name, 120);
    const email = str(req.body?.email, 160).toLowerCase();
    const subject = str(req.body?.subject, 160);
    const message = str(req.body?.message, 2000);

    if (name.length < 2 || !EMAIL_REGEX.test(email) || message.length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your name, a valid email, and a message (at least 5 characters).'
      });
    }

    await Inquiry.create({ type: 'contact', name, email, subject, message });
    sendContactInquiryEmail({ name, email, subject, message }).catch((e) =>
      logger.warn(`Contact email notification failed: ${e.message}`)
    );

    return res.status(201).json({ success: true, message: "Message sent — we'll get back within 24 hours." });
  } catch (error) {
    next(error);
  }
});

// POST /api/inquiries/newsletter
router.post('/newsletter', orderLimiter, async (req, res, next) => {
  try {
    const email = str(req.body?.email, 160).toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }

    const existing = await Inquiry.findOne({ type: 'newsletter', email });
    if (!existing) await Inquiry.create({ type: 'newsletter', email });

    return res.status(201).json({ success: true, message: 'Subscribed! Welcome to the inner circle.' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
