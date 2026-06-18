const Notification = require("../models/notifications");

const sendProductNotification = async (product, userId) => {
  try {
    await Notification.create({
      message: `${product.productName} has been added to the store`,
      actionType: "product:added",
      userId,
      relatedData: {
        productId: product._id,
        additionalInfo: {
          productName: product.productName,
          price: product.finalPrice || product.price,
        },
      },
    });
  } catch (error) {
    console.error("Error saving product notification:", error);
  }
};

const sendOrderNotification = async (order, userId = null) => {
  try {
    await Notification.create({
      message: `Order #${order._id.toString().slice(-8).toUpperCase()} has been placed`,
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
  } catch (error) {
    console.error("Error saving order notification:", error);
  }
};

const sendOrderStatusNotification = async (order, oldStatus, newStatus, userId = null) => {
  const statusMessages = {
    pending: "Your order is pending processing",
    processing: "Your order is being prepared",
    shipped: "Your order has been shipped",
    delivered: "Your order has been delivered",
    cancelled: "Your order has been cancelled",
  };

  try {
    await Notification.create({
      message: `Order #${order._id.toString().slice(-8).toUpperCase()}: ${statusMessages[newStatus] || newStatus}`,
      actionType: "order:statusChanged",
      userId: userId || order.userId,
      relatedData: {
        orderId: order._id,
        oldStatus,
        newStatus,
        additionalInfo: { customerName: order.customer.name },
      },
    });
  } catch (error) {
    console.error("Error saving order status notification:", error);
  }
};

const sendPaymentStatusNotification = async (order, oldStatus, newStatus, userId = null) => {
  const paymentMessages = {
    pending: "Payment is pending",
    paid: "Payment confirmed",
    failed: "Payment failed",
    refunded: "Payment refunded",
  };

  try {
    await Notification.create({
      message: `Order #${order._id.toString().slice(-8).toUpperCase()}: ${paymentMessages[newStatus] || newStatus}`,
      actionType: "payment:statusChanged",
      userId: userId || order.userId,
      relatedData: {
        orderId: order._id,
        oldStatus,
        newStatus,
        additionalInfo: { totalAmount: order.totalAmount },
      },
    });
  } catch (error) {
    console.error("Error saving payment notification:", error);
  }
};

module.exports = {
  sendProductNotification,
  sendOrderNotification,
  sendOrderStatusNotification,
  sendPaymentStatusNotification,
};
