const crypto = require('crypto');

/**
 * Generates a human-friendly unique Order ID.
 * Format: AJR-XXXXX (e.g., AJR-84920 or AJR-593812)
 *
 * @param {string} [prefix='AJR'] - Optional custom prefix
 * @returns {string} Unique Order ID
 */
function generateOrderId(prefix = 'AJR') {
  // Generate 5 random numeric digits with high entropy
  const randomNum = crypto.randomInt(10000, 99999);
  return `${prefix}-${randomNum}`;
}

module.exports = generateOrderId;
