import Payment from '../models/Payment.js';
import Order from '../models/Order.js';
import { PAYMENT_STATUS } from '../config/constants.js';
import { NotFoundError, ValidationError, ConflictError } from '../middleware/error.middleware.js';

export const submitPayment = async (req, res, next) => {
  try {
    const { order_id, amount, method, transaction_ref, sender_name, screenshot_url } = req.body;
    const client_id = req.user._id;

    const order = await Order.findById(order_id);
    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (order.client_id.toString() !== client_id.toString()) {
      throw new ValidationError('Unauthorized to submit payment for this order');
    }

    if (order.status !== 'order_placed' && order.status !== 'payment_pending') {
      throw new ValidationError('Order is not in a state that accepts payment');
    }

    const existingPayment = await Payment.findOne({ order_id });
    if (existingPayment && existingPayment.status !== PAYMENT_STATUS.REJECTED) {
      throw new ConflictError('Payment already submitted for this order');
    }

    const payment = await Payment.create({
      order_id,
      amount,
      method,
      transaction_ref,
      sender_name,
      screenshot_url,
      status: PAYMENT_STATUS.PENDING
    });

    order.status = 'payment_pending';
    await order.save();

    res.status(201).json({
      success: true,
      data: payment,
      message: 'Payment submitted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const verifyPayment = async (req, res, next) => {
  try {
    const { payment_id, status, notes } = req.body;
    const user_role = req.user.role;

    if (user_role !== 'admin' && user_role !== 'super_admin' && user_role !== 'moderator') {
      throw new ValidationError('Unauthorized to verify payments');
    }

    const payment = await Payment.findById(payment_id);
    if (!payment) {
      throw new NotFoundError('Payment not found');
    }

    if (payment.status !== PAYMENT_STATUS.PENDING) {
      throw new ValidationError('Payment has already been processed');
    }

    payment.status = status;
    payment.verified_at = new Date();
    await payment.save();

    const order = await Order.findById(payment.order_id);
    if (order) {
      if (status === PAYMENT_STATUS.VERIFIED) {
        order.status = 'payment_verified';
      } else if (status === PAYMENT_STATUS.REJECTED) {
        order.status = 'order_placed';
      }
      await order.save();
    }

    res.json({
      success: true,
      data: payment,
      message: `Payment ${status} successfully`
    });
  } catch (error) {
    next(error);
  }
};

export const getPayments = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const user_id = req.user._id;
    const user_role = req.user.role;

    const query = {};
    if (user_role === 'client') {
      const orders = await Order.find({ client_id: user_id }).select('_id');
      query.order_id = { $in: orders.map(o => o._id) };
    } else if (user_role === 'provider') {
      const orders = await Order.find({ provider_id: user_id }).select('_id');
      query.order_id = { $in: orders.map(o => o._id) };
    }

    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const payments = await Payment.find(query)
      .populate('order_id')
      .sort({ submitted_at: -1 })
      .limit(Number(limit))
      .skip(skip);

    const total = await Payment.countDocuments(query);

    res.json({
      success: true,
      data: {
        payments,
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

export const getPaymentById = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id).populate('order_id');
    if (!payment) {
      throw new NotFoundError('Payment not found');
    }

    const user_id = req.user._id;
    const user_role = req.user.role;

    if (user_role === 'client' && payment.order_id.client_id.toString() !== user_id.toString()) {
      throw new ValidationError('Unauthorized to view this payment');
    }
    if (user_role === 'provider' && payment.order_id.provider_id.toString() !== user_id.toString()) {
      throw new ValidationError('Unauthorized to view this payment');
    }

    res.json({
      success: true,
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

export const getPendingPayments = async (req, res, next) => {
  try {
    const user_role = req.user.role;

    if (user_role !== 'admin' && user_role !== 'super_admin' && user_role !== 'moderator') {
      throw new ValidationError('Unauthorized to view pending payments');
    }

    const payments = await Payment.find({ status: PAYMENT_STATUS.PENDING })
      .populate('order_id')
      .sort({ submitted_at: -1 });

    res.json({
      success: true,
      data: payments
    });
  } catch (error) {
    next(error);
  }
};
