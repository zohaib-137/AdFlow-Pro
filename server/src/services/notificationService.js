import { Notification } from "../models/Notification.js";

export async function notifyUser(
  userId,
  { title, message, type = "info", link },
) {
  return Notification.create({ userId, title, message, type, link });
}
