const jwt = require('jsonwebtoken');
const env = require('../config/env');
const db = require('../config/db');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    const token = authHeader.slice(7).trim();
    const payload = jwt.verify(token, env.JWT_SECRET);

    const user = await db.queryOne(
      'SELECT id, full_name, email, phone, role, address, avatar_url, is_active, permissions_json FROM users WHERE id = ?',
      [payload.sub]
    );
    if (!user) {
      return res.status(401).json({ error: 'User account no longer exists.' });
    }
    if (!Number(user.is_active)) {
      return res.status(403).json({ error: 'Your account has been deactivated. Please contact support.' });
    }
    req.user = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      address: user.address,
      avatar_url: user.avatar_url || null,
      is_active: Boolean(user.is_active),
      permissions: user.permissions_json ? JSON.parse(user.permissions_json) : null,
    };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to access this resource.' });
    }
    next();
  };
}

function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return next();
  return authenticate(req, res, (err) => {
    if (err) return next();
    next();
  });
}

module.exports = { authenticate, authorize, optionalAuth };
