import mongoose from 'mongoose';
import { Ad } from '../models/Ad.js';
import { Package } from '../models/Package.js';
import { SystemHealthLog } from '../models/SystemHealthLog.js';
import { AD_STATUS } from '../constants/roles.js';
import { transitionAd } from '../services/adWorkflow.js';
import { computeRankScore } from '../services/rankService.js';
import { notifyUser } from '../services/notificationService.js';

export async function publishScheduledAds() {
  const now = new Date();
  const ads = await Ad.find({
    status: AD_STATUS.SCHEDULED,
    publishAt: { $lte: now },
  }).populate('package');

  let published = 0;
  for (const ad of ads) {
    const pkg = ad.package;
    if (pkg) {
      ad.expireAt = new Date(now.getTime() + pkg.durationDays * 86400000);
      ad.rankScore = computeRankScore(ad, pkg);
    }
    await transitionAd(ad, AD_STATUS.PUBLISHED, { note: 'Auto-published by cron' });
    published++;
  }

  await SystemHealthLog.create({
    source: 'cron_publish_scheduled',
    status: 'ok',
    message: `published_${published}`,
  });

  return { published };
}

export async function expireOutdatedAds() {
  const now = new Date();
  const ads = await Ad.find({
    status: AD_STATUS.PUBLISHED,
    expireAt: { $lte: now },
  });

  let expired = 0;
  for (const ad of ads) {
    await transitionAd(ad, AD_STATUS.EXPIRED, { note: 'Auto-expired by cron' });
    expired++;
  }

  await SystemHealthLog.create({
    source: 'cron_expire_ads',
    status: 'ok',
    message: `expired_${expired}`,
  });

  return { expired };
}

export async function sendExpiringSoonNotifications() {
  const in48h = new Date(Date.now() + 48 * 60 * 60 * 1000);
  const now = new Date();
  const ads = await Ad.find({
    status: AD_STATUS.PUBLISHED,
    expireAt: { $gt: now, $lte: in48h },
  });

  let sent = 0;
  for (const ad of ads) {
    await notifyUser(ad.user, {
      title: 'Listing expiring soon',
      message: `"${ad.title}" expires within 48 hours. Renew to stay visible.`,
      type: 'warning',
      link: '/dashboard',
    });
    sent++;
  }

  return { sent };
}

export async function dbHeartbeat() {
  const start = Date.now();
  const ok = mongoose.connection.readyState === 1;
  const responseMs = Date.now() - start;
  await SystemHealthLog.create({
    source: 'cron_db_heartbeat',
    responseMs,
    status: ok ? 'ok' : 'error',
  });
  return { ok, responseMs };
}
