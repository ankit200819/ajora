const rateLimit = require('express-rate-limit');

/**
 * General API Rate Limiter
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Limit each IP to 200 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes.'
  }
});

/**
 * Order Creation Rate Limiter (Protects against checkout spam)
 */
const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 20, // Limit each IP to 20 order submissions per 10 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many order requests submitted from this IP. Please wait a few minutes before trying again.'
  }
});

/**
 * Admin & Customer Login Brute-Force Rate Limiter
 */
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 failed attempts per 15 minutes per IP
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many failed authentication attempts. Please try again after 15 minutes.'
  }
});

/**
 * Public Order Tracking Enumeration Rate Limiter
 */
const trackOrderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // 15 tracking lookups per 15 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many order lookup requests. Please wait a few minutes and try again.'
  }
});

/**
 * Customer Auth Rate Limiter (separate counter so shoppers can't lock out the admin IP bucket)
 */
const customerAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many failed sign-in attempts. Please try again after 15 minutes.'
  }
});

module.exports = {
  apiLimiter,
  orderLimiter,
  adminLoginLimiter,
  customerAuthLimiter,
  trackOrderLimiter
};
