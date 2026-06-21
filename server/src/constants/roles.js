export const ROLES = {
  CLIENT: "client",
  MODERATOR: "moderator",
  ADMIN: "admin",
  SUPER_ADMIN: "super_admin",
};

export const AD_STATUS = {
  DRAFT: "draft",
  SUBMITTED: "submitted",
  UNDER_REVIEW: "under_review",
  REJECTED: "rejected",
  PAYMENT_PENDING: "payment_pending",
  PAYMENT_SUBMITTED: "payment_submitted",
  PAYMENT_VERIFIED: "payment_verified",
  SCHEDULED: "scheduled",
  PUBLISHED: "published",
  EXPIRED: "expired",
  ARCHIVED: "archived",
};

export const PUBLIC_STATUSES = [AD_STATUS.PUBLISHED];
