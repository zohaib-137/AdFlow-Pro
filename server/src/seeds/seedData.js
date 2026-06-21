import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Category from '../models/Category.js';
import Gig from '../models/Gig.js';
import GigPackage from '../models/GigPackage.js';
import ProviderProfile from '../models/ProviderProfile.js';

dotenv.config();

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    await User.deleteMany({});
    await Category.deleteMany({});
    await Gig.deleteMany({});
    await GigPackage.deleteMany({});
    await ProviderProfile.deleteMany({});
    console.log('🗑️  Cleared existing data');

    const users = await User.create([
      { name: 'Alex Johnson', email: 'client@taskflow.com', password_hash: 'Password123', role: 'client' },
      { name: 'Sarah Mitchell', email: 'provider@taskflow.com', password_hash: 'Password123', role: 'provider' },
      { name: 'David Chen', email: 'moderator@taskflow.com', password_hash: 'Password123', role: 'moderator' },
      { name: 'Rachel Adams', email: 'admin@taskflow.com', password_hash: 'Password123', role: 'admin' },
      { name: 'Emily Brown', email: 'emily@taskflow.com', password_hash: 'Password123', role: 'provider' },
      { name: 'James Wilson', email: 'james@taskflow.com', password_hash: 'Password123', role: 'provider' }
    ]);
    console.log(`✅ Created ${users.length} users`);

    await ProviderProfile.create([
      { user_id: users[1]._id, display_name: 'Sarah M.', business_name: 'Mitchell Design Studio', skills: ['UI/UX', 'Figma'], city: 'New York', rating: 4.9, completed_orders: 142, is_verified: true, bio: 'Award-winning designer' },
      { user_id: users[4]._id, display_name: 'Emily B.', business_name: 'Code Wizards', skills: ['React', 'Node.js'], city: 'London', rating: 4.8, completed_orders: 89, is_verified: true, bio: 'Full-stack developer' },
      { user_id: users[5]._id, display_name: 'James W.', business_name: 'WordCraft Pro', skills: ['Copywriting', 'SEO'], city: 'Toronto', rating: 4.7, completed_orders: 215, is_verified: true, bio: 'Professional content writer' }
    ]);
    console.log('✅ Created provider profiles');

    const categories = await Category.create([
      { name: 'Design & Creative', slug: 'design-creative', icon: '🎨', gig_count: 0, color: '#8B5CF6' },
      { name: 'Development & IT', slug: 'development-it', icon: '💻', gig_count: 0, color: '#3B82F6' },
      { name: 'Writing & Content', slug: 'writing-content', icon: '✍️', gig_count: 0, color: '#10B981' },
      { name: 'Digital Marketing', slug: 'digital-marketing', icon: '📢', gig_count: 0, color: '#F59E0B' },
      { name: 'Data & Analytics', slug: 'data-analytics', icon: '📊', gig_count: 0, color: '#06B6D4' }
    ]);
    console.log(`✅ Created ${categories.length} categories`);

    const gigs = await Gig.create([
      {
        provider_id: users[1]._id,
        provider_name: users[1].name,
        provider_avatar: users[1].avatar,
        provider_rating: 4.9,
        title: 'I will design a stunning UI/UX for your mobile app',
        slug: 'stunning-mobile-ui-ux-design',
        category_id: categories[0]._id,
        category_name: categories[0].name,
        description: 'Professional UI/UX design for mobile applications using Figma. I will deliver wireframes, high-fidelity mockups, and a complete design system.',
        status: 'active',
        featured: true,
        rating_avg: 4.9,
        review_count: 48,
        starting_price: 149,
        delivery_days: 7,
        tags: ['UI/UX', 'Figma', 'Mobile', 'App Design'],
        thumbnail: 'https://images.unsplash.com/photo-1545235617-9465d2a55698?w=400&h=250&fit=crop'
      },
      {
        provider_id: users[4]._id,
        provider_name: users[4].name,
        provider_avatar: users[4].avatar,
        provider_rating: 4.8,
        title: 'I will build a full-stack MERN web application for your business',
        slug: 'full-stack-mern-web-application',
        category_id: categories[1]._id,
        category_name: categories[1].name,
        description: 'Expert MERN stack development with React, Node.js, Express, and MongoDB. Building scalable, secure, and production-ready applications.',
        status: 'active',
        featured: true,
        rating_avg: 4.8,
        review_count: 32,
        starting_price: 299,
        delivery_days: 14,
        tags: ['MERN', 'React', 'Node.js', 'MongoDB'],
        thumbnail: 'https://images.unsplash.com/photo-1555066931-4365d14431b9?w=400&h=250&fit=crop'
      },
      {
        provider_id: users[5]._id,
        provider_name: users[5].name,
        provider_avatar: users[5].avatar,
        provider_rating: 4.7,
        title: 'I will write SEO-optimized blog posts and articles for your website',
        slug: 'seo-optimized-blog-posts-articles',
        category_id: categories[2]._id,
        category_name: categories[2].name,
        description: 'Professional content writing with SEO optimization. Drive organic traffic with well-researched, engaging articles that rank.',
        status: 'active',
        featured: false,
        rating_avg: 4.7,
        review_count: 78,
        starting_price: 49,
        delivery_days: 3,
        tags: ['SEO', 'Blog', 'Content', 'Writing'],
        thumbnail: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=400&h=250&fit=crop'
      }
    ]);
    console.log(`✅ Created ${gigs.length} gigs`);

    for (const gig of gigs) {
      await GigPackage.create([
        { gig_id: gig._id, name: 'Basic', price: gig.starting_price, delivery_days: gig.delivery_days, revisions: 2, features: ['Basic features', 'Standard delivery', '2 revisions'] },
        { gig_id: gig._id, name: 'Standard', price: gig.starting_price * 2, delivery_days: gig.delivery_days + 5, revisions: 5, features: ['All Basic features', 'Priority support', '5 revisions', 'Source files'] },
        { gig_id: gig._id, name: 'Premium', price: gig.starting_price * 3.5, delivery_days: gig.delivery_days + 14, revisions: 10, features: ['All Standard features', 'Unlimited revisions', 'Express delivery', '30 days support'] }
      ]);
    }
    console.log('✅ Created gig packages');

    await Category.updateMany({}, [{ $set: { gig_count: { $size: { $filter: { input: gigs, cond: { $eq: ['$$this.category_id', '$_id'] } } } } } }]);

    console.log('✅ Seed completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
};

seedData();
