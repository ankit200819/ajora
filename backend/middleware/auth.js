const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const logger = require('../utils/logger');

const JWT_SECRET = process.env.JWT_SECRET || 'ajora_admin_secret_key_jwt_2026_super_secure';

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
      const decoded = jwt.verify(token, JWT_SECRET);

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
    JWT_SECRET,
    {
      expiresIn: '7d'
    }
  );
}

module.exports = {
  verifyAdminToken,
  generateAdminToken,
  JWT_SECRET
};
