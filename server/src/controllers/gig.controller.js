import Gig from '../models/Gig.js';
import GigPackage from '../models/GigPackage.js';
import Category from '../models/Category.js';
import { NotFoundError } from '../middleware/error.middleware.js';

export const getPublicGigs = async (req, res, next) => {
  try {
    const { 
      q, category, min_price, max_price, max_delivery, min_rating, 
      sort = 'relevance', page = 1, limit = 20 
    } = req.query;

    const query = { status: 'active' };

    if (q) {
      query.$or = [
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { tags: { $in: [new RegExp(q, 'i')] } }
      ];
    }

    if (category) query.category_id = category;
    if (min_price) query.starting_price = { $gte: Number(min_price) };
    if (max_price) query.starting_price = { ...query.starting_price, $lte: Number(max_price) };
    if (max_delivery) query.delivery_days = { $lte: Number(max_delivery) };
    if (min_rating) query.rating_avg = { $gte: Number(min_rating) };

    let sortOption = {};
    switch (sort) {
      case 'rating': sortOption = { rating_avg: -1 }; break;
      case 'price_asc': sortOption = { starting_price: 1 }; break;
      case 'price_desc': sortOption = { starting_price: -1 }; break;
      case 'newest': sortOption = { created_at: -1 }; break;
      default: sortOption = { featured: -1, rating_avg: -1 };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const gigs = await Gig.find(query)
      .sort(sortOption)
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

export const getGigBySlug = async (req, res, next) => {
  try {
    const gig = await Gig.findOne({ slug: req.params.slug, status: 'active' });
    if (!gig) {
      throw new NotFoundError('Gig not found');
    }

    const packages = await GigPackage.find({ gig_id: gig._id }).sort({ price: 1 });

    res.json({
      success: true,
      data: { ...gig.toObject(), packages }
    });
  } catch (error) {
    next(error);
  }
};

export const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ is_active: true }).sort({ name: 1 }).lean();
    res.json({
      success: true,
      data: categories.map((cat) => ({
        ...cat,
        _id: cat._id.toString(),
      })),
    });
  } catch (error) {
    next(error);
  }
};
