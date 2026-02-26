const Notification = require("../models/notifications");

// Get all notifications for a user
exports.getNotifications = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const parsedLimit = parseInt(req.query.limit) || 20;
    const parsedPage = parseInt(req.query.page) || 1;
    const skip = (parsedPage - 1) * parsedLimit;

    const userId = new mongoose.Types.ObjectId(req.user.id);

    const notifications = await Notification.find({ userId })
      .sort({ createdAt: -1 })
      .limit(parsedLimit)
      .skip(skip)
      .populate("userId", "name email");

    const total = await Notification.countDocuments({ userId });

    res.status(200).json({
      success: true,
      notifications,
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        pages: Math.ceil(total / parsedLimit),
      },
    });
  } catch (error) {
    console.error("Get Notifications Error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching notifications",
      error: error.message,
    });
  }
};

// Get unread notifications count
exports.getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;

    const unreadCount = await Notification.countDocuments({
      userId,
      isRead: false,
    });

    res.status(200).json({
      success: true,
      unreadCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching unread count",
      error: error.message,
    });
  }
};

// Mark notification as read
exports.markAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user.id;

    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, userId },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Notification marked as read",
      notification,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating notification",
      error: error.message,
    });
  }
};

// Mark all notifications as read for a user
exports.markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;

    await Notification.updateMany({ userId, isRead: false }, { isRead: true });

    res.status(200).json({
      success: true,
      message: "All notifications marked as read",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating notifications",
      error: error.message,
    });
  }
};

// Delete a notification
exports.deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user.id;

    const notification = await Notification.findOneAndDelete({
      _id: notificationId,
      userId,
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Notification deleted",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting notification",
      error: error.message,
    });
  }
};

// Create a new notification (manual/post)
// Useful for testing or allowing admins to seed notifications. Normal
// events (product added, order created etc.) already call the
// notification service which persists to the database for you.
exports.createNotification = async (req, res) => {
  try {
    const { message, actionType, userId, relatedData } = req.body;

    if (!message || !actionType || !userId) {
      return res.status(400).json({
        success: false,
        message: "message, actionType and userId are required",
      });
    }

    const newNotification = new Notification({
      message,
      actionType,
      userId,
      relatedData,
    });

    await newNotification.save();

    res.status(201).json({
      success: true,
      notification: newNotification,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error creating notification",
      error: error.message,
    });
  }
};

// Get notifications by action type
exports.getNotificationsByType = async (req, res) => {
  try {
    const userId = req.user.id;
    const { actionType, limit = 20, page = 1 } = req.query;

    const skip = (page - 1) * limit;

    const notifications = await Notification.find({
      userId,
      actionType,
    })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip)
      .populate("userId", "name email");

    const total = await Notification.countDocuments({
      userId,
      actionType,
    });

    res.status(200).json({
      success: true,
      notifications,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching notifications by type",
      error: error.message,
    });
  }
};
