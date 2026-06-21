import { Router } from 'express';
import mongoose from 'mongoose';
import { SystemHealthLog } from '../models/SystemHealthLog.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { cronAuth } from '../middleware/auth.js';
import { publishScheduledAds, expireOutdatedAds, sendExpiringSoonNotifications, dbHeartbeat } from '../jobs/cronHandlers.js';

const router = Router();

router.get(
  '/db',
  asyncHandler(async (req, res) => {
    const start = Date.now();
    const state = mongoose.connection.readyState;
    const ok = state === 1;
    const responseMs = Date.now() - start;

    await SystemHealthLog.create({
      source: 'api_health_db',
      responseMs,
      status: ok ? 'ok' : 'error',
      message: ok ? 'connected' : `state_${state}`,
    });

    res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'error', responseMs, dbState: state });
  })
);

router.post('/cron/publish-scheduled', cronAuth, asyncHandler(async (req, res) => {
  const result = await publishScheduledAds();
  res.json(result);
}));

router.post('/cron/expire-ads', cronAuth, asyncHandler(async (req, res) => {
  const result = await expireOutdatedAds();
  res.json(result);
}));

router.post('/cron/expiring-notifications', cronAuth, asyncHandler(async (req, res) => {
  const result = await sendExpiringSoonNotifications();
  res.json(result);
}));

router.post('/cron/db-heartbeat', cronAuth, asyncHandler(async (req, res) => {
  const result = await dbHeartbeat();
  res.json(result);
}));

export default router;
