const crypto = require('crypto');
const User = require('../models/User');
const emailService = require('../services/emailService');
const { generateCustomerToken } = require('../middleware/auth');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_OTP_ATTEMPTS = 5;

function hashOtp(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

function generateSecureOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function maskEmail(email) {
  if (!email || typeof email !== 'string') return '';
  return email.replace(/(.{2})(.*)(@.*)/, '$1***$3');
}

function serializeUser(user) {
  return {
    id: user._id,
    firstName: user.firstName || '',
    lastName: user.lastName || '',
    email: user.email,
    mobile: user.mobile || '',
    birthDate: user.birthDate || '',
    newsletter: Boolean(user.newsletter),
    addresses: Array.isArray(user.addresses) ? user.addresses : []
  };
}

async function issueAndSendOtp(user) {
  const otp = generateSecureOtp();
  user.otpHash = hashOtp(otp);
  user.otpExpiresAt = new Date(Date.now() + OTP_TTL_MS);
  user.otpAttempts = 0;
  await user.save();

  const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
  const mailResult = await emailService.sendCustomerOtpEmail({
    email: user.email,
    name: fullName,
    otp
  });

  if (!mailResult.success && process.env.NODE_ENV === 'production') {
    const err = new Error(
      'Email verification delivery is currently unavailable. Please complete your purchase with Guest Checkout.'
    );
    err.statusCode = 503;
    throw err;
  }

  return maskEmail(user.email);
}

/**
 * POST /api/users/auth/signup
 */
async function customerSignup(req, res, next) {
  try {
    const { name, email, mobile, password } = req.body || {};

    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120) {
      return res.status(400).json({ success: false, message: 'Please enter your full name (2–120 characters).' });
    }
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(400).json({ success: false, message: 'Password must be between 8 and 128 characters.' });
    }

    const cleanMobile = mobile ? String(mobile).replace(/[^0-9]/g, '') : '';
    if (!cleanMobile || cleanMobile.length < 10 || cleanMobile.length > 15) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit mobile number.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const parts = name.trim().split(/\s+/);
    const firstName = parts[0] || '';
    const lastName = parts.slice(1).join(' ') || '';

    let user = await User.findOne({ email: cleanEmail }).select('+password +otpHash +otpExpiresAt +otpAttempts');
    if (user && user.isVerified) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists. Please sign in.'
      });
    }

    if (!user) {
      user = new User({
        firstName,
        lastName,
        email: cleanEmail,
        mobile: cleanMobile,
        password
      });
    } else {
      user.firstName = firstName;
      user.lastName = lastName;
      user.mobile = cleanMobile;
      user.password = password;
    }

    const maskedEmail = await issueAndSendOtp(user);

    return res.status(200).json({
      success: true,
      message: `Verification code sent to ${maskedEmail}.`,
      maskedTarget: maskedEmail,
      deliveryMethod: 'email'
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    next(error);
  }
}

/**
 * POST /api/users/auth/login
 */
async function customerLogin(req, res, next) {
  try {
    const { email, mobile, password } = req.body || {};

    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(401).json({ success: false, message: 'Invalid login credentials.' });
    }

    let query = null;
    if (typeof email === 'string' && email.trim()) {
      query = { email: email.trim().toLowerCase() };
    } else if (typeof mobile === 'string' && mobile.trim()) {
      const cleanMobile = mobile.replace(/[^0-9]/g, '');
      if (cleanMobile.length >= 10) query = { mobile: cleanMobile };
    }

    if (!query) {
      return res.status(400).json({ success: false, message: 'Please provide your email or mobile number.' });
    }

    const user = await User.findOne(query).select('+password +otpHash +otpExpiresAt +otpAttempts');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid login credentials.' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid login credentials.' });
    }

    const maskedEmail = await issueAndSendOtp(user);

    return res.status(200).json({
      success: true,
      message: `Verification code sent to ${maskedEmail}.`,
      maskedTarget: maskedEmail,
      deliveryMethod: 'email'
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    next(error);
  }
}

/**
 * POST /api/users/auth/resend-otp
 */
async function resendCustomerOtp(req, res, next) {
  try {
    const { email, mobile } = req.body || {};
    let query = null;
    if (typeof email === 'string' && email.trim()) {
      query = { email: email.trim().toLowerCase() };
    } else if (typeof mobile === 'string' && mobile.trim()) {
      const cleanMobile = mobile.replace(/[^0-9]/g, '');
      if (cleanMobile.length >= 10) query = { mobile: cleanMobile };
    }

    if (!query) {
      return res.status(400).json({ success: false, message: 'Email or mobile number is required.' });
    }

    const user = await User.findOne(query).select('+otpHash +otpExpiresAt +otpAttempts');
    if (!user) {
      // Return generic response to prevent account enumeration
      return res.status(200).json({
        success: true,
        message: 'If the account exists, a new verification code has been sent.'
      });
    }

    const maskedEmail = await issueAndSendOtp(user);
    return res.status(200).json({
      success: true,
      message: `New verification code sent to ${maskedEmail}.`,
      maskedTarget: maskedEmail
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    next(error);
  }
}

/**
 * POST /api/users/auth/verify-otp
 */
async function verifyCustomerOtp(req, res, next) {
  try {
    const { email, mobile, otp } = req.body || {};

    if (typeof otp !== 'string' || !/^\d{6}$/.test(otp.trim())) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 6-digit verification code.' });
    }

    let query = null;
    if (typeof email === 'string' && email.trim()) {
      query = { email: email.trim().toLowerCase() };
    } else if (typeof mobile === 'string' && mobile.trim()) {
      const cleanMobile = mobile.replace(/[^0-9]/g, '');
      if (cleanMobile.length >= 10) query = { mobile: cleanMobile };
    }

    if (!query) {
      return res.status(400).json({ success: false, message: 'Email or mobile identifier is required.' });
    }

    const user = await User.findOne(query).select('+otpHash +otpExpiresAt +otpAttempts');
    if (!user || !user.otpHash || !user.otpExpiresAt) {
      return res.status(401).json({ success: false, message: 'Invalid or expired verification code.' });
    }

    if (user.otpExpiresAt.getTime() < Date.now()) {
      user.otpHash = null;
      user.otpExpiresAt = null;
      user.otpAttempts = 0;
      await user.save();
      return res.status(401).json({ success: false, message: 'Verification code has expired. Please request a new code.' });
    }

    if ((user.otpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
      user.otpHash = null;
      user.otpExpiresAt = null;
      user.otpAttempts = 0;
      await user.save();
      return res.status(429).json({
        success: false,
        message: 'Too many incorrect code attempts. Please request a new verification code.'
      });
    }

    const enteredBuf = Buffer.from(hashOtp(otp.trim()), 'hex');
    const storedBuf = Buffer.from(user.otpHash, 'hex');
    const isValid =
      enteredBuf.length === storedBuf.length && crypto.timingSafeEqual(enteredBuf, storedBuf);

    if (!isValid) {
      user.otpAttempts = (user.otpAttempts || 0) + 1;
      await user.save();
      return res.status(401).json({ success: false, message: 'Invalid verification code. Please try again.' });
    }

    user.isVerified = true;
    user.otpHash = null;
    user.otpExpiresAt = null;
    user.otpAttempts = 0;
    await user.save();

    const token = generateCustomerToken(user);
    return res.status(200).json({
      success: true,
      message: 'Authentication successful.',
      token,
      user: serializeUser(user)
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/users/auth/me
 */
async function getCustomerProfile(req, res) {
  return res.status(200).json({
    success: true,
    user: serializeUser(req.user)
  });
}

/**
 * PUT /api/users/auth/me
 */
async function updateCustomerProfile(req, res, next) {
  try {
    const user = req.user;
    const { firstName, lastName, birthDate, mobile, email, newsletter, addresses } = req.body || {};

    if (typeof firstName === 'string') user.firstName = firstName.trim().slice(0, 60);
    if (typeof lastName === 'string') user.lastName = lastName.trim().slice(0, 60);
    if (typeof birthDate === 'string') user.birthDate = birthDate.trim().slice(0, 20);
    if (typeof mobile === 'string') {
      const cleaned = mobile.replace(/[^0-9]/g, '');
      if (cleaned && (cleaned.length < 10 || cleaned.length > 15)) {
        return res.status(400).json({ success: false, message: 'Phone number must be 10–15 digits.' });
      }
      user.mobile = cleaned;
    }
    if (typeof email === 'string' && email.trim()) {
      const cleanEmail = email.trim().toLowerCase();
      if (!EMAIL_REGEX.test(cleanEmail)) {
        return res.status(400).json({ success: false, message: 'Invalid email address format.' });
      }
      if (cleanEmail !== user.email) {
        const collision = await User.findOne({ email: cleanEmail });
        if (collision) {
          return res.status(409).json({ success: false, message: 'Email is already in use by another account.' });
        }
        user.email = cleanEmail;
      }
    }
    if (typeof newsletter === 'boolean') {
      user.newsletter = newsletter;
    }
    if (Array.isArray(addresses)) {
      if (addresses.length > 10) {
        return res.status(400).json({ success: false, message: 'Maximum 10 saved addresses allowed.' });
      }
      user.addresses = addresses.map((a) => ({
        name: String(a?.name || '').trim().slice(0, 120),
        line1: String(a?.line1 || '').trim().slice(0, 200),
        line2: String(a?.line2 || '').trim().slice(0, 200),
        city: String(a?.city || '').trim().slice(0, 100),
        state: String(a?.state || '').trim().slice(0, 100),
        pin: String(a?.pin || '').trim().slice(0, 15),
        phone: String(a?.phone || '').trim().slice(0, 20)
      }));
    }

    await user.save();
    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: serializeUser(user)
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/users/auth/password
 */
async function updateCustomerPassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || !currentPassword) {
      return res.status(400).json({ success: false, message: 'Current password is required.' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
      return res.status(400).json({ success: false, message: 'New password must be 8–128 characters.' });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user || !(await user.matchPassword(currentPassword))) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    const token = generateCustomerToken(user);
    return res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
      token
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/users/auth/logout
 */
async function customerLogout(req, res, next) {
  try {
    await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
    return res.status(200).json({ success: true, message: 'Signed out successfully.' });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/users/auth/me
 */
async function deleteCustomerAccount(req, res, next) {
  try {
    await User.findByIdAndDelete(req.user._id);
    return res.status(200).json({
      success: true,
      message: 'Your account and saved profile data have been permanently deleted.'
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  customerSignup,
  customerLogin,
  resendCustomerOtp,
  verifyCustomerOtp,
  getCustomerProfile,
  updateCustomerProfile,
  updateCustomerPassword,
  customerLogout,
  deleteCustomerAccount
};
