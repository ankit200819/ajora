const mongoose = require('mongoose');

// Server-verified checkout snapshot so the Razorpay webhook can finalize paid orders if the browser tab dies
const PendingCheckoutSchema = new mongoose.Schema(
  {
    razorpayOrderId: { type: String, required: true, unique: true, trim: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
    createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 } // auto-delete after 24h
  },
  { minimize: false }
);

module.exports = mongoose.model('PendingCheckout', PendingCheckoutSchema);
