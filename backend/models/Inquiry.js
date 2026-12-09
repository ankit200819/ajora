const mongoose = require('mongoose');

const InquirySchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['contact', 'newsletter'], required: true, index: true },
    name: { type: String, trim: true, maxlength: 120, default: '' },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    subject: { type: String, trim: true, maxlength: 160, default: '' },
    message: { type: String, trim: true, maxlength: 2000, default: '' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Inquiry', InquirySchema);
