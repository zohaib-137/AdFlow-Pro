import Notification from '../models/Notification.js';
import { NotFoundError, ValidationError } from '../middleware/error.middleware.js';

export const getNotifications = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, unread_only } = req.query;
    const user_id = req.user._id;

    const query = { user_id };
    if (unread_only === 'true') {
      query.is_read = false;
    }

    const skip = (Number(page) - 1) * Number(limit);
    const notifications = await Notification.find(query)
      .sort({ created_at: -1 })
      .limit(Number(limit))
      .skip(skip);

    const total = await Notification.countDocuments(query);

    res.json({
      success: true,
      data: {
        notifications,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const { notification_id } = req.body;
    const user_id = req.user._id;

    const notification = await Notification.findById(notification_id);
    if (!notification) {
      throw new NotFoundError('Notification not found');
    }

    if (notification.user_id.toString() !== user_id.toString()) {
      throw new ValidationError('Unauthorized to mark this notification');
    }

    notification.is_read = true;
    notification.read_at = new Date();
    await notification.save();

    res.json({
      success: true,
      data: notification,
      message: 'Notification marked as read'
    });
  } catch (error) {
    next(error);
  }
};

export const markAllAsRead = async (req, res, next) => {
  try {
    const user_id = req.user._id;

    await Notification.updateMany(
      { user_id, is_read: false },
      { is_read: true, read_at: new Date() }
    );

    res.json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    next(error);
  }
};

export const deleteNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      throw new NotFoundError('Notification not found');
    }

    if (notification.user_id.toString() !== req.user._id.toString()) {
      throw new ValidationError('Unauthorized to delete this notification');
    }

    await Notification.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Notification deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const getUnreadCount = async (req, res, next) => {
  try {
    const user_id = req.user._id;
    const count = await Notification.countDocuments({ user_id, is_read: false });

    res.json({
      success: true,
      data: { unread_count: count }
    });
  } catch (error) {
    next(error);
  }
};
