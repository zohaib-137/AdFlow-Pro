import mongoose from 'mongoose';

const sellerProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    displayName: { type: String, required: true, trim: true },
    businessName: { type: String, trim: true },
    phone: { type: String, trim: true },
    city: { type: mongoose.Schema.Types.ObjectId, ref: 'City' },
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const SellerProfile = mongoose.model('SellerProfile', sellerProfileSchema);
