import Order from '../models/Order.js';
import Gig from '../models/Gig.js';
import GigPackage from '../models/GigPackage.js';
import OrderStatusHistory from '../models/OrderStatusHistory.js';
import { ORDER_STATUS } from '../config/constants.js';
import { NotFoundError, ValidationError } from '../middleware/error.middleware.js';

export const createOrder = async (req, res, next) => {
  try {
    const { gig_id, package_id, requirements } = req.body;
    const client_id = req.user._id;

    const gig = await Gig.findOne({ _id: gig_id, status: 'active' });
    if (!gig) {
      throw new NotFoundError('Gig not found or not active');
    }

    const gigPackage = await GigPackage.findOne({ _id: package_id, gig_id });
    if (!gigPackage) {
      throw new NotFoundError('Package not found for this gig');
    }

    const deadline = new Date();
    deadline.setDate(deadline.getDate() + gig.delivery_days);

    const order = await Order.create({
      client_id,
      client_name: req.user.name,
      provider_id: gig.provider_id,
      provider_name: gig.provider_name,
      gig_id,
      gig_title: gig.title,
      package_id,
      package_name: gigPackage.name,
      requirements,
      deadline,
      amount: gigPackage.price
    });

    await OrderStatusHistory.create({
      order_id: order._id,
      status: ORDER_STATUS.ORDER_PLACED,
      changed_by: client_id,
      changed_by_name: req.user.name,
      notes: 'Order placed'
    });

    res.status(201).json({
      success: true,
      data: order,
      message: 'Order placed successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const getOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const user_id = req.user._id;
    const user_role = req.user.role;

    const query = {};
    if (user_role === 'client') {
      query.client_id = user_id;
    } else if (user_role === 'provider') {
      query.provider_id = user_id;
    } else if (user_role === 'moderator' || user_role === 'admin' || user_role === 'super_admin') {
      // Admins/moderators can see all orders
    } else {
      throw new ValidationError('Unauthorized to view orders');
    }

    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const orders = await Order.find(query)
      .sort({ order_date: -1 })
      .limit(Number(limit))
      .skip(skip);

    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      data: {
        orders,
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

export const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      throw new NotFoundError('Order not found');
    }

    const user_id = req.user._id;
    const user_role = req.user.role;

    if (user_role === 'client' && order.client_id.toString() !== user_id.toString()) {
      throw new ValidationError('Unauthorized to view this order');
    }
    if (user_role === 'provider' && order.provider_id.toString() !== user_id.toString()) {
      throw new ValidationError('Unauthorized to view this order');
    }

    const statusHistory = await OrderStatusHistory.find({ order_id: order._id })
      .sort({ changed_at: -1 });

    res.json({
      success: true,
      data: { ...order.toObject(), status_history: statusHistory }
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, notes } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      throw new NotFoundError('Order not found');
    }

    const user_id = req.user._id;
    const user_role = req.user.role;

    // Validate status transitions based on role
    if (user_role === 'provider') {
      if (order.provider_id.toString() !== user_id.toString()) {
        throw new ValidationError('Unauthorized to update this order');
      }
      const allowedStatuses = [ORDER_STATUS.IN_PROGRESS, ORDER_STATUS.DELIVERED];
      if (!allowedStatuses.includes(status)) {
        throw new ValidationError('Providers can only set status to in_progress or delivered');
      }
    } else if (user_role === 'client') {
      if (order.client_id.toString() !== user_id.toString()) {
        throw new ValidationError('Unauthorized to update this order');
      }
      const allowedStatuses = [ORDER_STATUS.REVISION_REQUESTED, ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED];
      if (!allowedStatuses.includes(status)) {
        throw new ValidationError('Clients can only set status to revision_requested, completed, or cancelled');
      }
    } else if (user_role === 'moderator' || user_role === 'admin' || user_role === 'super_admin') {
      // Admins/moderators can update any status
    } else {
      throw new ValidationError('Unauthorized to update order status');
    }

    order.status = status;
    if (status === ORDER_STATUS.COMPLETED) {
      order.completed_at = new Date();
    }
    await order.save();

    await OrderStatusHistory.create({
      order_id: order._id,
      status,
      changed_by: user_id,
      changed_by_name: req.user.name,
      notes: notes || `Status changed to ${status}`
    });

    res.json({
      success: true,
      data: order,
      message: 'Order status updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const requestRevision = async (req, res, next) => {
  try {
    const { notes } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (order.client_id.toString() !== req.user._id.toString()) {
      throw new ValidationError('Unauthorized to request revision for this order');
    }

    if (order.status !== ORDER_STATUS.DELIVERED) {
      throw new ValidationError('Can only request revision for delivered orders');
    }

    order.status = ORDER_STATUS.REVISION_REQUESTED;
    order.revision_count += 1;
    await order.save();

    await OrderStatusHistory.create({
      order_id: order._id,
      status: ORDER_STATUS.REVISION_REQUESTED,
      changed_by: req.user._id,
      changed_by_name: req.user.name,
      notes: notes || 'Revision requested'
    });

    res.json({
      success: true,
      data: order,
      message: 'Revision requested successfully'
    });
  } catch (error) {
    next(error);
  }
};
