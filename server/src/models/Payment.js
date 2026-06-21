import mongoose from 'mongoose';

const PAYMENT_METHODS = ['bank_transfer', 'easypaisa', 'jazzcash', 'cash_deposit'];
const PAYMENT_STATUS = ['pending', 'submitted', 'verified', 'rejected', 'refunded'];

const paymentSchema = new mongoose.Schema(
  {
    listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ad', required: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    packageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'PKR', required: true },
    method: { type: String, enum: PAYMENT_METHODS, required: true },
    transactionRef: { type: String, required: true },
    proofUrl: { type: String },
    screenshotUrl: { type: String },
    senderName: { type: String },
    status: {
      type: String,
      enum: PAYMENT_STATUS,
      default: 'pending',
    },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date },
    rejectionReason: { type: String },
  },
  { timestamps: true }
);

paymentSchema.index({ transactionRef: 1 }, { unique: true, sparse: true });
paymentSchema.index({ listingId: 1 });
paymentSchema.index({ clientId: 1 });
paymentSchema.index({ status: 1 });

export const Payment = mongoose.model('Payment', paymentSchema);
