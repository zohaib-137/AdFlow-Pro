import rateLimit from 'express-rate-limit';

const isDev = process.env.NODE_ENV !== 'production';
const disabled = process.env.DISABLE_RATE_LIMIT === 'true';

const rateLimitMessage = (error) => ({
  success: false,
  error,
});

/** Stricter limit for login/register only (brute-force protection) */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 200 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => disabled,
  message: rateLimitMessage('Too many login attempts, please try again in 15 minutes'),
});

/** General API limit — generous in development */
export const apiLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000,
  max: isDev
    ? Number(process.env.RATE_LIMIT_MAX || 5000)
    : Number(process.env.RATE_LIMIT_MAX || 300),
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => disabled || isDev,
  message: rateLimitMessage('Too many requests, please try again later'),
});
