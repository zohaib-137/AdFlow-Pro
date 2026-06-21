import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { ROLES } from '../constants/roles.js';

export function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || 'dev-secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export async function protect(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized' });
    }
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET || 'dev-secret');
    const user = await User.findById(decoded.id);
    if (!user || user.status !== 'active') {
      return res.status(401).json({ message: 'Not authorized' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Not authorized' });
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Not authorized' });
    const allowed = roles.flat();
    if (allowed.includes(req.user.role) || req.user.role === ROLES.SUPER_ADMIN) {
      return next();
    }
    return res.status(403).json({ message: 'Forbidden' });
  };
}

export function cronAuth(req, res, next) {
  const secret = req.headers['x-cron-secret'] || req.query.secret;
  if (secret !== (process.env.CRON_SECRET || 'dev-cron-secret')) {
    return res.status(403).json({ message: 'Invalid cron secret' });
  }
  next();
}
