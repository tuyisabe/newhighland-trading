const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const env = require('../config/env');
const { authenticate } = require('../middleware/auth');
const { upload, resolveUploadedUrl } = require('../middleware/upload');
const { logActivity } = require('../services/notifications');

const router = express.Router();

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

function publicUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    address: user.address || '',
    avatar_url: user.avatar_url || null,
    is_active: Boolean(user.is_active),
    permissions: user.permissions_json ? JSON.parse(user.permissions_json) : null,
  };
}

// POST /api/auth/register — Customer self-registration only
router.post('/register', async (req, res, next) => {
  try {
    const { full_name, email, phone, password, address } = req.body || {};
    if (!full_name || !email || !phone || !password) {
      return res.status(400).json({ error: 'Full name, email, phone, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const existing = await db.queryOne('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const result = await db.execute(
      `INSERT INTO users (full_name, email, phone, password_hash, role, address, is_active)
       VALUES (?, ?, ?, ?, 'CUSTOMER', ?, 1)`,
      [String(full_name).trim(), cleanEmail, String(phone).trim(), passwordHash, String(address || '').trim() || null]
    );

    const user = await db.queryOne(
      'SELECT id, full_name, email, phone, role, address, is_active, permissions_json FROM users WHERE id = ?',
      [result.insertId]
    );

    await logActivity({
      userId: user.id,
      role: 'CUSTOMER',
      action: 'USER_REGISTERED',
      entityType: 'USER',
      entityId: user.id,
      description: `New customer registered: ${user.full_name}`,
    });

    const token = signToken(user);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const user = await db.queryOne(
      'SELECT id, full_name, email, phone, password_hash, role, address, is_active, permissions_json FROM users WHERE email = ?',
      [cleanEmail]
    );
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!Number(user.is_active)) {
      return res.status(403).json({ error: 'Your account has been deactivated. Contact the administrator.' });
    }
    const valid = await bcrypt.compare(String(password), user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/google/config
router.get('/google/config', (req, res) => {
  res.json({
    enabled: Boolean(env.GOOGLE_CLIENT_ID),
    clientId: env.GOOGLE_CLIENT_ID || '',
  });
});

// POST /api/auth/google — Verify Google ID token and sign in or register customer
router.post('/google', async (req, res, next) => {
  try {
    const { credential } = req.body || {};
    if (!credential) {
      return res.status(400).json({ error: 'Google credential token is required.' });
    }
    if (!env.GOOGLE_CLIENT_ID) {
      return res.status(503).json({ error: 'Google Sign-In is not configured on this server (missing GOOGLE_CLIENT_ID).' });
    }

    const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
    const payload = await verifyRes.json();
    if (!verifyRes.ok || !payload.email) {
      return res.status(401).json({ error: 'Invalid or expired Google sign-in token.' });
    }
    if (payload.aud !== env.GOOGLE_CLIENT_ID) {
      return res.status(401).json({ error: 'Google token audience mismatch.' });
    }
    if (payload.email_verified !== true && payload.email_verified !== 'true') {
      return res.status(401).json({ error: 'Please use a verified Google email address.' });
    }

    const cleanEmail = String(payload.email).trim().toLowerCase();
    let user = await db.queryOne(
      'SELECT id, full_name, email, phone, role, address, is_active, permissions_json FROM users WHERE email = ?',
      [cleanEmail]
    );

    if (user) {
      if (!Number(user.is_active)) {
        return res.status(403).json({ error: 'Your account has been deactivated. Contact the administrator.' });
      }
    } else {
      const randomPassword = crypto.randomBytes(24).toString('hex');
      const passwordHash = await bcrypt.hash(randomPassword, 10);
      const displayName = String(payload.name || cleanEmail.split('@')[0]).trim();

      const result = await db.execute(
        `INSERT INTO users (full_name, email, phone, password_hash, role, address, is_active)
         VALUES (?, ?, '', ?, 'CUSTOMER', NULL, 1)`,
        [displayName, cleanEmail, passwordHash]
      );
      user = await db.queryOne(
        'SELECT id, full_name, email, phone, role, address, is_active, permissions_json FROM users WHERE id = ?',
        [result.insertId]
      );

      await logActivity({
        userId: user.id,
        role: 'CUSTOMER',
        action: 'USER_REGISTERED_GOOGLE',
        entityType: 'USER',
        entityId: user.id,
        description: `New customer signed up with Google: ${user.full_name}`,
      });
    }

    const token = signToken(user);
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/auth/profile
router.put('/profile', authenticate, async (req, res, next) => {
  try {
    const { full_name, phone, address } = req.body || {};
    if (!full_name || !phone) {
      return res.status(400).json({ error: 'Full name and phone number are required.' });
    }
    await db.execute(
      'UPDATE users SET full_name = ?, phone = ?, address = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [String(full_name).trim(), String(phone).trim(), String(address || '').trim() || null, req.user.id]
    );
    const user = await db.queryOne(
      'SELECT id, full_name, email, phone, role, address, avatar_url, is_active, permissions_json FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/avatar — Upload profile picture
router.post('/avatar', authenticate, upload.single('avatar'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please select an image file.' });
    }
    const avatarUrl = await resolveUploadedUrl(req.file);
    await db.execute('UPDATE users SET avatar_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [avatarUrl, req.user.id]);
    const user = await db.queryOne(
      'SELECT id, full_name, email, phone, role, address, avatar_url, is_active, permissions_json FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json({ user: publicUser(user), message: 'Profile picture updated!' });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/password
router.put('/password', authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ error: 'Provide your current password and a new password (min 6 characters).' });
    }
    const row = await db.queryOne('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    const valid = await bcrypt.compare(String(currentPassword), row.password_hash);
    if (!valid) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    const hash = await bcrypt.hash(String(newPassword), 10);
    await db.execute('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [hash, req.user.id]);
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
