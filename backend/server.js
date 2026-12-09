const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');

const connectDB = require('./config/db');
const orderRoutes = require('./routes/orderRoutes');
const productRoutes = require('./routes/productRoutes');
const adminAuthRoutes = require('./routes/adminAuthRoutes');
const adminProductRoutes = require('./routes/adminProductRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const userAuthRoutes = require('./routes/userAuthRoutes');
const inquiryRoutes = require('./routes/inquiryRoutes');
const { sanitizeMongoInput } = require('./middleware/sanitizeMongo');
const { isAdminAuthenticated } = require('./middleware/auth');
const { seedDefaultAdminIfNeeded } = require('./controllers/adminAuthController');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimiter');
const { isRazorpayConfigured } = require('./services/razorpayService');
const logger = require('./utils/logger');

// Initialize Express app
const app = express();
app.set('trust proxy', 1);

// Connect to Database & Seed Initial Data
let dbReadyPromise = connectDB().then(() => seedDefaultAdminIfNeeded());

// Ensure MongoDB connection is ready before handling serverless requests
app.use(async (req, res, next) => {
  if (!process.env.VERCEL || mongoose.connection.readyState === 1) {
    return next();
  }
  try {
    await dbReadyPromise;
    if (mongoose.connection.readyState !== 1) {
      dbReadyPromise = connectDB().then(() => seedDefaultAdminIfNeeded());
      await dbReadyPromise;
    }
    next();
  } catch (err) {
    next(err);
  }
});

// Security Middleware with a tailored Content-Security-Policy
// shortcut: 'unsafe-inline' scripts kept because index.html relies on inline onclick handlers; remove after moving to addEventListener
const isProd = process.env.NODE_ENV === 'production';
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://checkout.razorpay.com', 'https://unpkg.com'],
        scriptSrcAttr: ["'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com', 'https://*.razorpay.com'],
        connectSrc: ["'self'", 'https://api.razorpay.com', 'https://lumberjack.razorpay.com', 'https://unpkg.com'],
        frameSrc: ['https://api.razorpay.com', 'https://checkout.razorpay.com'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: isProd ? [] : null
      }
    }
  })
);

// CORS Configuration (never fall back to '*' in production)
const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map(u => u.trim()).filter(Boolean)
  : (isProd ? [] : ['*']);

function corsOriginCheck(origin, callback) {
  if (!origin || allowedOrigins.includes(origin) || (!isProd && allowedOrigins.includes('*'))) {
    return callback(null, true);
  }
  if (isProd) {
    return callback(null, false);
  }
  return callback(null, true);
}

app.use(
  cors({
    origin: corsOriginCheck,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
  })
);

// Body Parsers with size limits (raw body kept strictly on Razorpay webhook for HMAC verification)
app.use(
  ['/api/orders/razorpay-webhook', '/orders/razorpay-webhook'],
  express.raw({ type: '*/*', limit: '200kb' }),
  (req, _res, next) => {
    if (Buffer.isBuffer(req.body)) {
      req.rawBody = req.body;
      try {
        req.body = JSON.parse(req.body.toString('utf8'));
      } catch (_) {
        req.body = {};
      }
    }
    next();
  }
);
app.use(express.json({ limit: '200kb' }));
app.use(express.urlencoded({ extended: true, limit: '200kb' }));

// Strip $-operators / dotted keys from all user input (NoSQL injection guard)
app.use(sanitizeMongoInput);
// HTTP Request Logger
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Global General Rate Limiter
app.use('/api', apiLimiter);

// Health Check Endpoint (minimal publicly; integration diagnostics for admins only)
const healthHandler = async (req, res) => {
  const body = { success: true, status: 'ok', timestamp: new Date().toISOString() };
  if (await isAdminAuthenticated(req)) {
    Object.assign(body, {
      uptime: `${Math.floor(process.uptime())}s`,
      database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
      razorpayConfigured: isRazorpayConfigured(),
      whatsappConfigured: Boolean(
        process.env.META_ACCESS_TOKEN &&
        !process.env.META_ACCESS_TOKEN.includes('YOUR_META') &&
        process.env.WHATSAPP_PHONE_NUMBER_ID &&
        !process.env.WHATSAPP_PHONE_NUMBER_ID.includes('YOUR_PHONE')
      )
    });
  }
  res.status(200).json(body);
};
app.get('/api/health', healthHandler);
app.get('/health', healthHandler);

// API Routes (supports both direct server and Vercel serverless prefixing; apiLimiter enforced on both prefixes)
['/api', ''].forEach(prefix => {
  app.use(`${prefix}/products`, apiLimiter, productRoutes);
  app.use(`${prefix}/orders`, apiLimiter, orderRoutes);
  app.use(`${prefix}/admin/auth`, apiLimiter, adminAuthRoutes);
  app.use(`${prefix}/admin/products`, apiLimiter, adminProductRoutes);
  app.use(`${prefix}/upload`, apiLimiter, uploadRoutes);
  app.use(`${prefix}/users/auth`, apiLimiter, userAuthRoutes);
  app.use(`${prefix}/inquiries`, apiLimiter, inquiryRoutes);
});

// Serve static frontend assets explicitly from /frontend (never expose repo root, /backend, or dotfiles)
const frontendDir = path.join(__dirname, '..', 'frontend');
app.use('/css', express.static(path.join(frontendDir, 'css')));
app.use('/js', express.static(path.join(frontendDir, 'js')));
app.use('/images', express.static(path.join(frontendDir, 'images')));
app.get(['/', '/index.html'], (req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

// SPA Fallback: serve frontend/index.html only for non-API, non-file web routes
app.get('*', (req, res, next) => {
  if (
    req.path.startsWith('/api') ||
    req.path.startsWith('/backend') ||
    req.path.startsWith('/.') ||
    path.extname(req.path)
  ) {
    return next();
  }
  res.sendFile(path.join(frontendDir, 'index.html'));
});

// Fallback & Error Handlers
app.use(notFoundHandler);
app.use(errorHandler);

// Start Server (only when run directly, not in Vercel serverless)
if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  const server = app.listen(PORT, () => {
    logger.success(`🚀 Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    logger.info(`Health check available at: http://localhost:${PORT}/api/health`);
  });

  // Graceful Shutdown Handlers
  process.on('unhandledRejection', (err) => {
    logger.error(`Unhandled Rejection: ${err.message}`);
  });

  process.on('uncaughtException', (err) => {
    logger.error(`Uncaught Exception: ${err.message}`);
    process.exit(1);
  });

  process.on('SIGTERM', () => {
    logger.info('SIGTERM received. Shutting down gracefully...');
    server.close(() => {
      mongoose.connection.close(false, () => {
        logger.info('MongoDB connection closed.');
        process.exit(0);
      });
    });
  });
}

module.exports = app;
