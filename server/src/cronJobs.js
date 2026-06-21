import cron from 'node-cron';
import Order from './models/Order.js';
import Notification from './models/Notification.js';

export const startCronJobs = () => {
  // Check for orders nearing deadline (runs every hour)
  cron.schedule('0 * * * *', async () => {
    try {
      const now = new Date();
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      
      const orders = await Order.find({
        status: 'in_progress',
        deadline: { $gte: now, $lte: tomorrow },
        deadlineReminderSent: { $ne: true }
      }).populate('provider_id client_id');

      for (const order of orders) {
        await Notification.create({
          user: order.provider_id,
          type: 'deadline_reminder',
          title: 'Order Deadline Approaching',
          message: `Order #${order._id} deadline is in 24 hours`,
          relatedOrder: order._id
        });

        order.deadlineReminderSent = true;
        await order.save();
      }

      if (orders.length > 0) {
        console.log(`✅ Sent ${orders.length} deadline reminders`);
      }
    } catch (error) {
      console.error('❌ Cron job error (deadline reminders):', error);
    }
  });

  // Auto-complete delivered orders after 3 days (runs daily at midnight)
  cron.schedule('0 0 * * *', async () => {
    try {
      const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
      
      const orders = await Order.find({
        status: 'delivered',
        deliveredAt: { $lte: threeDaysAgo }
      }).populate('provider_id client_id');

      for (const order of orders) {
        order.status = 'completed';
        order.completedAt = new Date();
        await order.save();

        await Notification.create({
          user: order.provider_id,
          type: 'order_completed',
          title: 'Order Auto-Completed',
          message: `Order #${order._id} has been automatically completed`,
          relatedOrder: order._id
        });

        await Notification.create({
          user: order.client_id,
          type: 'order_completed',
          title: 'Order Completed',
          message: `Order #${order._id} has been completed`,
          relatedOrder: order._id
        });
      }

      if (orders.length > 0) {
        console.log(`✅ Auto-completed ${orders.length} orders`);
      }
    } catch (error) {
      console.error('❌ Cron job error (auto-complete):', error);
    }
  });

  console.log('⏰ Cron jobs started');
};
