import mongoose from 'mongoose';

const adMediaSchema = new mongoose.Schema(
  {
    ad: { type: mongoose.Schema.Types.ObjectId, ref: 'Ad', required: true },
    sourceType: { type: String, enum: ['image', 'youtube', 'github_raw', 'cdn'], required: true },
    originalUrl: { type: String, required: true },
    thumbnailUrl: { type: String },
    validationStatus: {
      type: String,
      enum: ['pending', 'valid', 'invalid'],
      default: 'pending',
    },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const AdMedia = mongoose.model('AdMedia', adMediaSchema);
