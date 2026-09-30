const express = require('express');
const router = express.Router();
const { adminLogin, getAdminProfile } = require('../controllers/adminAuthController');
const { verifyAdminToken } = require('../middleware/auth');

// POST /api/admin/auth/login - Admin login
router.post('/login', adminLogin);

// GET /api/admin/auth/me - Current admin profile (Protected)
router.get('/me', verifyAdminToken, getAdminProfile);

module.exports = router;
