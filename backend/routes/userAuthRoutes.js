const express = require('express');
const router = express.Router();
const {
  customerSignup,
  customerLogin,
  resendCustomerOtp,
  verifyCustomerOtp,
  getCustomerProfile,
  updateCustomerProfile,
  updateCustomerPassword,
  customerLogout,
  deleteCustomerAccount
} = require('../controllers/userAuthController');
const { verifyCustomerToken } = require('../middleware/auth');
const { customerAuthLimiter } = require('../middleware/rateLimiter');

router.post('/signup', customerAuthLimiter, customerSignup);
router.post('/login', customerAuthLimiter, customerLogin);
router.post('/resend-otp', customerAuthLimiter, resendCustomerOtp);
router.post('/verify-otp', customerAuthLimiter, verifyCustomerOtp);

router.get('/me', verifyCustomerToken, getCustomerProfile);
router.put('/me', verifyCustomerToken, updateCustomerProfile);
router.put('/password', verifyCustomerToken, updateCustomerPassword);
router.post('/logout', verifyCustomerToken, customerLogout);
router.delete('/me', verifyCustomerToken, deleteCustomerAccount);

module.exports = router;
