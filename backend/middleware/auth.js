const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const User = require('../models/User');
const logger = require('../utils/logger');

function getJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim()) {
    return process.env.JWT_SECRET.trim();
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production.');
  }
  // shortcut: dev-only fallback so local setup runs out of the box, set JWT_SECRET in production
  return 'ajora_dev_only_jwt_secret_not_for_production';
}

function isTokenVersionValid(decoded, doc) {
  const expected = typeof doc.tokenVersion === 'number' ? doc.tokenVersion : 0;
  const actual = typeof decoded.tokenVersion === 'number' ? decoded.tokenVersion : 0;
  return actual === expected;
}

/**
 * Protect Admin Routes: Verifies JWT token from Authorization header & enforces DB revocation
 */
async function verifyAdminToken(req, res, next) {
  const authHeader = req.headers && req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized. No admin token provided.'
    });
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, getJwtSecret());

    if (!decoded || (decoded.role !== 'admin' && decoded.role !== 'superadmin')) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. Admin privileges required.'
      });
    }

    const isDbConnected = mongoose.connection.readyState === 1;

    if (isDbConnected || process.env.NODE_ENV === 'production') {
      const admin = await Admin.findById(decoded.id).select('-password');
      if (!admin || !isTokenVersionValid(decoded, admin)) {
        return res.status(401).json({
          success: false,
          message: 'Admin session expired or revoked. Please sign in again.'
        });
      }
      req.admin = admin;
      return next();
    }

    // Offline non-production fallback (for local offline dev & unit tests without MongoDB)
    let admin = null;
    try {
      admin = await Admin.findById(decoded.id).select('-password');
    } catch (dbErr) {
      logger.warn(`Admin DB lookup skipped: ${dbErr.message}`);
    }

    if (admin) {
      if (!isTokenVersionValid(decoded, admin)) {
        return res.status(401).json({
          success: false,
          message: 'Admin session revoked. Please sign in again.'
        });
      }
      req.admin = admin;
      return next();
    }

    req.admin = {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name || 'Admin',
      role: decoded.role
    };
    return next();
  } catch (error) {
    logger.error(`Admin JWT verification failed: ${error.message}`);
    return res.status(401).json({
      success: false,
      message: 'Not authorized. Invalid or expired token.'
    });
  }
}

/**
 * Generates short-lived (8h) revocable JWT token for authenticated admin
 */
function generateAdminToken(admin) {
  return jwt.sign(
    {
      id: admin._id || admin.id,
      email: admin.email,
      name: admin.name || 'Admin',
      role: admin.role || 'admin',
      tokenVersion: typeof admin.tokenVersion === 'number' ? admin.tokenVersion : 0
    },
    getJwtSecret(),
    {
      expiresIn: '8h'
    }
  );
}

/**
 * Non-throwing helper to check whether a request carries a valid, non-revoked admin JWT
 */
async function isAdminAuthenticated(req) {
  const authHeader = req.headers && req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, getJwtSecret());
    if (!decoded || (decoded.role !== 'admin' && decoded.role !== 'superadmin')) return false;

    if (mongoose.connection.readyState === 1 || process.env.NODE_ENV === 'production') {
      const admin = await Admin.findById(decoded.id).select('_id tokenVersion');
      return Boolean(admin && isTokenVersionValid(decoded, admin));
    }
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Generates short-lived (8h) revocable JWT token for authenticated customer
 */
function generateCustomerToken(user) {
  return jwt.sign(
    {
      id: user._id || user.id,
      email: user.email,
      role: 'customer',
      tokenVersion: typeof user.tokenVersion === 'number' ? user.tokenVersion : 0
    },
    getJwtSecret(),
    {
      expiresIn: '8h'
    }
  );
}

/**
 * Protect Customer Account Routes: Verifies customer JWT & checks DB tokenVersion
 */
async function verifyCustomerToken(req, res, next) {
  const authHeader = req.headers && req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Please sign in to access your account.'
    });
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, getJwtSecret());
    if (!decoded || decoded.role !== 'customer') {
      return res.status(401).json({
        success: false,
        message: 'Invalid customer session token.'
      });
    }

    const user = await User.findById(decoded.id);
    if (!user || !isTokenVersionValid(decoded, user)) {
      return res.status(401).json({
        success: false,
        message: 'Session expired or account no longer exists. Please sign in again.'
      });
    }

    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Session expired. Please sign in again.'
    });
  }
}

module.exports = {
  verifyAdminToken,
  generateAdminToken,
  isAdminAuthenticated,
  generateCustomerToken,
  verifyCustomerToken,
  getJwtSecret
};
