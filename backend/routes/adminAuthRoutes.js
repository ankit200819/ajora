const express = require('express');
const router = express.Router();
const { adminLogin, adminLogout, getAdminProfile } = require('../controllers/adminAuthController');
const { verifyAdminToken } = require('../middleware/auth');
const { adminLoginLimiter } = require('../middleware/rateLimiter');

// POST /api/admin/auth/login - Admin login (strictly rate-limited on both /api and unprefixed mounts)
router.post('/login', adminLoginLimiter, adminLogin);

// POST /api/admin/auth/logout - Revoke active admin JWTs (Protected)
router.post('/logout', verifyAdminToken, adminLogout);

// GET /api/admin/auth/me - Current admin profile (Protected)
router.get('/me', verifyAdminToken, getAdminProfile);

module.exports = router;
