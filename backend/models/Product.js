const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema(
  {
    productId: {
      type: String,
      required: [true, 'Product ID is required'],
      unique: true,
      index: true,
      trim: true
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [150, 'Product name cannot exceed 150 characters']
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Description cannot exceed 2000 characters']
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      lowercase: true,
      index: true
    },
    brand: {
      type: String,
      default: 'Ajora Collection',
      trim: true
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative']
    },
    discountPrice: {
      type: Number,
      default: 0,
      min: [0, 'Discount price cannot be negative'],
      validate: {
        validator: function (v) {
          return !v || v < this.price;
        },
        message: 'Discount price must be lower than the regular price.'
      }
    },
    stock: {
      type: Number,
      required: [true, 'Stock count is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) =>
          Array.isArray(arr) &&
          arr.length <= 10 &&
          arr.every((u) => typeof u === 'string' && u.length <= 500 && /^(https:\/\/|\/?images\/)/i.test(u)),
        message: 'Up to 10 images allowed, each must be an https:// URL or images/ path.'
      }
    },
    sizes: {
      type: [String],
      default: ['Free Size'],
      validate: [(arr) => !Array.isArray(arr) || arr.length <= 20, 'Up to 20 sizes allowed.']
    },
    colors: {
      type: [String],
      default: ['Gold'],
      validate: [(arr) => !Array.isArray(arr) || arr.length <= 20, 'Up to 20 colors allowed.']
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true
    },
    rating: {
      type: Number,
      default: 4.8,
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5']
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: [0, 'Review count cannot be negative']
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive', 'out_of_stock'],
      default: 'Active',
      index: true
    },
    badge: {
      type: String,
      enum: ['Bestseller', 'New', 'Trending', null],
      default: null
    },
    jewel: {
      type: String,
      trim: true,
      default: 'necklace'
    },
    has3D: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual for calculating active selling price
ProductSchema.virtual('sellingPrice').get(function () {
  return this.discountPrice > 0 && this.discountPrice < this.price
    ? this.discountPrice
    : this.price;
});

// Automatic stock status synchronization before save
ProductSchema.pre('save', async function () {
  if (this.stock <= 0 && this.status !== 'Inactive') {
    this.status = 'out_of_stock';
  } else if (this.stock > 0 && this.status === 'out_of_stock') {
    this.status = 'Active';
  }
});

// Compound indexes for fast admin querying & storefront filtering
ProductSchema.index({ category: 1, status: 1 });
ProductSchema.index({ name: 'text', description: 'text', sku: 'text' });

module.exports = mongoose.model('Product', ProductSchema);
