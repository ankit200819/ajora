const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const { generateAdminToken } = require('../middleware/auth');
const logger = require('../utils/logger');

/**
 * Ensures a default admin account exists
 */
async function seedDefaultAdminIfNeeded() {
  if (mongoose.connection.readyState !== 1) return;
  try {
    const adminCount = await Admin.countDocuments();
    if (adminCount === 0) {
      const defaultEmail = (process.env.ADMIN_DEFAULT_EMAIL || 'admin@ajoracollection.com').trim().toLowerCase();
      const defaultPass =
        process.env.ADMIN_DEFAULT_PASSWORD ||
        (process.env.NODE_ENV === 'production' ? null : 'admin123');

      if (!defaultPass) {
        logger.warn('Skipping default admin seed: ADMIN_DEFAULT_PASSWORD is required in production.');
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
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.'
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const isDbConnected = mongoose.connection.readyState === 1;

    let admin = null;
    if (isDbConnected) {
      try {
        admin = await Admin.findOne({ email: cleanEmail });
        if (!admin && (await Admin.countDocuments()) === 0) {
          await seedDefaultAdminIfNeeded();
          admin = await Admin.findOne({ email: cleanEmail });
        }
      } catch (dbErr) {
        logger.warn(`Admin lookup error: ${dbErr.message}`);
      }
    } else if (process.env.NODE_ENV !== 'production') {
      // Dev-only fallback when MongoDB is offline locally
      const defaultEmail = (process.env.ADMIN_DEFAULT_EMAIL || 'admin@ajoracollection.com').trim().toLowerCase();
      const expectedPass = process.env.ADMIN_DEFAULT_PASSWORD || 'admin123';
      if (cleanEmail === defaultEmail && password === expectedPass) {
        const fallbackAdmin = {
          _id: '66e312903810293810293810',
          email: defaultEmail,
          name: 'Store Owner',
          role: 'superadmin',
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

module.exports = {
  adminLogin,
  getAdminProfile,
  seedDefaultAdminIfNeeded
};
