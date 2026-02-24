/**
 * Notification Service for Socket.io events and Database
 * Handles real-time notifications with sound alerts and database persistence
 */

const Notification = require("../models/notifications");

const sendProductNotification = async (io, product, userId) => {
  const notificationMessage = `${product.productName} has been added to the store`;

  // Save to database
  try {
    const newNotification = new Notification({
      message: notificationMessage,
      actionType: "product:added",
      userId: userId,
      relatedData: {
        productId: product._id,
        additionalInfo: {
          productName: product.productName,
          price: product.finalPrice || product.price,
        },
      },
    });
    await newNotification.save();
    console.log("Notification saved to database:", newNotification._id);
  } catch (error) {
    console.error("Error saving product notification to database:", error);
  }

  const notification = {
    type: "product:added",
    title: "New Product Added",
    message: notificationMessage,
    product: {
      id: product._id,
      name: product.productName,
      price: product.finalPrice || product.price,
      image: product.productImage,
    },
    timestamp: new Date(),
    sound: true,
  };

  // Broadcast to all connected clients
  io.emit("notification", notification);
  console.log("Product notification sent:", notification);
};

const sendOrderNotification = async (io, order, userId = null) => {
  const notificationMessage = `Order #${order._id.toString().slice(-8).toUpperCase()} has been placed`;

  // Save to database
  try {
    const newNotification = new Notification({
      message: notificationMessage,
      actionType: "order:created",
      userId: userId || order.userId,
      relatedData: {
        orderId: order._id,
        additionalInfo: {
          totalAmount: order.totalAmount,
          itemCount: order.items.length,
          customerName: order.customer.name,
        },
      },
    });
    await newNotification.save();
    console.log("Notification saved to database:", newNotification._id);
  } catch (error) {
    console.error("Error saving order notification to database:", error);
  }

  const notification = {
    type: "order:created",
    title: "Order Placed Successfully",
    message: notificationMessage,
    order: {
      id: order._id,
      totalAmount: order.totalAmount,
      itemCount: order.items.length,
      customerName: order.customer.name,
    },
    timestamp: new Date(),
    sound: true,
  };

  // Send to all clients (admin can see all new orders)
  io.emit("notification", notification);

  // If there's a userId, also send to that specific user's room
  if (userId) {
    io.to(`user:${userId}`).emit("notification", {
      ...notification,
      personal: true,
    });
  }

  console.log("Order notification sent:", notification);
};

const sendOrderStatusNotification = async (io, order, oldStatus, newStatus, userId = null) => {
  const statusMessages = {
    pending: "Your order is pending processing",
    processing: "Your order is being prepared",
    shipped: "Your order has been shipped",
    delivered: "Your order has been delivered",
    cancelled: "Your order has been cancelled",
  };

  const notificationMessage = `Order #${order._id.toString().slice(-8).toUpperCase()}: ${statusMessages[newStatus] || newStatus}`;

  // Save to database
  try {
    const newNotification = new Notification({
      message: notificationMessage,
      actionType: "order:statusChanged",
      userId: userId || order.userId,
      relatedData: {
        orderId: order._id,
        oldStatus,
        newStatus,
        additionalInfo: {
          customerName: order.customer.name,
        },
      },
    });
    await newNotification.save();
    console.log("Notification saved to database:", newNotification._id);
  } catch (error) {
    console.error("Error saving order status notification to database:", error);
  }

  const notification = {
    type: "order:statusChanged",
    title: `Order Status Updated`,
    message: notificationMessage,
    order: {
      id: order._id,
      oldStatus,
      newStatus,
      customerName: order.customer.name,
    },
    timestamp: new Date(),
    sound: true,
  };

  // Broadcast to all admin clients
  io.emit("notification:admin", notification);

  // Send to specific user if provided
  if (userId) {
    io.to(`user:${userId}`).emit("notification", {
      ...notification,
      personal: true,
    });
  }

  console.log("Order status notification sent:", notification);
};

const sendPaymentStatusNotification = async (io, order, oldStatus, newStatus, userId = null) => {
  const paymentMessages = {
    pending: "Payment is pending",
    paid: "Payment confirmed",
    failed: "Payment failed",
    refunded: "Payment refunded",
  };

  const notificationMessage = `Order #${order._id.toString().slice(-8).toUpperCase()}: ${paymentMessages[newStatus] || newStatus}`;

  // Save to database
  try {
    const newNotification = new Notification({
      message: notificationMessage,
      actionType: "payment:statusChanged",
      userId: userId || order.userId,
      relatedData: {
        orderId: order._id,
        oldStatus,
        newStatus,
        additionalInfo: {
          totalAmount: order.totalAmount,
        },
      },
    });
    await newNotification.save();
    console.log("Notification saved to database:", newNotification._id);
  } catch (error) {
    console.error("Error saving payment notification to database:", error);
  }

  const notification = {
    type: "payment:statusChanged",
    title: "Payment Status Updated",
    message: notificationMessage,
    order: {
      id: order._id,
      paymentOldStatus: oldStatus,
      paymentNewStatus: newStatus,
      totalAmount: order.totalAmount,
    },
    timestamp: new Date(),
    sound: newStatus === "paid",
  };

  // Broadcast to all admin clients
  io.emit("notification:admin", notification);

  // Send to specific user if provided
  if (userId) {
    io.to(`user:${userId}`).emit("notification", notification);
  }

  console.log("Payment status notification sent:", notification);
};

module.exports = {
  sendProductNotification,
  sendOrderNotification,
  sendOrderStatusNotification,
  sendPaymentStatusNotification,
};
