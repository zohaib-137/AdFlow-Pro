import User from '../models/User.js';
import ProviderProfile from '../models/ProviderProfile.js';
import { generateToken } from '../config/jwt.js';
import { ConflictError, AuthError } from '../middleware/error.middleware.js';

export const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new ConflictError('Email already registered');
    }

    const user = await User.create({
      name,
      email,
      password_hash: password,
      role: role || 'client'
    });

    if (user.role === 'provider') {
      await ProviderProfile.create({
        user_id: user._id,
        display_name: name,
        business_name: name,
        member_since: user.created_at
      });
    }

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      success: true,
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          avatar: user.avatar
        },
        token
      },
      message: 'Registration successful'
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      throw new AuthError('Invalid credentials');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new AuthError('Invalid credentials');
    }

    if (user.status === 'suspended') {
      throw new AuthError('Account suspended');
    }

    const token = generateToken(user._id, user.role);

    res.json({
      success: true,
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          avatar: user.avatar
        },
        token
      },
      message: 'Login successful'
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: req.user
    });
  } catch (error) {
    next(error);
  }
};
