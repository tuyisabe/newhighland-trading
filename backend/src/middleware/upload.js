const fs = require('fs');
const path = require('path');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const env = require('../config/env');

const uploadsDir = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const useCloudinary = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
);

if (useCloudinary) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const safeBase = path.basename(file.originalname || 'img', ext).replace(/[^a-z0-9]/gi, '-').slice(0, 32);
    cb(null, `${Date.now()}-${safeBase}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype || !file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed.'));
    }
    cb(null, true);
  },
});

async function resolveUploadedUrl(file) {
  if (!file) return null;
  if (useCloudinary) {
    try {
      const result = await cloudinary.uploader.upload(file.path, {
        folder: 'newhighland',
      });
      fs.unlink(file.path, () => {});
      return result.secure_url;
    } catch (err) {
      console.warn('[Upload] Cloudinary upload failed, falling back to local file:', err.message);
    }
  }
  return `/uploads/${file.filename}`;
}

module.exports = { upload, resolveUploadedUrl, uploadsDir };
