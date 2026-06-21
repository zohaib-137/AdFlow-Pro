import { Router } from 'express';
import { z } from 'zod';
import { Ad } from '../models/Ad.js';
import { AdMedia } from '../models/AdMedia.js';
import { AdStatusHistory } from '../models/AdStatusHistory.js';
import { protect, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { ROLES, AD_STATUS } from '../constants/roles.js';
import { transitionAd } from '../services/adWorkflow.js';

const router = Router();
// Moderator routes accessible by moderator, admin, super_admin
router.use(protect, authorize(ROLES.MODERATOR, ROLES.ADMIN, ROLES.SUPER_ADMIN));

// ─── READ: Review Queue ───────────────────────────────────────────────────────
router.get('/review-queue', asyncHandler(async (req, res) => {
  const { status = 'under_review,submitted' } = req.query;
  const statuses = status.split(',').map((s) => s.trim());
  const validStatuses = [AD_STATUS.SUBMITTED, AD_STATUS.UNDER_REVIEW];
  const filter = { status: { $in: statuses.filter((s) => validStatuses.includes(s)) } };

  const ads = await Ad.find(filter)
    .populate('user', 'name email')
    .populate('category', 'name')
    .populate('city', 'name')
    .sort({ createdAt: 1 });

  const media = await AdMedia.find({ ad: { $in: ads.map((a) => a._id) } }).sort({ sortOrder: 1 });

  res.json({
    queue: ads.map((ad) => ({
      ...ad.toObject(),
      media: media.filter((m) => m.ad.toString() === ad._id.toString()),
    })),
    total: ads.length,
  });
}));

// ─── READ: Single Ad detail ───────────────────────────────────────────────────
router.get('/ads/:id', asyncHandler(async (req, res) => {
  const ad = await Ad.findById(req.params.id)
    .populate('user', 'name email role')
    .populate('category', 'name slug')
    .populate('city', 'name slug')
    .populate('package', 'name price durationDays');
  if (!ad) return res.status(404).json({ message: 'Ad not found' });
  const media = await AdMedia.find({ ad: ad._id }).sort({ sortOrder: 1 });
  const history = await AdStatusHistory.find({ ad: ad._id }).sort({ changedAt: 1 });
  res.json({ ad: { ...ad.toObject(), media }, history });
}));

// ─── READ: All flagged ads ────────────────────────────────────────────────────
router.get('/flagged', asyncHandler(async (req, res) => {
  const ads = await Ad.find({ flagged: true })
    .populate('user', 'name email')
    .populate('category', 'name')
    .sort({ updatedAt: -1 });
  const media = await AdMedia.find({ ad: { $in: ads.map((a) => a._id) } });
  res.json({
    flagged: ads.map((ad) => ({
      ...ad.toObject(),
      media: media.filter((m) => m.ad.toString() === ad._id.toString()),
    })),
  });
}));

// ─── UPDATE: Review an ad (approve / reject / flag / unflag) ────────────────
router.patch('/ads/:id/review', asyncHandler(async (req, res) => {
  const schema = z.object({
    action: z.enum(['approve', 'reject', 'flag', 'unflag']),
    note: z.string().max(500).optional(),
    rejectionReason: z.string().max(500).optional(),
  });
  const { action, note, rejectionReason } = schema.parse(req.body);

  const ad = await Ad.findById(req.params.id);
  if (!ad) return res.status(404).json({ message: 'Ad not found' });

  if (note) ad.moderationNotes = note;

  switch (action) {
    case 'flag':
      ad.flagged = true;
      await ad.save();
      return res.json({ ad, message: 'Ad flagged for review' });

    case 'unflag':
      ad.flagged = false;
      await ad.save();
      return res.json({ ad, message: 'Ad unflagged' });

    case 'reject':
      ad.rejectionReason = rejectionReason || 'Content does not meet platform policy';
      await transitionAd(ad, AD_STATUS.REJECTED, {
        actor: req.user._id,
        note: rejectionReason || 'Policy violation',
      });
      return res.json({ ad, message: 'Ad rejected' });

    case 'approve':
      await transitionAd(ad, AD_STATUS.PAYMENT_PENDING, {
        actor: req.user._id,
        note: note || 'Content approved — awaiting payment',
      });
      return res.json({ ad, message: 'Ad approved — moved to payment pending' });

    default:
      return res.status(400).json({ message: 'Invalid action' });
  }
}));

// ─── UPDATE: Add moderation note only ────────────────────────────────────────
router.patch('/ads/:id/note', asyncHandler(async (req, res) => {
  const { note } = z.object({ note: z.string().min(1).max(1000) }).parse(req.body);
  const ad = await Ad.findByIdAndUpdate(req.params.id, { moderationNotes: note }, { new: true });
  if (!ad) return res.status(404).json({ message: 'Ad not found' });
  res.json({ ad, message: 'Note saved' });
}));

// ─── READ: Moderator stats ────────────────────────────────────────────────────
router.get('/stats', asyncHandler(async (req, res) => {
  const [pending, approved, rejected, flagged] = await Promise.all([
    Ad.countDocuments({ status: { $in: [AD_STATUS.SUBMITTED, AD_STATUS.UNDER_REVIEW] } }),
    Ad.countDocuments({ status: AD_STATUS.PUBLISHED }),
    Ad.countDocuments({ status: AD_STATUS.REJECTED }),
    Ad.countDocuments({ flagged: true }),
  ]);
  res.json({ pending, approved, rejected, flagged });
}));

export default router;
