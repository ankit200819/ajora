const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { verifyAdminToken } = require('../middleware/auth');
const logger = require('../utils/logger');

/**
 * @desc    Upload single or multiple product images
 * @route   POST /api/upload
 * @access  Private (Admin)
 */
router.post('/', verifyAdminToken, upload.array('images', 5), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one image file to upload.'
      });
    }

    const urls = req.files.map(file => file.path); // file.path = Cloudinary secure_url

    logger.success(`Uploaded ${urls.length} product image(s) to Cloudinary.`);

    return res.status(200).json({
      success: true,
      message: 'Images uploaded successfully!',
      urls,
      files: req.files.map(f => ({
        filename: f.filename,   // Cloudinary public_id
        url: f.path             // Cloudinary secure CDN URL
      }))
    });
  } catch (error) {
    logger.error(`Image upload failed: ${error.message}`);
    return res.status(500).json({
      success: false,
      message: error.message || 'Image upload failed.'
    });
  }
});

module.exports = router;
