import mongoose from 'mongoose';
import { GIG_STATUS } from '../config/constants.js';

const gigSchema = new mongoose.Schema({
  provider_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  provider_name: String,
  provider_avatar: String,
  provider_rating: Number,
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    minlength: [10, 'Title must be at least 10 characters'],
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  category_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },
  category_name: String,
  description: {
    type: String,
    required: [true, 'Description is required'],
    minlength: [50, 'Description must be at least 50 characters']
  },
  status: {
    type: String,
    enum: Object.values(GIG_STATUS),
    default: GIG_STATUS.DRAFT
  },
  featured: {
    type: Boolean,
    default: false
  },
  rating_avg: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  review_count: {
    type: Number,
    default: 0,
    min: 0
  },
  starting_price: {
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
  tags: [{
    type: String,
    trim: true
  }],
  thumbnail: {
    type: String,
    required: true
  },
  moderation_note: String
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

gigSchema.index({ status: 1, category_id: 1 });
gigSchema.index({ slug: 1 });

export default mongoose.model('Gig', gigSchema);
