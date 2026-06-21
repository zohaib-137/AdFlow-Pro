# AdFlow Pro Backend

MERN Stack Backend API for AdFlow Pro Marketplace

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file:
```bash
cp .env.example .env
```

3. Update `.env` with your MongoDB URI and JWT secret

4. Seed database:
```bash
npm run seed
```

5. Start server:
```bash
npm run dev
```

## Default Users (after seeding)

- **Client**: client@taskflow.com / Password123
- **Provider**: provider@taskflow.com / Password123
- **Moderator**: moderator@taskflow.com / Password123
- **Admin**: admin@taskflow.com / Password123

## API Endpoints

### Auth
- POST `/api/auth/register` - Register
- POST `/api/auth/login` - Login
- GET `/api/auth/me` - Get current user

### Public
- GET `/api/categories` - Get categories
- GET `/api/gigs` - Browse gigs
- GET `/api/gigs/:slug` - Get gig details

## MongoDB Compass

Connect using: `mongodb://localhost:27017/adflow-pro`
