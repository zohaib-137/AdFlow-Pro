import Gig from '../models/Gig.js';
import GigPackage from '../models/GigPackage.js';
import Category from '../models/Category.js';
import { GIG_STATUS } from '../config/constants.js';
import { NotFoundError, ValidationError, ConflictError } from '../middleware/error.middleware.js';

export const createGig = async (req, res, next) => {
  try {
    const { title, category_id, description, tags, thumbnail, packages } = req.body;
    const provider_id = req.user._id;

    if (req.user.role !== 'provider') {
      throw new ValidationError('Only providers can create gigs');
    }

    const category = await Category.findById(category_id);
    if (!category) {
      throw new NotFoundError('Category not found');
    }

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      + '-' + Date.now();

    const gig = await Gig.create({
      provider_id,
      provider_name: req.user.name,
      provider_avatar: req.user.avatar,
      provider_rating: 0,
      title,
      slug,
      category_id,
      category_name: category.name,
      description,
      status: GIG_STATUS.DRAFT,
      tags: tags || [],
      thumbnail,
      starting_price: packages?.[0]?.price || 0,
      delivery_days: packages?.[0]?.delivery_days || 1
    });

    if (packages && packages.length > 0) {
      const gigPackages = packages.map(pkg => ({
        gig_id: gig._id,
        name: pkg.name,
        description: pkg.description,
        price: pkg.price,
        delivery_days: pkg.delivery_days,
        revisions: pkg.revisions || 0,
        features: pkg.features || []
      }));
      await GigPackage.insertMany(gigPackages);
    }

    const gigWithPackages = await Gig.findById(gig._id);
    const packagesData = await GigPackage.find({ gig_id: gig._id });

    res.status(201).json({
      success: true,
      data: { ...gigWithPackages.toObject(), packages: packagesData },
      message: 'Gig created successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const updateGig = async (req, res, next) => {
  try {
    const { title, category_id, description, tags, thumbnail, packages } = req.body;
    const gigId = req.params.id;
    const provider_id = req.user._id;

    const gig = await Gig.findById(gigId);
    if (!gig) {
      throw new NotFoundError('Gig not found');
    }

    if (gig.provider_id.toString() !== provider_id.toString()) {
      throw new ValidationError('Unauthorized to update this gig');
    }

    if (gig.status === GIG_STATUS.APPROVED || gig.status === GIG_STATUS.ACTIVE) {
      throw new ValidationError('Cannot update approved or active gigs');
    }

    if (title) {
      gig.title = title;
      gig.slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
        + '-' + Date.now();
    }
    if (category_id) {
      const category = await Category.findById(category_id);
      if (!category) {
        throw new NotFoundError('Category not found');
      }
      gig.category_id = category_id;
      gig.category_name = category.name;
    }
    if (description) gig.description = description;
    if (tags) gig.tags = tags;
    if (thumbnail) gig.thumbnail = thumbnail;

    if (packages && packages.length > 0) {
      await GigPackage.deleteMany({ gig_id: gig._id });
      const gigPackages = packages.map(pkg => ({
        gig_id: gig._id,
        name: pkg.name,
        description: pkg.description,
        price: pkg.price,
        delivery_days: pkg.delivery_days,
        revisions: pkg.revisions || 0,
        features: pkg.features || []
      }));
      await GigPackage.insertMany(gigPackages);
      gig.starting_price = packages[0].price;
      gig.delivery_days = packages[0].delivery_days;
    }

    await gig.save();

    const packagesData = await GigPackage.find({ gig_id: gig._id });

    res.json({
      success: true,
      data: { ...gig.toObject(), packages: packagesData },
      message: 'Gig updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const deleteGig = async (req, res, next) => {
  try {
    const gigId = req.params.id;
    const provider_id = req.user._id;

    const gig = await Gig.findById(gigId);
    if (!gig) {
      throw new NotFoundError('Gig not found');
    }

    if (gig.provider_id.toString() !== provider_id.toString()) {
      throw new ValidationError('Unauthorized to delete this gig');
    }

    if (gig.status === GIG_STATUS.ACTIVE) {
      throw new ValidationError('Cannot delete active gigs. Pause them first.');
    }

    await GigPackage.deleteMany({ gig_id: gig._id });
    await Gig.findByIdAndDelete(gigId);

    res.json({
      success: true,
      message: 'Gig deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const getProviderGigs = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const provider_id = req.user._id;

    if (req.user.role !== 'provider') {
      throw new ValidationError('Only providers can view their gigs');
    }

    const query = { provider_id };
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

export const submitGigForReview = async (req, res, next) => {
  try {
    const gigId = req.params.id;
    const provider_id = req.user._id;

    const gig = await Gig.findById(gigId);
    if (!gig) {
      throw new NotFoundError('Gig not found');
    }

    if (gig.provider_id.toString() !== provider_id.toString()) {
      throw new ValidationError('Unauthorized to submit this gig');
    }

    if (gig.status !== GIG_STATUS.DRAFT) {
      throw new ValidationError('Only draft gigs can be submitted for review');
    }

    const packages = await GigPackage.find({ gig_id: gig._id });
    if (packages.length === 0) {
      throw new ValidationError('Gig must have at least one package');
    }

    gig.status = GIG_STATUS.SUBMITTED;
    await gig.save();

    res.json({
      success: true,
      data: gig,
      message: 'Gig submitted for review'
    });
  } catch (error) {
    next(error);
  }
};

export const pauseGig = async (req, res, next) => {
  try {
    const gigId = req.params.id;
    const provider_id = req.user._id;

    const gig = await Gig.findById(gigId);
    if (!gig) {
      throw new NotFoundError('Gig not found');
    }

    if (gig.provider_id.toString() !== provider_id.toString()) {
      throw new ValidationError('Unauthorized to pause this gig');
    }

    if (gig.status !== GIG_STATUS.ACTIVE) {
      throw new ValidationError('Only active gigs can be paused');
    }

    gig.status = GIG_STATUS.PAUSED;
    await gig.save();

    res.json({
      success: true,
      data: gig,
      message: 'Gig paused successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const activateGig = async (req, res, next) => {
  try {
    const gigId = req.params.id;
    const provider_id = req.user._id;

    const gig = await Gig.findById(gigId);
    if (!gig) {
      throw new NotFoundError('Gig not found');
    }

    if (gig.provider_id.toString() !== provider_id.toString()) {
      throw new ValidationError('Unauthorized to activate this gig');
    }

    if (gig.status !== GIG_STATUS.PAUSED) {
      throw new ValidationError('Only paused gigs can be activated');
    }

    gig.status = GIG_STATUS.ACTIVE;
    await gig.save();

    res.json({
      success: true,
      data: gig,
      message: 'Gig activated successfully'
    });
  } catch (error) {
    next(error);
  }
};
