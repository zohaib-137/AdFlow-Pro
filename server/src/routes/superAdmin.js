import { Router } from 'express';
import { z } from 'zod';
import slugify from 'slugify';
import { Package } from '../models/Package.js';
import { Category } from '../models/Category.js';
import { City } from '../models/City.js';
import { protect, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { ROLES } from '../constants/roles.js';

const router = Router();
router.use(protect, authorize(ROLES.SUPER_ADMIN));

router.post(
  '/packages',
  asyncHandler(async (req, res) => {
    const data = req.body;
    data.slug = slugify(data.name, { lower: true });
    const pkg = await Package.create(data);
    res.status(201).json(pkg);
  })
);

router.patch('/packages/:id', asyncHandler(async (req, res) => {
  const pkg = await Package.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(pkg);
}));

router.post('/categories', asyncHandler(async (req, res) => {
  const { name } = req.body;
  const cat = await Category.create({ name, slug: slugify(name, { lower: true }) });
  res.status(201).json(cat);
}));

router.post('/cities', asyncHandler(async (req, res) => {
  const { name } = req.body;
  const city = await City.create({ name, slug: slugify(name, { lower: true }) });
  res.status(201).json(city);
}));

export default router;
