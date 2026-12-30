const clients = new Set();

function addClient(req, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') {
    res.flushHeaders();
  }

  res.write(`data: ${JSON.stringify({ type: 'connected', ts: Date.now() })}\n\n`);
  clients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
      clients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    clients.delete(res);
  });
}

function broadcast(topic, meta = {}) {
  if (clients.size === 0) return;
  const payload = `data: ${JSON.stringify({ type: topic, ts: Date.now(), ...meta })}\n\n`;
  for (const res of clients) {
    try {
      res.write(payload);
    } catch {
      clients.delete(res);
    }
  }
}

function resolveTopicFromPath(path) {
  if (path.startsWith('/api/products')) return 'products';
  if (path.startsWith('/api/orders')) return 'orders';
  if (path.startsWith('/api/agent')) return 'orders';
  if (path.startsWith('/api/admin/orders') || path.startsWith('/api/admin/submissions')) return 'orders';
  if (path.startsWith('/api/admin/users')) return 'users';
  if (path.startsWith('/api/admin/messages') || path.startsWith('/api/contact')) return 'messages';
  if (path.startsWith('/api/admin/settings')) return 'settings';
  if (path.startsWith('/api/shopping-lists')) return 'lists';
  if (path.startsWith('/api/notifications')) return 'notifications';
  return 'general';
}

function liveBroadcastMiddleware(req, res, next) {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.path.startsWith('/api/')) {
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const topic = resolveTopicFromPath(req.path);
        broadcast(topic, { path: req.path, method: req.method });
        if (topic === 'orders' || topic === 'messages') {
          broadcast('notifications');
        }
      }
    });
  }
  next();
}

module.exports = { addClient, broadcast, liveBroadcastMiddleware };
