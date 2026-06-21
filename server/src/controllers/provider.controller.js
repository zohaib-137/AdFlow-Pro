import User from '../models/User.js';
import ProviderProfile from '../models/ProviderProfile.js';
import Gig from '../models/Gig.js';
import Review from '../models/Review.js';
import { NotFoundError, ValidationError } from '../middleware/error.middleware.js';

export const getProviderProfile = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select('-password_hash');
    if (!user || user.role !== 'provider') {
      throw new NotFoundError('Provider not found');
    }

    const profile = await ProviderProfile.findOne({ user_id: id });
    if (!profile) {
      throw new NotFoundError('Provider profile not found');
    }

    const gigs = await Gig.find({ provider_id: id, status: 'active' }).sort({ created_at: -1 });
    const reviews = await Review.find({ provider_id: id }).sort({ created_at: -1 }).limit(50);
    const reviewCount = await Review.countDocuments({ provider_id: id });

    res.json({
      success: true,
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          created_at: user.created_at
        },
        profile,
        gigs,
        reviews,
        review_count: reviewCount
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getMyProviderProfile = async (req, res, next) => {
  try {
    if (req.user.role !== 'provider') {
      throw new ValidationError('Only providers have a provider profile');
    }

    const profile = await ProviderProfile.findOne({ user_id: req.user._id });
    if (!profile) {
      throw new NotFoundError('Provider profile not found');
    }

    res.json({
      success: true,
      data: {
        user: {
          _id: req.user._id,
          name: req.user.name,
          email: req.user.email,
          avatar: req.user.avatar,
          created_at: req.user.created_at
        },
        profile
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateMyProviderProfile = async (req, res, next) => {
  try {
    if (req.user.role !== 'provider') {
      throw new ValidationError('Only providers can update their profile');
    }

    const { display_name, business_name, skills, city, bio } = req.body;

    const updates = {};
    if (display_name !== undefined) updates.display_name = display_name;
    if (business_name !== undefined) updates.business_name = business_name;
    if (skills !== undefined) updates.skills = skills;
    if (city !== undefined) updates.city = city;
    if (bio !== undefined) updates.bio = bio;

    const profile = await ProviderProfile.findOneAndUpdate(
      { user_id: req.user._id },
      updates,
      { new: true, runValidators: true }
    );

    if (!profile) {
      throw new NotFoundError('Provider profile not found');
    }

    res.json({
      success: true,
      data: profile,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    next(error);
  }
};
