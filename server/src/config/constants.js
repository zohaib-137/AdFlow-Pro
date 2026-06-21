export const USER_ROLES = {
  CLIENT: 'client',
  PROVIDER: 'provider',
  MODERATOR: 'moderator',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin'
};

export const USER_STATUS = {
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  PENDING: 'pending'
};

export const GIG_STATUS = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  UNDER_REVIEW: 'under_review',
  APPROVED: 'approved',
  ACTIVE: 'active',
  REJECTED: 'rejected',
  PAUSED: 'paused'
};

export const ORDER_STATUS = {
  ORDER_PLACED: 'order_placed',
  PAYMENT_PENDING: 'payment_pending',
  PAYMENT_VERIFIED: 'payment_verified',
  IN_PROGRESS: 'in_progress',
  DELIVERED: 'delivered',
  REVISION_REQUESTED: 'revision_requested',
  COMPLETED: 'completed',
  CLOSED: 'closed',
  CANCELLED: 'cancelled',
  ARCHIVED: 'archived'
};

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  VERIFIED: 'verified',
  REJECTED: 'rejected'
};

export const PAYMENT_METHODS = ['bank_transfer', 'card', 'paypal', 'crypto'];

export const PACKAGE_NAMES = ['Basic', 'Standard', 'Premium'];

export const NOTIFICATION_TYPES = ['order', 'payment', 'review', 'system', 'moderation'];

export const DISPUTE_STATUS = {
  OPEN: 'open',
  UNDER_REVIEW: 'under_review',
  RESOLVED: 'resolved',
  CLOSED: 'closed'
};
