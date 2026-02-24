const express = require("express");
const router = express.Router();
const controller = require("../controllers/notifications.controller");
const authenticateToken = require("../middleware/authenticateToken");

// Protected routes (requires authentication)

// Get all notifications for logged-in user
router.get("/", authenticateToken, controller.getNotifications);

// Get unread notifications count
router.get("/unread-count", authenticateToken, controller.getUnreadCount);

// Get notifications by action type
router.get("/by-type", authenticateToken, controller.getNotificationsByType);

// Mark a specific notification as read
router.put("/:notificationId/read", authenticateToken, controller.markAsRead);

// Mark all notifications as read
router.put("/read-all", authenticateToken, controller.markAllAsRead);

// Delete a notification
router.delete("/:notificationId", authenticateToken, controller.deleteNotification);

module.exports = router;
