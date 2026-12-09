const mongoose = require('mongoose');
const logger = require('../utils/logger');

/**
 * Connects to MongoDB using the connection string from environment variables.
 * Handles initial connection, reconnection events, and connection errors gracefully.
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: Number(process.env.MONGO_MAX_POOL_SIZE) || 10,
      // Unique and TTL indexes are required for correctness, including in production
      autoIndex: true
    });

    logger.success(`MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    logger.error(`MongoDB Connection Failed: ${error.message}`);
    logger.warn('The server will continue running. Ensure MongoDB is started locally or your MongoDB Atlas IP whitelist is configured.');
  }

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected. Attempting reconnection...');
  });

  mongoose.connection.on('error', (err) => {
    logger.error(`MongoDB connection error: ${err.message}`);
  });
};

module.exports = connectDB;
