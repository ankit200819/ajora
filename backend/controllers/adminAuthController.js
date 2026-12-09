const crypto = require('crypto');
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const { generateAdminToken } = require('../middleware/auth');
const logger = require('../utils/logger');

function safeStringEqual(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Ensures a default admin account exists when ADMIN_DEFAULT_PASSWORD is explicitly configured
 */
async function seedDefaultAdminIfNeeded() {
  if (mongoose.connection.readyState !== 1) return;
  try {
    const adminCount = await Admin.countDocuments();
    if (adminCount === 0) {
      const defaultEmail = (process.env.ADMIN_DEFAULT_EMAIL || 'admin@ajoracollection.com').trim().toLowerCase();
      const defaultPass = (process.env.ADMIN_DEFAULT_PASSWORD || '').trim();

      if (!defaultPass) {
        logger.warn('Skipping default admin seed: ADMIN_DEFAULT_PASSWORD is not set.');
        return;
      }

      const initialAdmin = new Admin({
        email: defaultEmail,
        password: defaultPass,
        name: 'Store Owner',
        role: 'superadmin'
      });

      await initialAdmin.save();
      logger.success(`Default admin account initialized: ${defaultEmail}`);
    }
  } catch (err) {
    logger.warn(`Admin seed check notice: ${err.message}`);
  }
}

/**
 * @desc    Authenticate admin & return JWT token
 * @route   POST /api/admin/auth/login
 * @access  Public
 */
async function adminLogin(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.'
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const isDbConnected = mongoose.connection.readyState === 1;

    let admin = null;
    if (isDbConnected) {
      try {
        admin = await Admin.findOne({ email: cleanEmail }).select('+password');
        if (!admin && (await Admin.countDocuments()) === 0) {
          await seedDefaultAdminIfNeeded();
          admin = await Admin.findOne({ email: cleanEmail }).select('+password');
        }
      } catch (dbErr) {
        logger.warn(`Admin lookup error: ${dbErr.message}`);
      }
    } else if (process.env.NODE_ENV !== 'production') {
      // Dev-only fallback when MongoDB is offline locally — requires explicit ADMIN_DEFAULT_PASSWORD
      const defaultEmail = (process.env.ADMIN_DEFAULT_EMAIL || 'admin@ajoracollection.com').trim().toLowerCase();
      const expectedPass = (process.env.ADMIN_DEFAULT_PASSWORD || '').trim();
      if (expectedPass && cleanEmail === defaultEmail && safeStringEqual(password, expectedPass)) {
        const fallbackAdmin = {
          _id: '66e312903810293810293810',
          email: defaultEmail,
          name: 'Store Owner',
          role: 'superadmin',
          tokenVersion: 0,
          lastLogin: new Date()
        };
        const token = generateAdminToken(fallbackAdmin);
        logger.success(`Admin logged in (dev offline): ${fallbackAdmin.email}`);
        return res.status(200).json({
          success: true,
          message: 'Admin authentication successful.',
          token,
          admin: fallbackAdmin
        });
      }
    }

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid admin credentials.'
      });
    }

    // Verify only against hashed DB password
    const isMatch = await admin.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid admin credentials.'
      });
    }

    admin.lastLogin = new Date();
    await admin.save();

    const token = generateAdminToken(admin);
    logger.success(`Admin logged in: ${admin.email}`);

    return res.status(200).json({
      success: true,
      message: 'Admin authentication successful.',
      token,
      admin: {
        id: admin._id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        lastLogin: admin.lastLogin
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Get currently authenticated admin profile
 * @route   GET /api/admin/auth/me
 * @access  Private (Admin)
 */
async function getAdminProfile(req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      admin: req.admin
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Revoke active admin tokens by incrementing tokenVersion
 * @route   POST /api/admin/auth/logout
 * @access  Private (Admin)
 */
async function adminLogout(req, res, next) {
  try {
    if (mongoose.connection.readyState === 1 && req.admin && (req.admin._id || req.admin.id)) {
      await Admin.findByIdAndUpdate(req.admin._id || req.admin.id, { $inc: { tokenVersion: 1 } });
    }
    return res.status(200).json({
      success: true,
      message: 'Admin session logged out and token revoked.'
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  adminLogin,
  adminLogout,
  getAdminProfile,
  seedDefaultAdminIfNeeded
};
