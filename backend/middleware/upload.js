const cloudinary = require('cloudinary').v2;
const multer = require('multer');

// Configure Cloudinary SDK with credentials from .env
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// File filter (extension + MIME pre-check before reading into memory)
const fileFilter = (req, file, cb) => {
  const allowedExt = /^(jpe?g|png|webp|gif)$/i;
  const allowedMime = /^image\/(jpeg|jpg|png|webp|gif)$/i;
  const ext = allowedExt.test(((file.originalname || '').split('.').pop() || '').toLowerCase());
  const mime = allowedMime.test(file.mimetype || '');
  if (ext && mime) {
    cb(null, true);
  } else {
    const err = new Error('Only raster image files (JPG, PNG, WEBP, GIF) are allowed!');
    err.statusCode = 400;
    cb(err);
  }
};

/**
 * Verifies binary magic bytes for PNG, JPEG, GIF87a/89a, and RIFF WEBP
 */
function hasValidImageMagicBytes(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return false;
  const isPng =
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a;
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const header6 = buf.subarray(0, 6).toString('ascii');
  const isGif = header6 === 'GIF87a' || header6 === 'GIF89a';
  const isWebp =
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP';
  return isPng || isJpeg || isGif || isWebp;
}

/**
 * Streams a verified in-memory image buffer to Cloudinary v2
 */
function uploadBufferToCloudinary(buffer, folder = 'ajora-products') {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
        transformation: [{ quality: 'auto', fetch_format: 'auto' }]
      },
      (err, result) => {
        if (err || !result) {
          return reject(err || new Error('Cloudinary upload returned empty result.'));
        }
        resolve({
          publicId: result.public_id,
          url: result.secure_url
        });
      }
    );
    stream.end(buffer);
  });
}

/**
 * Extracts Cloudinary public_id (scoped strictly to ajora-products/*) from a CDN URL
 */
function extractCloudinaryPublicId(imageUrl) {
  if (typeof imageUrl !== 'string' || !imageUrl.includes('res.cloudinary.com/')) return null;
  const match = imageUrl.match(/\/upload\/(?:v\d+\/)?(ajora-products\/[A-Za-z0-9_-]+)\.[A-Za-z0-9]+$/);
  return match ? match[1] : null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB per file
    files: 5
  },
  fileFilter
});

upload.fileFilter = fileFilter;
upload.cloudinary = cloudinary;
upload.hasValidImageMagicBytes = hasValidImageMagicBytes;
upload.uploadBufferToCloudinary = uploadBufferToCloudinary;
upload.extractCloudinaryPublicId = extractCloudinaryPublicId;

module.exports = upload;
