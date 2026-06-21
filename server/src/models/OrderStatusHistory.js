import mongoose from 'mongoose';
import { ORDER_STATUS } from '../config/constants.js';

const orderStatusHistorySchema = new mongoose.Schema({
  order_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true
  },
  previous_status: {
    type: String,
    enum: Object.values(ORDER_STATUS),
    required: true
  },
  new_status: {
    type: String,
    enum: Object.values(ORDER_STATUS),
    required: true
  },
  changed_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  note: String,
  changed_at: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: false
});

orderStatusHistorySchema.index({ order_id: 1, changed_at: -1 });

export default mongoose.model('OrderStatusHistory', orderStatusHistorySchema);
