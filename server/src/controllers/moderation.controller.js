import Gig from '../models/Gig.js';
import { GIG_STATUS } from '../config/constants.js';
import { NotFoundError, ValidationError } from '../middleware/error.middleware.js';

export const getPendingGigs = async (req, res, next) => {
  try {
    const user_role = req.user.role;

    if (user_role !== 'moderator' && user_role !== 'admin' && user_role !== 'super_admin') {
      throw new ValidationError('Unauthorized to view pending gigs');
    }

    const { page = 1, limit = 20 } = req.query;
    const query = { status: GIG_STATUS.SUBMITTED };

    const skip = (Number(page) - 1) * Number(limit);
    const gigs = await Gig.find(query)
      .sort({ created_at: -1 })
      .limit(Number(limit))
      .skip(skip);

    const total = await Gig.countDocuments(query);

    res.json({
      success: true,
      data: {
        gigs,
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

export const approveGig = async (req, res, next) => {
  try {
    const { gig_id, notes } = req.body;
    const user_role = req.user.role;

    if (user_role !== 'moderator' && user_role !== 'admin' && user_role !== 'super_admin') {
      throw new ValidationError('Unauthorized to approve gigs');
    }

    const gig = await Gig.findById(gig_id);
    if (!gig) {
      throw new NotFoundError('Gig not found');
    }

    if (gig.status !== GIG_STATUS.SUBMITTED && gig.status !== GIG_STATUS.UNDER_REVIEW) {
      throw new ValidationError('Gig is not in review status');
    }

    gig.status = GIG_STATUS.APPROVED;
    gig.moderation_note = notes;
    await gig.save();

    res.json({
      success: true,
      data: gig,
      message: 'Gig approved successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const rejectGig = async (req, res, next) => {
  try {
    const { gig_id, notes } = req.body;
    const user_role = req.user.role;

    if (user_role !== 'moderator' && user_role !== 'admin' && user_role !== 'super_admin') {
      throw new ValidationError('Unauthorized to reject gigs');
    }

    const gig = await Gig.findById(gig_id);
    if (!gig) {
      throw new NotFoundError('Gig not found');
    }

    if (gig.status !== GIG_STATUS.SUBMITTED && gig.status !== GIG_STATUS.UNDER_REVIEW) {
      throw new ValidationError('Gig is not in review status');
    }

    gig.status = GIG_STATUS.REJECTED;
    gig.moderation_note = notes;
    await gig.save();

    res.json({
      success: true,
      data: gig,
      message: 'Gig rejected successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const setGigUnderReview = async (req, res, next) => {
  try {
    const { gig_id } = req.body;
    const user_role = req.user.role;

    if (user_role !== 'moderator' && user_role !== 'admin' && user_role !== 'super_admin') {
      throw new ValidationError('Unauthorized to set gig under review');
    }

    const gig = await Gig.findById(gig_id);
    if (!gig) {
      throw new NotFoundError('Gig not found');
    }

    if (gig.status !== GIG_STATUS.SUBMITTED) {
      throw new ValidationError('Gig is not in submitted status');
    }

    gig.status = GIG_STATUS.UNDER_REVIEW;
    await gig.save();

    res.json({
      success: true,
      data: gig,
      message: 'Gig set under review'
    });
  } catch (error) {
    next(error);
  }
};

export const getAllGigsForModeration = async (req, res, next) => {
  try {
    const user_role = req.user.role;

    if (user_role !== 'moderator' && user_role !== 'admin' && user_role !== 'super_admin') {
      throw new ValidationError('Unauthorized to view all gigs');
    }

    const { status, page = 1, limit = 20 } = req.query;
    const query = {};

    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const gigs = await Gig.find(query)
      .sort({ created_at: -1 })
      .limit(Number(limit))
      .skip(skip);

    const total = await Gig.countDocuments(query);

    res.json({
      success: true,
      data: {
        gigs,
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
