const crypto = require('crypto');

// Crockford-style Base32 without ambiguous characters (0/O, 1/I/L)
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Generates an unguessable Order ID.
 * Format: AJR-XXXXXXXXXX (10 chars, 50 bits of cryptographic entropy)
 *
 * @param {string} [prefix='AJR'] - Optional custom prefix
 * @returns {string} Unique Order ID
 */
function generateOrderId(prefix = 'AJR') {
  let code = '';
  for (let i = 0; i < 10; i++) code += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
  return `${prefix}-${code}`;
}

module.exports = generateOrderId;
module.exports.ALPHABET = ALPHABET;
