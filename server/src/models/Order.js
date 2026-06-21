import mongoose from 'mongoose';
import { ORDER_STATUS } from '../config/constants.js';

const orderSchema = new mongoose.Schema({
  client_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  client_name: String,
  provider_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  provider_name: String,
  gig_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Gig',
    required: true
  },
  gig_title: String,
  package_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'GigPackage',
    required: true
  },
  package_name: String,
  status: {
    type: String,
    enum: Object.values(ORDER_STATUS),
    default: ORDER_STATUS.ORDER_PLACED
  },
  requirements: {
    type: String,
    required: [true, 'Requirements are required'],
    minlength: [10, 'Requirements must be at least 10 characters']
  },
  order_date: {
    type: Date,
    default: Date.now
  },
  deadline: {
    type: Date,
    required: true
  },
  completed_at: Date,
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  revision_count: {
    type: Number,
    default: 0,
    min: 0
  },
  deadlineReminderSent: {
    type: Boolean,
    default: false
  },
  deliveredAt: Date,
  completedAt: Date
}, {
  timestamps: true
});

orderSchema.index({ client_id: 1, status: 1 });
orderSchema.index({ provider_id: 1, status: 1 });

export default mongoose.model('Order', orderSchema);
