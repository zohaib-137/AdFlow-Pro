import mongoose from 'mongoose';

const adStatusHistorySchema = new mongoose.Schema(
  {
    ad: { type: mongoose.Schema.Types.ObjectId, ref: 'Ad', required: true },
    previousStatus: { type: String },
    newStatus: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const AdStatusHistory = mongoose.model('AdStatusHistory', adStatusHistorySchema);
