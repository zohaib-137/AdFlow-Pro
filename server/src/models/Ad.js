import mongoose from 'mongoose';

import { AD_STATUS } from '../constants/roles.js';



const adSchema = new mongoose.Schema(

  {

    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    package: { type: mongoose.Schema.Types.ObjectId, ref: 'Package' },

    title: { type: String, required: true, trim: true },

    slug: { type: String, required: true, unique: true },

    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },

    city: { type: mongoose.Schema.Types.ObjectId, ref: 'City', required: true },

    description: { type: String, required: true },

    status: {

      type: String,

      enum: Object.values(AD_STATUS),

      default: AD_STATUS.DRAFT,

    },

    publishAt: { type: Date },

    expireAt: { type: Date },

    isFeatured: { type: Boolean, default: false },

    rankBoost: { type: Number, default: 0 },

    rankScore: { type: Number, default: 0 },

    moderationNotes: { type: String },

    rejectionReason: { type: String },

    flagged: { type: Boolean, default: false },

  },

  { timestamps: true }

);



adSchema.index({ status: 1, expireAt: 1 });

adSchema.index({ category: 1, city: 1, status: 1 });

adSchema.index({ rankScore: -1, createdAt: -1 });



export const Ad = mongoose.model('Ad', adSchema);

