import mongoose from 'mongoose';

const packageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    slug: { type: String, required: true, unique: true },
    durationDays: { type: Number, required: true },
    homepageVisibility: { type: Boolean, default: false },
    weight: { type: Number, default: 1 },
    isFeaturedEligible: { type: Boolean, default: false },
    refreshRule: { type: String, enum: ['none', 'manual', 'auto'], default: 'none' },
    refreshIntervalDays: { type: Number, default: 0 },
    price: { type: Number, required: true },
    description: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Package = mongoose.model('Package', packageSchema);
