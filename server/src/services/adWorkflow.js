import { AD_STATUS } from "../constants/roles.js";
import { Ad } from "../models/Ad.js";
import { logAudit, logStatusChange } from "./auditService.js";
import { notifyUser } from "./notificationService.js";
import { computeRankScore } from "./rankService.js";

export async function transitionAd(ad, newStatus, { actor, note, pkg } = {}) {
  // Accept either an Ad document or an id/value; load document if needed
  if (!ad) throw new Error("transitionAd requires an Ad document");
  if (typeof ad === "string" || (ad && typeof ad.save !== "function")) {
    const loaded = await Ad.findById(ad);
    if (!loaded) throw new Error("transitionAd requires an Ad document");
    ad = loaded;
  }
  if (!newStatus) {
    console.error("transitionAd called with invalid newStatus", {
      ad: ad && ad._id ? ad._id : ad,
      actor,
      note,
      pkg: pkg && pkg._id ? pkg._id : pkg,
      typeOfNewStatus: typeof newStatus,
    });
    throw new Error(
      `transitionAd requires a valid newStatus (received ${String(newStatus)})`,
    );
  }

  const previous = ad.status;
  if (previous === newStatus) return ad;

  ad.status = newStatus;
  if (newStatus === AD_STATUS.PUBLISHED && !ad.publishAt) {
    ad.publishAt = new Date();
  }
  if (pkg && newStatus === AD_STATUS.PUBLISHED) {
    const days = pkg.durationDays || 7;
    ad.expireAt = new Date(Date.now() + days * 86400000);
    ad.rankScore = computeRankScore(ad, pkg);
  }

  await ad.save();
  await logStatusChange({
    adId: ad._id,
    previousStatus: previous,
    newStatus,
    changedBy: actor,
    note,
  });
  await logAudit({
    actor,
    actionType: "ad_status_change",
    targetType: "Ad",
    targetId: ad._id,
    oldValue: { status: previous },
    newValue: { status: newStatus, note },
  });

  if (ad.user) {
    await notifyUser(ad.user, {
      title: "Ad status updated",
      message: `Your listing "${ad.title}" is now ${newStatus.replace(/_/g, " ")}.`,
      type: "status",
      link: `/dashboard`,
    });
  }

  return ad;
}

export function isPublicAd(ad) {
  if (ad.status !== AD_STATUS.PUBLISHED) return false;
  if (ad.expireAt && new Date(ad.expireAt) < new Date()) return false;
  if (ad.publishAt && new Date(ad.publishAt) > new Date()) return false;
  return true;
}

export const publicAdFilter = {
  status: AD_STATUS.PUBLISHED,
  publishAt: { $lte: new Date() },
  $or: [{ expireAt: null }, { expireAt: { $gt: new Date() } }],
};
