import { Router } from 'express';
import slugify from 'slugify';
import { Package } from '../models/Package.js';
import { Category } from '../models/Category.js';
import { City } from '../models/City.js';
import { Ad } from '../models/Ad.js';
import { AdMedia } from '../models/AdMedia.js';
import { SellerProfile } from '../models/SellerProfile.js';
import { LearningQuestion } from '../models/LearningQuestion.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { publicAdFilter } from '../services/adWorkflow.js';
import { verifyToken } from '../config/jwt.js';
import { PLACEHOLDER_THUMBNAIL } from '../services/mediaNormalizer.js';

const router = Router();

router.get(
  '/packages',
  asyncHandler(async (req, res) => {
    const packages = await Package.find({ isActive: true }).sort({ price: 1 });
    res.json(packages);
  })
);

router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const categories = await Category.find({ isActive: true }).sort({ name: 1 });
    res.json(categories);
  })
);

router.get(
  '/cities',
  asyncHandler(async (req, res) => {
    const cities = await City.find({ isActive: true }).sort({ name: 1 });
    res.json(cities);
  })
);

router.get(
  '/ads',
  asyncHandler(async (req, res) => {
    const {
      q,
      category,
      city,
      sort = 'rank',
      page = 1,
      limit = 12,
      featured,
    } = req.query;

    const filter = { ...publicAdFilter };
    if (category) filter.category = category;
    if (city) filter.city = city;
    if (featured === 'true') filter.isFeatured = true;
    if (q) {
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
      ];
    }

    const sortMap = {
      rank: { isFeatured: -1, rankScore: -1, publishAt: -1 },
      newest: { publishAt: -1 },
      oldest: { publishAt: 1 },
    };

    const skip = (Number(page) - 1) * Number(limit);
    // attempt to decode auth token if present (optional)
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
    const decoded = token ? verifyToken(token) : null;
    const decodedUserId = decoded?.id || decoded?.userId || null;

    const [ads, total] = await Promise.all([
      Ad.find(filter)
        .populate('category', 'name slug')
        .populate('city', 'name slug')
        .populate('package', 'name slug weight')
        .populate('user', '_id')
        .sort(sortMap[sort] || sortMap.rank)
        .skip(skip)
        .limit(Number(limit)),
      Ad.countDocuments(filter),
    ]);

    const mediaByAd = await getMediaMap(ads.map((a) => a._id));
    res.json({
      ads: ads.map((a) => formatAdListItem(a, mediaByAd[a._id.toString()], decodedUserId)),
      pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / limit) },
    });
  })
);

router.get(
  '/ads/category/:slug',
  asyncHandler(async (req, res) => {
    const cat = await Category.findOne({ slug: req.params.slug, isActive: true });
    if (!cat) return res.status(404).json({ message: 'Category not found' });
    req.query.category = cat._id.toString();
    return router.handle({ ...req, url: '/ads', method: 'GET' }, res);
  })
);

router.get(
  '/ads/city/:slug',
  asyncHandler(async (req, res) => {
    const c = await City.findOne({ slug: req.params.slug, isActive: true });
    if (!c) return res.status(404).json({ message: 'City not found' });
    const filter = { ...publicAdFilter, city: c._id };
    const ads = await Ad.find(filter)
      .populate('category', 'name slug')
      .populate('city', 'name slug')
      .populate('package', 'name')
      .sort({ isFeatured: -1, rankScore: -1 })
      .limit(50);
    const mediaByAd = await getMediaMap(ads.map((a) => a._id));
    res.json({
      city: c,
      ads: ads.map((a) => formatAdListItem(a, mediaByAd[a._id.toString()])),
    });
  })
);

router.get(
  '/ads/:slug',
  asyncHandler(async (req, res) => {
    const ad = await Ad.findOne({ slug: req.params.slug, ...publicAdFilter })
      .populate('category', 'name slug')
      .populate('city', 'name slug')
      .populate('package', 'name slug durationDays weight')
      .populate('user', 'name email');

    if (!ad) return res.status(404).json({ message: 'Ad not found' });

    const media = await AdMedia.find({ ad: ad._id }).sort({ sortOrder: 1 });
    const seller = await SellerProfile.findOne({ user: ad.user._id }).populate('city', 'name');

    res.json({
      ad: {
        ...ad.toObject(),
        media: media.map((m) => ({
          ...m.toObject(),
          displayThumbnail: m.thumbnailUrl || PLACEHOLDER_THUMBNAIL,
        })),
      },
      seller,
    });
  })
);

router.get(
  '/questions/random',
  asyncHandler(async (req, res) => {
    const count = await LearningQuestion.countDocuments({ isActive: true });
    if (!count) return res.json(null);
    const random = Math.floor(Math.random() * count);
    const question = await LearningQuestion.findOne({ isActive: true }).skip(random);
    res.json({ question: question.question, topic: question.topic, difficulty: question.difficulty });
  })
);

async function getMediaMap(adIds) {
  const media = await AdMedia.find({ ad: { $in: adIds } }).sort({ sortOrder: 1 });
  const map = {};
  for (const m of media) {
    const key = m.ad.toString();
    if (!map[key]) map[key] = m;
  }
  return map;
}

function formatAdListItem(ad, primaryMedia, decodedUserId = null) {
  const ownerId = ad.user?._id ? ad.user._id.toString() : null;
  return {
    id: ad._id,
    title: ad.title,
    slug: ad.slug,
    description: ad.description?.slice(0, 160),
    category: ad.category,
    city: ad.city,
    package: ad.package,
    isFeatured: ad.isFeatured,
    publishAt: ad.publishAt,
    expireAt: ad.expireAt,
    rankScore: ad.rankScore,
    thumbnail: primaryMedia?.thumbnailUrl || PLACEHOLDER_THUMBNAIL,
    isOwner: decodedUserId && ownerId && decodedUserId.toString() === ownerId,
    ownerId,
  };
}

export default router;
