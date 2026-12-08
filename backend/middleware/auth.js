const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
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

/**
 * Protect Admin Routes: Verifies JWT token from Authorization header
 */
async function verifyAdminToken(req, res, next) {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, getJwtSecret());

      // Try to get admin from DB (may not exist if DB changed)
      let admin = null;
      try {
        admin = await Admin.findById(decoded.id).select('-password');
      } catch (dbErr) {
        logger.warn(`Admin DB lookup skipped: ${dbErr.message}`);
      }

      if (admin) {
        req.admin = admin;
        return next();
      }

      // Fallback: trust the JWT itself if it is valid and signed correctly.
      // This covers: DB name change, admin seeded in wrong DB, or offline DB.
      if (
        decoded.email === 'admin@ajoracollection.com' ||
        decoded.role === 'admin' ||
        decoded.role === 'superadmin'
      ) {
        req.admin = {
          id: decoded.id,
          email: decoded.email,
          name: decoded.name || 'Admin',
          role: decoded.role || 'admin'
        };
        return next();
      }

      return res.status(401).json({
        success: false,
        message: 'Admin authorization failed. User no longer exists.'
      });
    } catch (error) {
      logger.error(`Admin JWT verification failed: ${error.message}`);
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Invalid or expired token.'
      });
    }
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized. No admin token provided.'
    });
  }
}

/**
 * Generates JWT token for authenticated admin
 */
function generateAdminToken(admin) {
  return jwt.sign(
    {
      id: admin._id || admin.id,
      email: admin.email,
      name: admin.name || 'Admin',
      role: admin.role || 'admin'
    },
    getJwtSecret(),
    {
      expiresIn: '7d'
    }
  );
}

/**
 * Non-throwing helper to check whether a request carries a valid admin JWT
 */
async function isAdminAuthenticated(req) {
  const authHeader = req.headers && req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, getJwtSecret());
    if (!decoded) return false;
    if (decoded.role === 'admin' || decoded.role === 'superadmin') {
      return true;
    }
    const admin = await Admin.findById(decoded.id).select('_id');
    return Boolean(admin);
  } catch (_) {
    return false;
  }
}

module.exports = {
  verifyAdminToken,
  generateAdminToken,
  isAdminAuthenticated,
  getJwtSecret
};
