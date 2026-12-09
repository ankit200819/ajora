/**
 * Centralized logging utility with formatted timestamps, log levels,
 * and automatic credential masking to prevent token/secret leakage.
 */

const SENSITIVE_KEYS = [
  'token',
  'access_token',
  'password',
  'secret',
  'authorization',
  'smtp_pass',
  'meta_access_token'
];

/**
 * Recursively masks sensitive fields in objects before logging
 */
function sanitize(data, seen = new WeakSet()) {
  if (!data) return data;
  if (typeof data === 'string') {
    // If data looks like a bearer token, mask it
    if (data.startsWith('Bearer ') || data.length > 50 && data.includes('EAA')) {
      return data.substring(0, 10) + '...[MASKED]';
    }
    return data;
  }
  if (typeof data === 'object') {
    if (seen.has(data)) return '[Circular]';
    seen.add(data);
  }
  if (Array.isArray(data)) {
    return data.map(item => sanitize(item, seen));
  }
  if (typeof data === 'object') {
    const clean = {};
    for (const [key, value] of Object.entries(data)) {
      const lower = key.toLowerCase();
      if (SENSITIVE_KEYS.some(k => lower.includes(k))) {
        clean[key] = '***[REDACTED]***';
      } else {
        clean[key] = sanitize(value, seen);
      }
    }
    return clean;
  }
  return data;
}

function timestamp() {
  return new Date().toISOString().replace('T', ' ').substring(0, 19);
}

const logger = {
  info: (msg, meta) => {
    console.log(`\x1b[36m[${timestamp()}] [INFO]\x1b[0m ${msg}`, meta ? sanitize(meta) : '');
  },
  success: (msg, meta) => {
    console.log(`\x1b[32m[${timestamp()}] [SUCCESS]\x1b[0m ${msg}`, meta ? sanitize(meta) : '');
  },
  warn: (msg, meta) => {
    console.warn(`\x1b[33m[${timestamp()}] [WARN]\x1b[0m ${msg}`, meta ? sanitize(meta) : '');
  },
  error: (msg, meta) => {
    console.error(`\x1b[31m[${timestamp()}] [ERROR]\x1b[0m ${msg}`, meta ? sanitize(meta) : '');
  }
};

module.exports = logger;
