import User from '../models/User.js';
import { ValidationError, NotFoundError } from '../middleware/error.middleware.js';

export const getUsers = async (req, res, next) => {
  try {
    const user_role = req.user.role;
    if (user_role !== 'admin' && user_role !== 'super_admin') {
      throw new ValidationError('Unauthorized to list users');
    }

    const { role, status, search, page = 1, limit = 50 } = req.query;
    const query = {};

    if (role) query.role = role;
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const users = await User.find(query)
      .select('-password_hash')
      .sort({ created_at: -1 })
      .limit(Number(limit))
      .skip(skip);

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      data: {
        users,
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

export const updateUserStatus = async (req, res, next) => {
  try {
    const user_role = req.user.role;
    if (user_role !== 'admin' && user_role !== 'super_admin') {
      throw new ValidationError('Unauthorized to update users');
    }

    const { status } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      throw new ValidationError('Invalid status');
    }

    const user = await User.findById(req.params.id).select('-password_hash');
    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (user.role === 'super_admin' && req.user.role !== 'super_admin') {
      throw new ValidationError('Cannot modify super admin accounts');
    }

    user.status = status;
    await user.save();

    res.json({
      success: true,
      data: user,
      message: `User ${status === 'active' ? 'activated' : 'suspended'} successfully`
    });
  } catch (error) {
    next(error);
  }
};
