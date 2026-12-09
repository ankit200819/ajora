/**
 * Recursively strips keys starting with '$' or containing '.' to prevent
 * MongoDB / NoSQL operator injection across req.body, req.query, and req.params.
 */
function stripMongoOperators(target, seen = new WeakSet()) {
  if (!target || typeof target !== 'object') return target;
  if (Buffer.isBuffer(target) || target instanceof Date) return target;
  if (seen.has(target)) return target;
  seen.add(target);

  if (Array.isArray(target)) {
    for (let i = 0; i < target.length; i++) {
      stripMongoOperators(target[i], seen);
    }
    return target;
  }

  for (const key of Object.keys(target)) {
    if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
      delete target[key];
    } else {
      stripMongoOperators(target[key], seen);
    }
  }
  return target;
}

function sanitizeMongoInput(req, _res, next) {
  if (req.body && typeof req.body === 'object') stripMongoOperators(req.body);
  if (req.query && typeof req.query === 'object') stripMongoOperators(req.query);
  if (req.params && typeof req.params === 'object') stripMongoOperators(req.params);
  next();
}

module.exports = {
  stripMongoOperators,
  sanitizeMongoInput
};
