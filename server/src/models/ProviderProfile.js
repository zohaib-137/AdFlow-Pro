import mongoose from 'mongoose';

const providerProfileSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  display_name: {
    type: String,
    required: true,
    trim: true
  },
  business_name: {
    type: String,
    trim: true
  },
  skills: [{
    type: String,
    trim: true
  }],
  city: {
    type: String,
    trim: true
  },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  completed_orders: {
    type: Number,
    default: 0,
    min: 0
  },
  is_verified: {
    type: Boolean,
    default: false
  },
  bio: {
    type: String,
    maxlength: [1000, 'Bio cannot exceed 1000 characters']
  },
  member_since: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

export default mongoose.model('ProviderProfile', providerProfileSchema);
