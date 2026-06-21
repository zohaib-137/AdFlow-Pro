import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, required: true, enum: ['info', 'warning', 'success', 'error', 'moderation', 'payment', 'status'] },
    title: { type: String, required: true },
    message: { type: String, required: true },
    entityType: { type: String, enum: ['Ad', 'Payment', 'User', 'Category', 'City', 'Package'], required: false },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: false },
    link: { type: String },
    readAt: { type: Date },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, readAt: 1 });
notificationSchema.index({ entityType: 1, entityId: 1 });

export const Notification = mongoose.model('Notification', notificationSchema);
