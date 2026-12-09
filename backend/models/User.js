const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const AddressSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    line1: { type: String, required: true, trim: true, maxlength: 200 },
    line2: { type: String, default: '', trim: true, maxlength: 200 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    state: { type: String, required: true, trim: true, maxlength: 100 },
    pin: { type: String, required: true, trim: true, maxlength: 15 },
    phone: { type: String, required: true, trim: true, maxlength: 20 }
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    firstName: { type: String, default: '', trim: true, maxlength: 60 },
    lastName: { type: String, default: '', trim: true, maxlength: 60 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160
    },
    mobile: {
      type: String,
      default: '',
      trim: true,
      maxlength: 20,
      index: true
    },
    birthDate: {
      type: String,
      default: '',
      trim: true,
      maxlength: 20
    },
    newsletter: {
      type: Boolean,
      default: true
    },
    addresses: {
      type: [AddressSchema],
      default: [],
      validate: [
        (arr) => !Array.isArray(arr) || arr.length <= 10,
        'Cannot store more than 10 saved addresses'
      ]
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    otpHash: {
      type: String,
      default: null,
      select: false
    },
    otpExpiresAt: {
      type: Date,
      default: null,
      select: false
    },
    otpAttempts: {
      type: Number,
      default: 0,
      select: false
    },
    tokenVersion: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

UserSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

UserSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
