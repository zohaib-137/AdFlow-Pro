import mongoose from 'mongoose';

const systemHealthLogSchema = new mongoose.Schema(
  {
    source: { type: String, required: true },
    responseMs: { type: Number },
    status: { type: String, enum: ['ok', 'degraded', 'error'], default: 'ok' },
    message: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const SystemHealthLog = mongoose.model('SystemHealthLog', systemHealthLogSchema);
