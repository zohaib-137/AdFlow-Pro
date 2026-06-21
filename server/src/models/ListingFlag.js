import mongoose from 'mongoose';

const FLAG_STATUS = ['open', 'resolved'];

const listingFlagSchema = new mongoose.Schema(
  {
    listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ad', required: true },
    flagType: { type: String, required: true, enum: ['content_violation', 'spam', 'inappropriate', 'duplicate', 'other'] },
    reason: { type: String, required: true },
    status: { type: String, enum: FLAG_STATUS, default: 'open' },
    flaggedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: { type: Date },
    resolutionNote: { type: String },
    internalNotes: { type: String },
  },
  { timestamps: true }
);

listingFlagSchema.index({ listingId: 1, status: 1 });
listingFlagSchema.index({ status: 1 });

export const ListingFlag = mongoose.model('ListingFlag', listingFlagSchema);
