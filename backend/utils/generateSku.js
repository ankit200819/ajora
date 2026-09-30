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

/**
 * Generates unique Product ID (e.g. PRD-10294)
 */
function generateProductId(prefix = 'PRD') {
  const randomNum = crypto.randomInt(10000, 99999);
  return `${prefix}-${randomNum}`;
}

/**
 * Generates unique SKU (e.g. AJR-NCK-482)
 */
function generateSku(category = 'necklaces') {
  const catKey = String(category).toLowerCase().trim();
  const code = CAT_CODES[catKey] || 'JWEL';
  const randomNum = crypto.randomInt(100, 999);
  return `AJR-${code}-${randomNum}`;
}

module.exports = {
  generateProductId,
  generateSku
};
