const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const { initializeDatabase } = require('./config/initDb');
const db = require('./config/db');
const { uploadsDir } = require('./middleware/upload');
const { addClient, liveBroadcastMiddleware } = require('./services/liveEvents');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const shoppingListRoutes = require('./routes/shoppingLists');
const orderRoutes = require('./routes/orders');
const agentRoutes = require('./routes/agent');
const adminRoutes = require('./routes/admin');
const notificationRoutes = require('./routes/notifications');
const contactRoutes = require('./routes/contact');

const app = express();
app.set('trust proxy', 1);

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
}));
app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(liveBroadcastMiddleware);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/uploads', express.static(uploadsDir));

app.get('/api/events', addClient);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    company: 'Newhighland Service & Trading',
    database: db.getClient(),
    whatsappConfigured: env.WHATSAPP_API_ENABLED && Boolean(env.WHATSAPP_PHONE_NUMBER_ID && env.WHATSAPP_ACCESS_TOKEN),
  });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/shopping-lists', shoppingListRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/contact', contactRoutes);

const frontendDist = path.resolve(__dirname, '../../frontend/dist');
app.use(express.static(frontendDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
  const indexFile = path.join(frontendDist, 'index.html');
  if (fs.existsSync(indexFile)) {
    return res.sendFile(indexFile);
  }
  return next();
});

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  console.error('[API Error]', err);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Image size must be 5 MB or less.' });
  }
  res.status(err.status || 500).json({
    error: err.message || 'An unexpected server error occurred.',
  });
});

async function start() {
  try {
    await initializeDatabase();
    app.listen(env.PORT, () => {
      console.log(`[Server] Newhighland Service & Trading API running on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('[Server] Failed to start:', err);
    process.exit(1);
  }
}

start();
