const db = require('../config/db');

async function createNotification({ userId, title, message, type = 'ORDER', link = null }) {
  if (!userId) return null;
  const res = await db.execute(
    'INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)',
    [userId, title, message, type, link]
  );
  return res.insertId;
}

async function notifyRole(role, { title, message, type = 'ORDER', link = null }) {
  const users = await db.query('SELECT id FROM users WHERE role = ? AND is_active = 1', [role]);
  for (const u of users) {
    await createNotification({ userId: u.id, title, message, type, link });
  }
}

async function logActivity({ userId = null, role = null, action, entityType = null, entityId = null, description }) {
  await db.execute(
    'INSERT INTO activity_logs (user_id, role, action, entity_type, entity_id, description) VALUES (?, ?, ?, ?, ?, ?)',
    [userId, role, action, entityType, entityId, description]
  );
}

module.exports = { createNotification, notifyRole, logActivity };
