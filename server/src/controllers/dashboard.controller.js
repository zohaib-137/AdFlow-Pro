import Order from '../models/Order.js';
import Gig from '../models/Gig.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import Review from '../models/Review.js';
import Dispute from '../models/Dispute.js';
import { NotFoundError, ValidationError } from '../middleware/error.middleware.js';

export const getProviderDashboard = async (req, res, next) => {
  try {
    const provider_id = req.user._id;

    if (req.user.role !== 'provider') {
      throw new ValidationError('Unauthorized to access provider dashboard');
    }

    const totalOrders = await Order.countDocuments({ provider_id });
    const activeOrders = await Order.countDocuments({ provider_id, status: 'in_progress' });
    const completedOrders = await Order.countDocuments({ provider_id, status: 'completed' });
    const totalGigs = await Gig.countDocuments({ provider_id });
    const activeGigs = await Gig.countDocuments({ provider_id, status: 'active' });
    const totalEarnings = await Order.aggregate([
      { $match: { provider_id, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const recentOrders = await Order.find({ provider_id })
      .sort({ order_date: -1 })
      .limit(5);

    res.json({
      success: true,
      data: {
        stats: {
          total_orders: totalOrders,
          active_orders: activeOrders,
          completed_orders: completedOrders,
          total_gigs: totalGigs,
          active_gigs: activeGigs,
          total_earnings: totalEarnings[0]?.total || 0
        },
        recent_orders
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getClientDashboard = async (req, res, next) => {
  try {
    const client_id = req.user._id;

    if (req.user.role !== 'client') {
      throw new ValidationError('Unauthorized to access client dashboard');
    }

    const totalOrders = await Order.countDocuments({ client_id });
    const activeOrders = await Order.countDocuments({ client_id, status: 'in_progress' });
    const completedOrders = await Order.countDocuments({ client_id, status: 'completed' });
    const pendingPayments = await Payment.countDocuments({ status: 'pending' });

    const recentOrders = await Order.find({ client_id })
      .populate('gig_id')
      .sort({ order_date: -1 })
      .limit(5);

    res.json({
      success: true,
      data: {
        stats: {
          total_orders: totalOrders,
          active_orders: activeOrders,
          completed_orders: completedOrders,
          pending_payments: pendingPayments
        },
        recent_orders
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getModeratorDashboard = async (req, res, next) => {
  try {
    const user_role = req.user.role;

    if (user_role !== 'moderator' && user_role !== 'admin' && user_role !== 'super_admin') {
      throw new ValidationError('Unauthorized to access moderator dashboard');
    }

    const pendingGigs = await Gig.countDocuments({ status: 'submitted' });
    const pendingPayments = await Payment.countDocuments({ status: 'pending' });
    const openDisputes = await Dispute.countDocuments({ status: 'open' });
    const totalUsers = await User.countDocuments({});

    const recentGigs = await Gig.find({ status: 'submitted' })
      .sort({ created_at: -1 })
      .limit(5);

    res.json({
      success: true,
      data: {
        stats: {
          pending_gigs: pendingGigs,
          pending_payments: pendingPayments,
          open_disputes: openDisputes,
          total_users: totalUsers
        },
        recent_gigs: recentGigs
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminDashboard = async (req, res, next) => {
  try {
    const user_role = req.user.role;

    if (user_role !== 'admin' && user_role !== 'super_admin') {
      throw new ValidationError('Unauthorized to access admin dashboard');
    }

    const totalUsers = await User.countDocuments({});
    const totalGigs = await Gig.countDocuments({});
    const totalOrders = await Order.countDocuments({});
    const totalRevenue = await Order.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const totalReviews = await Review.countDocuments({});
    const totalDisputes = await Dispute.countDocuments({});

    const recentUsers = await User.find()
      .sort({ created_at: -1 })
      .limit(5);

    const recentOrders = await Order.find()
      .sort({ order_date: -1 })
      .limit(5);

    res.json({
      success: true,
      data: {
        stats: {
          total_users: totalUsers,
          total_gigs: totalGigs,
          total_orders: totalOrders,
          total_revenue: totalRevenue[0]?.total || 0,
          total_reviews: totalReviews,
          total_disputes: totalDisputes
        },
        recent_users,
        recent_orders
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getAnalytics = async (req, res, next) => {
  try {
    const user_role = req.user.role;

    if (user_role !== 'admin' && user_role !== 'super_admin') {
      throw new ValidationError('Unauthorized to access analytics');
    }

    const { period = '30' } = req.query;
    const days = parseInt(period);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const ordersByDate = await Order.aggregate([
      { $match: { order_date: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$order_date' } },
          count: { $sum: 1 },
          revenue: { $sum: '$amount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const usersByDate = await User.aggregate([
      { $match: { created_at: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$created_at' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const gigsByStatus = await Gig.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const ordersByStatus = await Order.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        orders_by_date: ordersByDate,
        users_by_date: usersByDate,
        gigs_by_status: gigsByStatus,
        orders_by_status: ordersByStatus
      }
    });
  } catch (error) {
    next(error);
  }
};
