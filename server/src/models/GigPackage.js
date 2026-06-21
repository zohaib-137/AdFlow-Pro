import mongoose from 'mongoose';
import { PACKAGE_NAMES } from '../config/constants.js';

const gigPackageSchema = new mongoose.Schema({
  gig_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Gig',
    required: true
  },
  name: {
    type: String,
    enum: PACKAGE_NAMES,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: [5, 'Price must be at least $5'],
    max: [10000, 'Price cannot exceed $10,000']
  },
  delivery_days: {
    type: Number,
    required: true,
    min: [1, 'Delivery must be at least 1 day'],
    max: [90, 'Delivery cannot exceed 90 days']
  },
  revisions: {
    type: Number,
    required: true,
    min: 0
  },
  features: [{
    type: String,
    trim: true
  }]
}, {
  timestamps: true
});

gigPackageSchema.index({ gig_id: 1, name: 1 }, { unique: true });

export default mongoose.model('GigPackage', gigPackageSchema);
