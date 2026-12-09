const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { verifyAdminToken } = require('../middleware/auth');
const logger = require('../utils/logger');

/**
 * @desc    Upload single or multiple product images (with magic-byte validation)
 * @route   POST /api/upload
 * @access  Private (Admin)
 */
router.post(
  '/',
  verifyAdminToken,
  (req, res, next) => {
    upload.array('images', 5)(req, res, (err) => {
      if (err) return next(err);
      next();
    });
  },
  async (req, res, next) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Please select at least one image file to upload.'
        });
      }

      for (const file of req.files) {
        if (!upload.hasValidImageMagicBytes(file.buffer)) {
          return res.status(400).json({
            success: false,
            message: `Invalid image content in "${file.originalname || 'file'}". Only genuine JPG, PNG, WEBP, or GIF files are permitted.`
          });
        }
      }

      const uploaded = await Promise.all(
        req.files.map((file) => upload.uploadBufferToCloudinary(file.buffer))
      );
      const urls = uploaded.map((u) => u.url);

      logger.success(`Uploaded ${urls.length} product image(s) to Cloudinary.`);

      return res.status(200).json({
        success: true,
        message: 'Images uploaded successfully!',
        urls,
        files: uploaded.map((u) => ({
          filename: u.publicId,
          url: u.url
        }))
      });
    } catch (error) {
      logger.error(`Image upload failed: ${error.message}`);
      next(error);
    }
  }
);

module.exports = router;
