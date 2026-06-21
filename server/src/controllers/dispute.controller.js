import Dispute from '../models/Dispute.js';
import Order from '../models/Order.js';
import { DISPUTE_STATUS } from '../config/constants.js';
import { NotFoundError, ValidationError, ConflictError } from '../middleware/error.middleware.js';

export const createDispute = async (req, res, next) => {
  try {
    const { order_id, reason } = req.body;
    const user_id = req.user._id;

    const order = await Order.findById(order_id);
    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (order.client_id.toString() !== user_id.toString() && 
        order.provider_id.toString() !== user_id.toString()) {
      throw new ValidationError('Unauthorized to create dispute for this order');
    }

    if (order.status === 'completed' || order.status === 'cancelled' || order.status === 'closed') {
      throw new ValidationError('Cannot create dispute for completed, cancelled, or closed orders');
    }

    const existingDispute = await Dispute.findOne({ order_id, status: { $in: ['open', 'under_review'] } });
    if (existingDispute) {
      throw new ConflictError('Dispute already exists for this order');
    }

    const dispute = await Dispute.create({
      order_id,
      opened_by: user_id,
      opener_name: req.user.name,
      reason,
      status: DISPUTE_STATUS.OPEN
    });

    res.status(201).json({
      success: true,
      data: dispute,
      message: 'Dispute created successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const getDisputes = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const user_id = req.user._id;
    const user_role = req.user.role;

    const query = {};
    if (user_role === 'client' || user_role === 'provider') {
      const orders = await Order.find({
        $or: [{ client_id: user_id }, { provider_id: user_id }]
      }).select('_id');
      query.order_id = { $in: orders.map(o => o._id) };
    }

    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const disputes = await Dispute.find(query)
      .populate('order_id')
      .sort({ created_at: -1 })
      .limit(Number(limit))
      .skip(skip);

    const total = await Dispute.countDocuments(query);

    res.json({
      success: true,
      data: {
        disputes,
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

export const getDisputeById = async (req, res, next) => {
  try {
    const dispute = await Dispute.findById(req.params.id).populate('order_id');
    if (!dispute) {
      throw new NotFoundError('Dispute not found');
    }

    const user_id = req.user._id;
    const user_role = req.user.role;

    if (user_role === 'client' || user_role === 'provider') {
      if (dispute.order_id.client_id.toString() !== user_id.toString() &&
          dispute.order_id.provider_id.toString() !== user_id.toString()) {
        throw new ValidationError('Unauthorized to view this dispute');
      }
    }

    res.json({
      success: true,
      data: dispute
    });
  } catch (error) {
    next(error);
  }
};

export const resolveDispute = async (req, res, next) => {
  try {
    const { dispute_id, resolution_note, status } = req.body;
    const user_role = req.user.role;

    if (user_role !== 'admin' && user_role !== 'super_admin' && user_role !== 'moderator') {
      throw new ValidationError('Unauthorized to resolve disputes');
    }

    const dispute = await Dispute.findById(dispute_id);
    if (!dispute) {
      throw new NotFoundError('Dispute not found');
    }

    if (dispute.status === DISPUTE_STATUS.RESOLVED || dispute.status === DISPUTE_STATUS.CLOSED) {
      throw new ValidationError('Dispute is already resolved or closed');
    }

    dispute.status = status || DISPUTE_STATUS.RESOLVED;
    dispute.resolution_note = resolution_note;
    dispute.resolved_by = req.user._id;
    await dispute.save();

    res.json({
      success: true,
      data: dispute,
      message: 'Dispute resolved successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const getPendingDisputes = async (req, res, next) => {
  try {
    const user_role = req.user.role;

    if (user_role !== 'admin' && user_role !== 'super_admin' && user_role !== 'moderator') {
      throw new ValidationError('Unauthorized to view pending disputes');
    }

    const disputes = await Dispute.find({ status: { $in: ['open', 'under_review'] } })
      .populate('order_id')
      .sort({ created_at: -1 });

    res.json({
      success: true,
      data: disputes
    });
  } catch (error) {
    next(error);
  }
};
