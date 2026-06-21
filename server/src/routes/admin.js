import { Router } from 'express';
import { z } from 'zod';
import slugify from 'slugify';
import { Ad } from '../models/Ad.js';
import { Payment } from '../models/Payment.js';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { City } from '../models/City.js';
import { Package } from '../models/Package.js';
import { AuditLog } from '../models/AuditLog.js';
import { Notification } from '../models/Notification.js';
import { SystemHealthLog } from '../models/SystemHealthLog.js';
import { protect, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { ROLES, AD_STATUS } from '../constants/roles.js';
import { transitionAd } from '../services/adWorkflow.js';
import { computeRankScore } from '../services/rankService.js';
import { logAudit } from '../services/auditService.js';

const router = Router();
// All admin routes require at minimum admin role
router.use(protect, authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN));

// ─── PAYMENT QUEUE ──────────────────────────────────────────────────────────
// GET  /api/admin/payment-queue   — list pending payments
router.get('/payment-queue', asyncHandler(async (req, res) => {
  const payments = await Payment.find({ status: 'pending' })
    .populate('listingId', 'title slug status')
    .populate('clientId', 'name email')
    .populate('packageId', 'name price')
    .sort({ createdAt: 1 });

  // Normalize to legacy shape expected by the client (ad, user)
  const normalized = payments.map(p => {
    const obj = p.toObject({ virtuals: false });
    obj.ad = obj.listingId;
    obj.user = obj.clientId;
    return obj;
  });
  res.json({ payments: normalized });
}));

// PATCH /api/admin/payments/:id/verify — verify or reject a payment
router.patch('/payments/:id/verify', asyncHandler(async (req, res) => {
  const schema = z.object({
    action: z.enum(['verify', 'reject']),
    rejectionReason: z.string().optional(),
  });
  const { action, rejectionReason } = schema.parse(req.body);

  const payment = await Payment.findById(req.params.id).populate('listingId').populate('packageId');
  if (!payment) return res.status(404).json({ message: 'Payment not found' });

  if (action === 'reject') {
    payment.status = 'rejected';
    payment.rejectionReason = rejectionReason || 'Invalid payment proof';
    await payment.save();
    await transitionAd(payment.listingId, AD_STATUS.REJECTED, { actor: req.user._id, note: rejectionReason });
    await logAudit({ actor: req.user._id, actionType: 'payment_rejected', targetType: 'Payment', targetId: payment._id });
    const resp = payment.toObject(); resp.ad = resp.listingId; resp.user = resp.clientId; return res.json(resp);
  }

  payment.status = 'verified';
  payment.verifiedBy = req.user._id;
  payment.verifiedAt = new Date();
  await payment.save();

  const ad = payment.listingId;
  ad.package = payment.packageId?._id || payment.packageId;
    await transitionAd(ad, AD_STATUS.PAYMENT_VERIFIED, {
    actor: req.user._id,
    note: 'Payment verified by admin',
    pkg: payment.packageId,
  });
  await logAudit({ actor: req.user._id, actionType: 'payment_verified', targetType: 'Payment', targetId: payment._id });
  const resp = payment.toObject(); resp.ad = resp.listingId; resp.user = resp.clientId; resp.package = resp.packageId; res.json(resp);
}));

// ─── AD PUBLISHING ───────────────────────────────────────────────────────────
// PATCH /api/admin/ads/:id/publish — publish / schedule / feature an ad
router.patch('/ads/:id/publish', asyncHandler(async (req, res) => {
  const schema = z.object({
    action: z.enum(['publish', 'schedule', 'feature', 'unfeature']),
    publishAt: z.string().datetime().optional(),
    isFeatured: z.boolean().optional(),
    rankBoost: z.number().min(0).max(100).optional(),
  });
  const body = schema.parse(req.body);

  const ad = await Ad.findById(req.params.id).populate('package');
  if (!ad) return res.status(404).json({ message: 'Ad not found' });

  if (body.action !== 'feature' && body.action !== 'unfeature') {
    const verifiedPayment = await Payment.findOne({ listingId: ad._id, status: 'verified' });
    if (!verifiedPayment) return res.status(400).json({ message: 'Verified payment required before publishing' });
  }

  if (body.isFeatured !== undefined) ad.isFeatured = body.isFeatured;
  if (body.rankBoost !== undefined) ad.rankBoost = body.rankBoost;

  if (body.action === 'schedule' && body.publishAt) {
    ad.publishAt = new Date(body.publishAt);
    if (ad.package) ad.expireAt = new Date(new Date(body.publishAt).getTime() + ad.package.durationDays * 86400000);
    await transitionAd(ad, AD_STATUS.SCHEDULED, { actor: req.user._id, note: `Scheduled for ${body.publishAt}` });
    return res.json(ad);
  }

  if (body.action === 'publish') {
    ad.publishAt = new Date();
    if (ad.package) {
      ad.expireAt = new Date(Date.now() + ad.package.durationDays * 86400000);
      ad.rankScore = computeRankScore(ad, ad.package);
    }
    await transitionAd(ad, AD_STATUS.PUBLISHED, { actor: req.user._id, pkg: ad.package });
    await logAudit({ actor: req.user._id, actionType: 'ad_published', targetType: 'Ad', targetId: ad._id });
    return res.json(ad);
  }

  if (body.action === 'feature' || body.action === 'unfeature') {
    ad.isFeatured = body.action === 'feature';
    ad.rankScore = computeRankScore(ad, ad.package);
    await ad.save();
    await logAudit({ actor: req.user._id, actionType: body.action, targetType: 'Ad', targetId: ad._id });
  }

  res.json(ad);
}));

// GET  /api/admin/ads     — all ads with status filter
router.get('/ads', asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = status ? { status } : {};
  const skip = (Number(page) - 1) * Number(limit);
  const [ads, total] = await Promise.all([
    Ad.find(filter)
      .populate('user', 'name email')
      .populate('category', 'name')
      .populate('city', 'name')
      .populate('package', 'name price')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Ad.countDocuments(filter),
  ]);
  res.json({ ads, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / limit) } });
}));

// DELETE /api/admin/ads/:id — hard-delete (super_admin only enforced at frontend; here admin can also archive)
router.delete('/ads/:id', asyncHandler(async (req, res) => {
  const ad = await Ad.findById(req.params.id);
  if (!ad) return res.status(404).json({ message: 'Ad not found' });
  await transitionAd(ad, AD_STATUS.ARCHIVED, { actor: req.user._id, note: 'Archived by admin' });
  await logAudit({ actor: req.user._id, actionType: 'ad_archived', targetType: 'Ad', targetId: ad._id });
  res.json({ message: 'Ad archived' });
}));

// ─── ANALYTICS ────────────────────────────────────────────────────────────────
router.get('/analytics/summary', asyncHandler(async (req, res) => {
  const [
    totalAds, activeAds, pendingReviews, expiredAds,
    verifiedPayments, paymentsByPackage,
    statusCounts, categoryBreakdown, cityBreakdown, recentHealth,
  ] = await Promise.all([
    Ad.countDocuments(),
    Ad.countDocuments({ status: AD_STATUS.PUBLISHED, expireAt: { $gt: new Date() } }),
    Ad.countDocuments({ status: { $in: [AD_STATUS.SUBMITTED, AD_STATUS.UNDER_REVIEW] } }),
    Ad.countDocuments({ status: AD_STATUS.EXPIRED }),
    Payment.countDocuments({ status: 'verified' }),
    Payment.aggregate([
      { $match: { status: 'verified' } },
      { $group: { _id: '$package', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $lookup: { from: 'packages', localField: '_id', foreignField: '_id', as: 'pkg' } },
      { $unwind: { path: '$pkg', preserveNullAndEmptyArrays: true } },
      { $project: { packageName: { $ifNull: ['$pkg.name', 'Unknown'] }, total: 1, count: 1 } },
    ]),
    Ad.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Ad.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'cat' } },
      { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
      { $project: { name: { $ifNull: ['$cat.name', 'Uncategorized'] }, count: 1 } },
    ]),
    Ad.aggregate([
      { $group: { _id: '$city', count: { $sum: 1 } } },
      { $lookup: { from: 'cities', localField: '_id', foreignField: '_id', as: 'city' } },
      { $unwind: { path: '$city', preserveNullAndEmptyArrays: true } },
      { $project: { name: { $ifNull: ['$city.name', 'Unknown'] }, count: 1 } },
    ]),
    SystemHealthLog.find().sort({ createdAt: -1 }).limit(10),
  ]);

  const approved = statusCounts.find((s) => s._id === AD_STATUS.PUBLISHED)?.count || 0;
  const rejected = statusCounts.find((s) => s._id === AD_STATUS.REJECTED)?.count || 0;
  const moderationTotal = approved + rejected;

  res.json({
    listings: { totalAds, activeAds, pendingReviews, expiredAds },
    revenue: {
      verifiedPayments,
      byPackage: paymentsByPackage,
      monthlyTotal: paymentsByPackage.reduce((s, p) => s + p.total, 0),
    },
    moderation: {
      approvalRate: moderationTotal ? +((approved / moderationTotal) * 100).toFixed(1) : 0,
      rejectionRate: moderationTotal ? +((rejected / moderationTotal) * 100).toFixed(1) : 0,
      flaggedAds: await Ad.countDocuments({ flagged: true }),
    },
    taxonomy: { byCategory: categoryBreakdown, byCity: cityBreakdown },
    operations: { statusBreakdown: statusCounts, healthLogs: recentHealth },
  });
}));

// ─── USER MANAGEMENT ─────────────────────────────────────────────────────────
// GET  /api/admin/users
router.get('/users', asyncHandler(async (req, res) => {
  const { role, status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  const skip = (Number(page) - 1) * Number(limit);
  const [users, total] = await Promise.all([
    User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    User.countDocuments(filter),
  ]);
  res.json({ users, pagination: { page: Number(page), limit: Number(limit), total } });
}));

// PATCH /api/admin/users/:id — change role or status
router.patch('/users/:id', asyncHandler(async (req, res) => {
  const schema = z.object({
    role: z.enum(Object.values(ROLES)).optional(),
    status: z.enum(['active', 'suspended']).optional(),
  });
  const updates = schema.parse(req.body);

  // Prevent non-super_admin from creating super_admins
  if (updates.role === ROLES.SUPER_ADMIN && req.user.role !== ROLES.SUPER_ADMIN) {
    return res.status(403).json({ message: 'Only super_admin can promote to super_admin' });
  }
  // Prevent editing your own account via this route
  if (req.params.id === req.user._id.toString()) {
    return res.status(400).json({ message: 'Cannot modify your own account via this endpoint' });
  }

  const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select('-password');
  if (!user) return res.status(404).json({ message: 'User not found' });

  await logAudit({
    actor: req.user._id,
    actionType: 'user_updated',
    targetType: 'User',
    targetId: user._id,
    newValue: updates,
  });
  res.json(user);
}));

// DELETE /api/admin/users/:id — suspend (soft delete)
router.delete('/users/:id', asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    return res.status(400).json({ message: 'Cannot suspend yourself' });
  }
  const user = await User.findByIdAndUpdate(req.params.id, { status: 'suspended' }, { new: true }).select('-password');
  if (!user) return res.status(404).json({ message: 'User not found' });
  await logAudit({ actor: req.user._id, actionType: 'user_suspended', targetType: 'User', targetId: user._id });
  res.json({ message: 'User suspended', user });
}));

// ─── CATEGORIES CRUD ─────────────────────────────────────────────────────────
router.get('/categories', asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ name: 1 });
  res.json(categories);
}));

router.post('/categories', asyncHandler(async (req, res) => {
  const { name } = z.object({ name: z.string().min(2) }).parse(req.body);
  const cat = await Category.create({ name, slug: slugify(name, { lower: true, strict: true }) });
  res.status(201).json(cat);
}));

router.patch('/categories/:id', asyncHandler(async (req, res) => {
  const { name, isActive } = req.body;
  const updates = {};
  if (name) { updates.name = name; updates.slug = slugify(name, { lower: true, strict: true }); }
  if (isActive !== undefined) updates.isActive = isActive;
  const cat = await Category.findByIdAndUpdate(req.params.id, updates, { new: true });
  if (!cat) return res.status(404).json({ message: 'Category not found' });
  res.json(cat);
}));

router.delete('/categories/:id', asyncHandler(async (req, res) => {
  const cat = await Category.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!cat) return res.status(404).json({ message: 'Category not found' });
  res.json({ message: 'Category deactivated' });
}));

// ─── CITIES CRUD ─────────────────────────────────────────────────────────────
router.get('/cities', asyncHandler(async (req, res) => {
  const cities = await City.find().sort({ name: 1 });
  res.json(cities);
}));

router.post('/cities', asyncHandler(async (req, res) => {
  const { name } = z.object({ name: z.string().min(2) }).parse(req.body);
  const city = await City.create({ name, slug: slugify(name, { lower: true, strict: true }) });
  res.status(201).json(city);
}));

router.patch('/cities/:id', asyncHandler(async (req, res) => {
  const { name, isActive } = req.body;
  const updates = {};
  if (name) { updates.name = name; updates.slug = slugify(name, { lower: true, strict: true }); }
  if (isActive !== undefined) updates.isActive = isActive;
  const city = await City.findByIdAndUpdate(req.params.id, updates, { new: true });
  if (!city) return res.status(404).json({ message: 'City not found' });
  res.json(city);
}));

router.delete('/cities/:id', asyncHandler(async (req, res) => {
  const city = await City.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!city) return res.status(404).json({ message: 'City not found' });
  res.json({ message: 'City deactivated' });
}));

// ─── PACKAGES CRUD ───────────────────────────────────────────────────────────
router.get('/packages', asyncHandler(async (req, res) => {
  const packages = await Package.find().sort({ price: 1 });
  res.json(packages);
}));

router.post('/packages', asyncHandler(async (req, res) => {
  const schema = z.object({
    name: z.string().min(2),
    durationDays: z.number().int().min(1),
    price: z.number().min(0),
    weight: z.number().min(1).default(1),
    isFeatured: z.boolean().default(false),
    description: z.string().optional(),
  });
  const data = schema.parse(req.body);
  data.slug = slugify(data.name, { lower: true, strict: true });
  const pkg = await Package.create(data);
  res.status(201).json(pkg);
}));

router.patch('/packages/:id', asyncHandler(async (req, res) => {
  const pkg = await Package.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!pkg) return res.status(404).json({ message: 'Package not found' });
  res.json(pkg);
}));

router.delete('/packages/:id', asyncHandler(async (req, res) => {
  const pkg = await Package.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!pkg) return res.status(404).json({ message: 'Package not found' });
  res.json({ message: 'Package deactivated' });
}));

// ─── NOTIFICATIONS (send to user) ───────────────────────────────────────────
router.post('/notifications', asyncHandler(async (req, res) => {
  const schema = z.object({
    userId: z.string(),
    title: z.string().min(2),
    message: z.string().min(2),
    type: z.enum(['info', 'warning', 'success', 'error']).default('info'),
  });
  const data = schema.parse(req.body);
  const notification = await Notification.create({
    user: data.userId, title: data.title, message: data.message, type: data.type,
  });
  res.status(201).json(notification);
}));

// ─── AUDIT LOGS ──────────────────────────────────────────────────────────────
router.get('/audit-logs', asyncHandler(async (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);
  const [logs, total] = await Promise.all([
    AuditLog.find().populate('actor', 'name email role').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    AuditLog.countDocuments(),
  ]);
  res.json({ logs, total });
}));

export default router;
