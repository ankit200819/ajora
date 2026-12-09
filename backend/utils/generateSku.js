const crypto = require('crypto');

const CAT_CODES = {
  necklaces: 'NCK',
  earrings: 'ERG',
  bangles: 'BNG',
  rings: 'RNG',
  bracelets: 'BRC',
  sets: 'SET',
  accessories: 'ACC'
};

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function randomCode(len) {
  let code = '';
  for (let i = 0; i < len; i++) code += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
  return code;
}

/**
 * Generates unique Product ID (e.g. PRD-7KQ2M9XA)
 */
function generateProductId(prefix = 'PRD') {
  return `${prefix}-${randomCode(8)}`;
}

/**
 * Generates unique SKU (e.g. AJR-NCK-4K7Q2M)
 */
function generateSku(category = 'necklaces') {
  const catKey = String(category).toLowerCase().trim();
  const code = CAT_CODES[catKey] || 'JWEL';
  return `AJR-${code}-${randomCode(6)}`;
}

module.exports = {
  generateProductId,
  generateSku
};
