require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');

const path = require('path');
const connectDB = require('./config/db');
const orderRoutes = require('./routes/orderRoutes');
const productRoutes = require('./routes/productRoutes');
const adminAuthRoutes = require('./routes/adminAuthRoutes');
const adminProductRoutes = require('./routes/adminProductRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const { seedDefaultAdminIfNeeded } = require('./controllers/adminAuthController');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimiter');
const logger = require('./utils/logger');

// Initialize Express app
const app = express();

// Connect to Database & Seed Initial Data
connectDB().then(() => {
  seedDefaultAdminIfNeeded();
});

// Security Middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

// CORS Configuration
const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map(u => u.trim())
  : ['*'];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
  })
);

// Body Parsers with size limits
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Static directory for uploaded product images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// HTTP Request Logger
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Global General Rate Limiter
app.use('/api', apiLimiter);

// Health Check Endpoint (supports both /api/health and /health)
const healthHandler = (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected';
  res.status(200).json({
    success: true,
    message: 'Ajora Collection Backend API is active and running',
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
    database: dbStatus,
    whatsappConfigured: Boolean(
      process.env.META_ACCESS_TOKEN &&
      !process.env.META_ACCESS_TOKEN.includes('YOUR_META') &&
      process.env.WHATSAPP_PHONE_NUMBER_ID &&
      !process.env.WHATSAPP_PHONE_NUMBER_ID.includes('YOUR_PHONE')
    )
  });
};
app.get('/api/health', healthHandler);
app.get('/health', healthHandler);

// API Routes (supports both direct server and Vercel serverless prefixing)
['/api', ''].forEach(prefix => {
  app.use(`${prefix}/products`, productRoutes);
  app.use(`${prefix}/orders`, orderRoutes);
  app.use(`${prefix}/admin/auth`, adminAuthRoutes);
  app.use(`${prefix}/admin/products`, adminProductRoutes);
  app.use(`${prefix}/upload`, uploadRoutes);
});

// Serve static frontend assets (HTML, CSS, JS, Images)
const rootDir = path.join(__dirname, '..');
app.use(express.static(rootDir));

// SPA Fallback: serve index.html for non-API web routes
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(rootDir, 'index.html'));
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
