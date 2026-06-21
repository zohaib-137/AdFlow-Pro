import cron from 'node-cron';
import {
  publishScheduledAds,
  expireOutdatedAds,
  sendExpiringSoonNotifications,
  dbHeartbeat,
} from './cronHandlers.js';

export function startScheduler() {
  cron.schedule('0 * * * *', () => {
    publishScheduledAds().catch(console.error);
  });

  cron.schedule('0 2 * * *', () => {
    expireOutdatedAds().catch(console.error);
  });

  cron.schedule('0 9 * * *', () => {
    sendExpiringSoonNotifications().catch(console.error);
  });

  cron.schedule('*/30 * * * *', () => {
    dbHeartbeat().catch(console.error);
  });

  console.log('Cron scheduler started');
}
