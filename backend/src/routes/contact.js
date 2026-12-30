const express = require('express');
const db = require('../config/db');
const { notifyRole } = require('../services/notifications');

const router = express.Router();

// POST /api/contact
router.post('/', async (req, res, next) => {
  try {
    const { name, email, phone = '', subject, message } = req.body || {};
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ error: 'Name, email, subject, and message are required.' });
    }
    const ins = await db.execute(
      'INSERT INTO contact_messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)',
      [String(name).trim(), String(email).trim(), String(phone).trim() || null, String(subject).trim(), String(message).trim()]
    );
    await notifyRole('ADMIN', {
      title: `New Contact Message: ${String(subject).trim()}`,
      message: `From ${String(name).trim()} (${String(email).trim()})`,
      type: 'MESSAGE',
      link: '/admin/messages',
    });
    res.status(201).json({
      id: ins.insertId,
      message: 'Thank you for reaching out! Our team will respond shortly.',
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
