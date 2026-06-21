import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import slugify from 'slugify';
import { connectDB } from './config/db.js';
import { User } from './models/User.js';
import { SellerProfile } from './models/SellerProfile.js';
import { Package } from './models/Package.js';
import { Category } from './models/Category.js';
import { City } from './models/City.js';
import { Ad } from './models/Ad.js';
import { AdMedia } from './models/AdMedia.js';
import { Payment } from './models/Payment.js';
import { LearningQuestion } from './models/LearningQuestion.js';
import { ROLES, AD_STATUS } from './constants/roles.js';
import { normalizeMediaUrl } from './services/mediaNormalizer.js';
import { computeRankScore } from './services/rankService.js';

const SAMPLE_IMAGES = [
  'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800',
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800',
  'https://images.unsplash.com/photo-1600585154340-be6162a9a0c2?w=800',
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
];

async function clear() {
  await Promise.all([
    User.deleteMany({}),
    SellerProfile.deleteMany({}),
    Package.deleteMany({}),
    Category.deleteMany({}),
    City.deleteMany({}),
    Ad.deleteMany({}),
    AdMedia.deleteMany({}),
    Payment.deleteMany({}),
    LearningQuestion.deleteMany({}),
  ]);
}

async function seed() {
  await connectDB();
  await Payment.collection.dropIndex('transaction_ref_1').catch(() => {});
  await clear();
  await Payment.collection.createIndex({ transactionRef: 1 }, { unique: true, sparse: true }).catch(() => {});

  const [client, mod, admin, superAdmin] = await User.create([
    { name: 'Ali Client', email: 'client@adflow.test', password: 'password123', role: ROLES.CLIENT },
    { name: 'Sara Moderator', email: 'mod@adflow.test', password: 'password123', role: ROLES.MODERATOR },
    { name: 'Omar Admin', email: 'admin@adflow.test', password: 'password123', role: ROLES.ADMIN },
    { name: 'Super Admin', email: 'super@adflow.test', password: 'password123', role: ROLES.SUPER_ADMIN },
  ]);

  const cities = await City.insertMany([
    { name: 'Karachi', slug: 'karachi' },
    { name: 'Lahore', slug: 'lahore' },
    { name: 'Islamabad', slug: 'islamabad' },
    { name: 'Dubai', slug: 'dubai' },
  ]);

  const categories = await Category.insertMany([
    { name: 'Real Estate', slug: 'real-estate' },
    { name: 'Vehicles', slug: 'vehicles' },
    { name: 'Electronics', slug: 'electronics' },
    { name: 'Services', slug: 'services' },
    { name: 'Jobs', slug: 'jobs' },
  ]);

  const packages = await Package.insertMany([
    {
      name: 'Basic',
      slug: 'basic',
      durationDays: 7,
      homepageVisibility: false,
      weight: 1,
      isFeaturedEligible: false,
      refreshRule: 'none',
      price: 999,
      description: '7-day listing, standard visibility',
    },
    {
      name: 'Standard',
      slug: 'standard',
      durationDays: 15,
      homepageVisibility: false,
      weight: 2,
      isFeaturedEligible: true,
      refreshRule: 'manual',
      price: 2499,
      description: '15-day listing with category priority',
    },
    {
      name: 'Premium',
      slug: 'premium',
      durationDays: 30,
      homepageVisibility: true,
      weight: 3,
      isFeaturedEligible: true,
      refreshRule: 'auto',
      refreshIntervalDays: 3,
      price: 4999,
      description: '30-day homepage placement with auto refresh',
    },
  ]);

  await SellerProfile.create({
    user: client._id,
    displayName: 'Ali Traders',
    businessName: 'Ali Traders PK',
    phone: '+923001234567',
    city: cities[0]._id,
    isVerified: true,
  });

  await LearningQuestion.insertMany([
    { question: 'What does RBAC stand for?', answer: 'Role-Based Access Control', topic: 'security', difficulty: 'easy' },
    { question: 'Which HTTP method is idempotent for updates?', answer: 'PUT/PATCH (partial)', topic: 'api', difficulty: 'medium' },
    { question: 'What is the CAP theorem about?', answer: 'Consistency, Availability, Partition tolerance trade-offs', topic: 'databases', difficulty: 'hard' },
  ]);

  const titles = [
    'Luxury Apartment DHA Phase 6',
    '2022 Honda Civic RS Turbo',
    'MacBook Pro M3 — Like New',
    'Plumber & Electrician Services',
    'Senior React Developer Remote',
    'Commercial Plot Bahria Town',
    'Toyota Fortuner 2021 White',
    'iPhone 15 Pro Max 256GB',
    'Wedding Photography Package',
    'Marketing Manager — Fintech',
    'Studio Flat Clifton Sea View',
    'Suzuki Alto 2019 Automatic',
    'Gaming PC RTX 4070 Build',
    'AC Repair & Gas Refill',
    'Data Analyst Internship',
    'Villa for Rent Arabian Ranches',
    'Mercedes C200 AMG Line',
    'Samsung 65" OLED TV',
    'Home Cleaning Weekly Plan',
    'DevOps Engineer — Hybrid',
    '2 Bed Apartment Gulberg',
    'Yamaha YBR 125 2023',
    'Sony WH-1000XM5 Headphones',
    'Graphic Design Freelance',
    'Full Stack Bootcamp Graduate',
  ];

  const statuses = [
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
    AD_STATUS.UNDER_REVIEW,
    AD_STATUS.PAYMENT_PENDING,
    AD_STATUS.PAYMENT_SUBMITTED,
    AD_STATUS.SCHEDULED,
    AD_STATUS.EXPIRED,
    AD_STATUS.REJECTED,
    AD_STATUS.DRAFT,
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
    AD_STATUS.PUBLISHED,
  ];

  let published = 0;
  for (let i = 0; i < titles.length; i++) {
    const pkg = packages[i % 3];
    const status = statuses[i];
    const slug = slugify(`${titles[i]}-${i}`, { lower: true });
    const now = new Date();
    const publishAt =
      status === AD_STATUS.PUBLISHED || status === AD_STATUS.SCHEDULED
        ? new Date(now.getTime() - (i % 5) * 86400000)
        : undefined;
    const expireAt =
      status === AD_STATUS.PUBLISHED
        ? new Date(now.getTime() + pkg.durationDays * 86400000)
        : status === AD_STATUS.EXPIRED
          ? new Date(now.getTime() - 86400000)
          : status === AD_STATUS.SCHEDULED
            ? new Date(now.getTime() + pkg.durationDays * 86400000)
            : undefined;

    const ad = await Ad.create({
      user: client._id,
      package: pkg._id,
      title: titles[i],
      slug,
      category: categories[i % categories.length]._id,
      city: cities[i % cities.length]._id,
      description: `${titles[i]} — detailed description for demo listing #${i + 1}. Contact seller for more info.`,
      status,
      publishAt: status === AD_STATUS.SCHEDULED ? new Date(now.getTime() + 2 * 86400000) : publishAt,
      expireAt,
      isFeatured: i % 7 === 0 && status === AD_STATUS.PUBLISHED,
      rankScore: status === AD_STATUS.PUBLISHED ? computeRankScore({ isFeatured: i % 7 === 0, publishAt, rankBoost: 0 }, pkg) : 0,
    });

    const normalized = normalizeMediaUrl(SAMPLE_IMAGES[i % SAMPLE_IMAGES.length]);
    await AdMedia.create({
      ad: ad._id,
      ...normalized,
      sortOrder: 0,
    });

    if ([AD_STATUS.PAYMENT_SUBMITTED, AD_STATUS.PUBLISHED, AD_STATUS.SCHEDULED, AD_STATUS.EXPIRED].includes(status)) {
      await Payment.create({
        listingId: ad._id,
        clientId: client._id,
        packageId: pkg._id,
        amount: pkg.price,
        method: 'bank_transfer',
        transactionRef: `TXN-SEED-${1000 + i}`,
        senderName: 'Ali Client',
        proofUrl: SAMPLE_IMAGES[i % SAMPLE_IMAGES.length],
        screenshotUrl: SAMPLE_IMAGES[i % SAMPLE_IMAGES.length],
        status: status === AD_STATUS.PAYMENT_SUBMITTED ? 'pending' : 'verified',
        verifiedBy: status !== AD_STATUS.PAYMENT_SUBMITTED ? admin._id : undefined,
        verifiedAt: status !== AD_STATUS.PAYMENT_SUBMITTED ? now : undefined,
      });
    }

    if (status === AD_STATUS.PUBLISHED) published++;
  }

  console.log('Seed complete.');
  console.log('Demo accounts (password: password123):');
  console.log('  client@adflow.test — Client');
  console.log('  mod@adflow.test — Moderator');
  console.log('  admin@adflow.test — Admin');
  console.log('  super@adflow.test — Super Admin');
  console.log(`  ${titles.length} ads (${published} published)`);
  await mongoose.disconnect();
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
