import Review from '../models/Review.js';
import Order from '../models/Order.js';
import Gig from '../models/Gig.js';
import { NotFoundError, ValidationError, ConflictError } from '../middleware/error.middleware.js';

export const createReview = async (req, res, next) => {
  try {
    const { order_id, rating, comment } = req.body;
    const client_id = req.user._id;

    const order = await Order.findById(order_id);
    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (order.client_id.toString() !== client_id.toString()) {
      throw new ValidationError('Unauthorized to review this order');
    }

    if (order.status !== 'completed') {
      throw new ValidationError('Can only review completed orders');
    }

    const existingReview = await Review.findOne({ order_id });
    if (existingReview) {
      throw new ConflictError('Review already submitted for this order');
    }

    const review = await Review.create({
      order_id,
      client_id,
      client_name: req.user.name,
      provider_id: order.provider_id,
      provider_name: order.provider_name,
      gig_id: order.gig_id,
      rating,
      comment
    });

    // Update gig rating
    const gig = await Gig.findById(order.gig_id);
    if (gig) {
      const allReviews = await Review.find({ gig_id: order.gig_id });
      const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
      gig.rating_avg = Math.round(avgRating * 10) / 10;
      gig.review_count = allReviews.length;
      await gig.save();
    }

    res.status(201).json({
      success: true,
      data: review,
      message: 'Review submitted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const getGigReviews = async (req, res, next) => {
  try {
    const { gig_id } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const reviews = await Review.find({ gig_id })
      .sort({ created_at: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await Review.countDocuments({ gig_id });

    res.json({
      success: true,
      data: {
        reviews,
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

export const getProviderReviews = async (req, res, next) => {
  try {
    const { provider_id } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const reviews = await Review.find({ provider_id })
      .sort({ created_at: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await Review.countDocuments({ provider_id });

    res.json({
      success: true,
      data: {
        reviews,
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

export const getReviewById = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      throw new NotFoundError('Review not found');
    }

    res.json({
      success: true,
      data: review
    });
  } catch (error) {
    next(error);
  }
};

export const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      throw new NotFoundError('Review not found');
    }

    const user_role = req.user.role;
    if (user_role !== 'admin' && user_role !== 'super_admin' && user_role !== 'moderator') {
      throw new ValidationError('Unauthorized to delete reviews');
    }

    await Review.findByIdAndDelete(req.params.id);

    // Update gig rating
    const gig = await Gig.findById(review.gig_id);
    if (gig) {
      const allReviews = await Review.find({ gig_id: review.gig_id });
      if (allReviews.length > 0) {
        const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
        gig.rating_avg = Math.round(avgRating * 10) / 10;
      } else {
        gig.rating_avg = 0;
      }
      gig.review_count = allReviews.length;
      await gig.save();
    }

    res.json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
