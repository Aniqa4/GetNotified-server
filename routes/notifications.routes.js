const express = require("express");
const router = express.Router();
const controller = require("../controllers/notifications.controller");
const authenticateToken = require("../middleware/authenticateToken");

/**
 * @swagger
 * tags:
 *   name: Notifications
 *   description: User notifications
 */

/**
 * @swagger
 * /notifications:
 *   post:
 *     tags: [Notifications]
 *     summary: Create a notification manually (admin/testing)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [message, actionType, userId]
 *             properties:
 *               message: { type: string }
 *               actionType:
 *                 type: string
 *                 enum: [product:added, order:created, order:statusChanged, payment:statusChanged, other]
 *               userId: { type: string }
 *               relatedData: { type: object }
 *     responses:
 *       201:
 *         description: Notification created
 *   get:
 *     tags: [Notifications]
 *     summary: Get all notifications for the logged-in user (paginated)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/page'
 *       - $ref: '#/components/parameters/limit'
 *     responses:
 *       200:
 *         description: Paginated notifications
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 notifications:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Notification'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
router.post("/notifications", authenticateToken, controller.createNotification);
router.get("/notifications/", authenticateToken, controller.getNotifications);

/**
 * @swagger
 * /notifications/unread-count:
 *   get:
 *     tags: [Notifications]
 *     summary: Get unread notification count for the logged-in user
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Unread count
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 unreadCount: { type: integer }
 */
router.get("/notifications/unread-count", authenticateToken, controller.getUnreadCount);

/**
 * @swagger
 * /notifications/by-type:
 *   get:
 *     tags: [Notifications]
 *     summary: Get notifications filtered by action type (paginated)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: actionType
 *         required: true
 *         schema:
 *           type: string
 *           enum: [product:added, order:created, order:statusChanged, payment:statusChanged, other]
 *       - $ref: '#/components/parameters/page'
 *       - $ref: '#/components/parameters/limit'
 *     responses:
 *       200:
 *         description: Paginated notifications by type
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 notifications:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Notification'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
router.get("/notifications/by-type", authenticateToken, controller.getNotificationsByType);

/**
 * @swagger
 * /notifications/{notificationId}/read:
 *   put:
 *     tags: [Notifications]
 *     summary: Mark a notification as read
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: notificationId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Notification marked as read
 *       404:
 *         description: Notification not found
 */
router.put("/notifications/:notificationId/read", authenticateToken, controller.markAsRead);

/**
 * @swagger
 * /notifications/read-all:
 *   put:
 *     tags: [Notifications]
 *     summary: Mark all notifications as read
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All notifications marked as read
 */
router.put("/notifications/read-all", authenticateToken, controller.markAllAsRead);

/**
 * @swagger
 * /notifications/{notificationId}:
 *   delete:
 *     tags: [Notifications]
 *     summary: Delete a notification
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: notificationId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Notification deleted
 *       404:
 *         description: Notification not found
 */
router.delete("/notifications/:notificationId", authenticateToken, controller.deleteNotification);

module.exports = router;
