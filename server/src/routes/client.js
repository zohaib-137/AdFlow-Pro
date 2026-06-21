import { Router } from "express";
import { z } from "zod";
import slugify from "slugify";
import { Ad } from "../models/Ad.js";
import { AdMedia } from "../models/AdMedia.js";
import { Payment } from "../models/Payment.js";
import { Package } from "../models/Package.js";
import { Notification } from "../models/Notification.js";
import { protect, authorize } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { ROLES, AD_STATUS } from "../constants/roles.js";
import { normalizeMediaUrl } from "../services/mediaNormalizer.js";
import { transitionAd } from "../services/adWorkflow.js";

const router = Router();
// Clients plus admins can use client routes (admins act on behalf of clients)
router.use(protect, authorize(ROLES.CLIENT, ROLES.ADMIN, ROLES.SUPER_ADMIN));

const adSchema = z.object({
  title: z.string().min(5),
  description: z.string().min(20),
  category: z.string(),
  city: z.string(),
  packageId: z.string().optional(),
  mediaUrls: z.array(z.string().url()).optional(),
});

async function uniqueSlug(title, excludeId) {
  let base = slugify(title, { lower: true, strict: true });
  let slug = base;
  let n = 1;
  while (
    await Ad.findOne({
      slug,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
  ) {
    slug = `${base}-${n++}`;
  }
  return slug;
}

router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const ads = await Ad.find({ user: req.user._id })
      .populate("category", "name")
      .populate("city", "name")
      .populate("package", "name price")
      .sort({ updatedAt: -1 });

    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);

    const grouped = {
      draft: [],
      pending: [],
      active: [],
      expired: [],
      rejected: [],
    };

    for (const ad of ads) {
      if ([AD_STATUS.DRAFT].includes(ad.status)) grouped.draft.push(ad);
      else if ([AD_STATUS.PUBLISHED].includes(ad.status))
        grouped.active.push(ad);
      else if ([AD_STATUS.EXPIRED, AD_STATUS.ARCHIVED].includes(ad.status))
        grouped.expired.push(ad);
      else if (ad.status === AD_STATUS.REJECTED) grouped.rejected.push(ad);
      else grouped.pending.push(ad);
    }

    res.json({
      ads,
      grouped,
      notifications,
      unreadCount: notifications.filter((n) => !n.readAt).length,
    });
  }),
);

router.post(
  "/ads",
  asyncHandler(async (req, res) => {
    const data = adSchema.parse(req.body);
    const slug = await uniqueSlug(data.title);

    const ad = await Ad.create({
      user: req.user._id,
      title: data.title,
      slug,
      description: data.description,
      category: data.category,
      city: data.city,
      package: data.packageId,
      status: AD_STATUS.DRAFT,
    });

    if (data.mediaUrls?.length) {
      await saveMedia(ad._id, data.mediaUrls);
    }

    res.status(201).json(ad);
  }),
);

router.patch(
  "/ads/:id",
  asyncHandler(async (req, res) => {
    const ad = await Ad.findOne({ _id: req.params.id, user: req.user._id });
    if (!ad) return res.status(404).json({ message: "Ad not found" });

    if (ad.status === AD_STATUS.PUBLISHED) {
      return res
        .status(400)
        .json({ message: "Published ads require admin review for edits" });
    }

    const data = adSchema.partial().parse(req.body);
    if (data.title) ad.title = data.title;
    if (data.description) ad.description = data.description;
    if (data.category) ad.category = data.category;
    if (data.city) ad.city = data.city;
    if (data.packageId) ad.package = data.packageId;

    await ad.save();
    if (data.mediaUrls) {
      await AdMedia.deleteMany({ ad: ad._id });
      await saveMedia(ad._id, data.mediaUrls);
    }

    res.json(ad);
  }),
);

router.post(
  "/ads/:id/submit",
  asyncHandler(async (req, res) => {
    const ad = await Ad.findOne({ _id: req.params.id, user: req.user._id });
    if (!ad) return res.status(404).json({ message: "Ad not found" });
    if (ad.status !== AD_STATUS.DRAFT) {
      return res.status(400).json({ message: "Only drafts can be submitted" });
    }

    const mediaCount = await AdMedia.countDocuments({ ad: ad._id });
    if (mediaCount === 0) {
      return res
        .status(400)
        .json({ message: "At least one media URL is required" });
    }

    // Mark as submitted first
    await transitionAd(ad, AD_STATUS.SUBMITTED, {
      actor: req.user._id,
      note: "Client submitted listing",
    });

    // Always move to under_review for moderator to approve first
    await transitionAd(ad, AD_STATUS.UNDER_REVIEW, {
      actor: req.user._id,
      note: "Queued for moderation",
    });

    const updated = await Ad.findById(ad._id).populate("package", "name price");
    res.json(updated);
  }),
);

router.post(
  "/payments",
  asyncHandler(async (req, res) => {
    const schema = z.object({
      adId: z.string(),
      packageId: z.string(),
      amount: z.number().positive(),
      method: z.string(),
      transactionRef: z.string().min(3),
      senderName: z.string(),
      screenshotUrl: z.string().url().optional(),
    });
    const data = schema.parse(req.body);

    const ad = await Ad.findOne({ _id: data.adId, user: req.user._id });
    if (!ad) return res.status(404).json({ message: "Ad not found" });
    if (
      ![AD_STATUS.PAYMENT_PENDING, AD_STATUS.PAYMENT_SUBMITTED].includes(
        ad.status,
      ) &&
      ad.status !== AD_STATUS.UNDER_REVIEW
    ) {
      if (ad.status === AD_STATUS.UNDER_REVIEW) {
        await transitionAd(ad, AD_STATUS.PAYMENT_PENDING, {
          actor: req.user._id,
        });
      } else if (ad.status !== AD_STATUS.PAYMENT_PENDING) {
        return res.status(400).json({ message: "Ad not ready for payment" });
      }
    }

    const pkg = await Package.findById(data.packageId);
    if (!pkg) return res.status(404).json({ message: "Package not found" });

    if (data.amount !== pkg.price) {
      return res
        .status(400)
        .json({ message: "Payment amount must match selected package price" });
    }

    const duplicate = await Payment.findOne({
      transactionRef: data.transactionRef,
    });
    if (duplicate) {
      return res
        .status(409)
        .json({ message: "Duplicate transaction reference" });
    }

    const payment = await Payment.create({
      listingId: ad._id,
      clientId: req.user._id,
      packageId: pkg._id,
      amount: data.amount,
      method: data.method,
      transactionRef: data.transactionRef,
      senderName: data.senderName,
      screenshotUrl: data.screenshotUrl,
      proofUrl: data.screenshotUrl,
    });

    ad.package = pkg._id;
    await ad.save();
    await transitionAd(ad, AD_STATUS.PAYMENT_SUBMITTED, {
      actor: req.user._id,
      note: "Payment proof submitted",
    });

    res.status(201).json(payment);
  }),
);

async function saveMedia(adId, urls) {
  const docs = urls.map((url, i) => {
    const normalized = normalizeMediaUrl(url);
    return {
      ad: adId,
      sourceType: normalized.sourceType,
      originalUrl: normalized.originalUrl,
      thumbnailUrl: normalized.thumbnailUrl,
      validationStatus: normalized.validationStatus,
      sortOrder: i,
    };
  });
  await AdMedia.insertMany(docs);
}

// ─── READ: single own ad ────────────────────────────────────────────────────
router.get(
  "/ads/:id",
  asyncHandler(async (req, res) => {
    const filter =
      req.user.role === ROLES.CLIENT
        ? { _id: req.params.id, user: req.user._id }
        : { _id: req.params.id };
    const ad = await Ad.findOne(filter)
      .populate("category", "name")
      .populate("city", "name")
      .populate("package", "name price durationDays");
    if (!ad) return res.status(404).json({ message: "Ad not found" });
    const media = await AdMedia.find({ ad: ad._id }).sort({ sortOrder: 1 });
    const payment = await Payment.findOne({ listingId: ad._id }).populate(
      "packageId",
      "name price",
    );
    res.json({ ad, media, payment });
  }),
);

// ─── DELETE: own ad (only draft or rejected) ─────────────────────────────────
router.delete(
  "/ads/:id",
  asyncHandler(async (req, res) => {
    const filter =
      req.user.role === ROLES.CLIENT
        ? { _id: req.params.id, user: req.user._id }
        : { _id: req.params.id };
    const ad = await Ad.findOne(filter);
    if (!ad) return res.status(404).json({ message: "Ad not found" });
    if (req.user.role === ROLES.CLIENT) {
      // Client owners may delete their ads regardless of publish status
      // This supports deleting published ads from the dashboard/explore.
      if (!ad.user.equals(req.user._id)) {
        return res.status(403).json({ message: "Not authorized to delete this ad" });
      }
    }

    await AdMedia.deleteMany({ ad: ad._id });
    await ad.deleteOne();
    res.json({ message: "Ad deleted" });
  }),
);

// ─── READ: own payment history ───────────────────────────────────────────────
router.get(
  "/payments",
  asyncHandler(async (req, res) => {
    const filter =
      req.user.role === ROLES.CLIENT ? { clientId: req.user._id } : {};
    const payments = await Payment.find(filter)
      .populate("listingId", "title slug status")
      .populate("packageId", "name price")
      .sort({ createdAt: -1 });
    res.json({ payments });
  }),
);

// ─── READ: mark notification read ────────────────────────────────────────────
router.patch(
  "/notifications/:id/read",
  asyncHandler(async (req, res) => {
    const { Notification } = await import("../models/Notification.js");
    const n = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { readAt: new Date() },
      { new: true },
    );
    if (!n) return res.status(404).json({ message: "Notification not found" });
    res.json(n);
  }),
);

export default router;
