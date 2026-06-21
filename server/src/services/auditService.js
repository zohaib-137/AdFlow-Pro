import { AuditLog } from '../models/AuditLog.js';
import { AdStatusHistory } from '../models/AdStatusHistory.js';

export async function logAudit({ actor, actionType, targetType, targetId, oldValue, newValue }) {
  await AuditLog.create({
    actor,
    actionType,
    targetType,
    targetId,
    oldValue,
    newValue,
  });
}

export async function logStatusChange({ adId, previousStatus, newStatus, changedBy, note }) {
  await AdStatusHistory.create({
    ad: adId,
    previousStatus,
    newStatus,
    changedBy,
    note,
  });
}
