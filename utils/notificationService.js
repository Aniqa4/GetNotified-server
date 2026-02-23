/**
 * Notification Service for Socket.io events
 * Handles real-time notifications with sound alerts
 */

const sendProductNotification = (io, product) => {
  const notification = {
    type: "product:added",
    title: "New Product Added",
    message: `${product.productName} has been added to the store`,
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

const sendOrderNotification = (io, order, userId = null) => {
  const notification = {
    type: "order:created",
    title: "Order Placed Successfully",
    message: `Order #${order._id.toString().slice(-8).toUpperCase()} has been placed`,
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

const sendOrderStatusNotification = (io, order, oldStatus, newStatus, userId = null) => {
  const statusMessages = {
    pending: "Your order is pending processing",
    processing: "Your order is being prepared",
    shipped: "Your order has been shipped",
    delivered: "Your order has been delivered",
    cancelled: "Your order has been cancelled",
  };

  const notification = {
    type: "order:statusChanged",
    title: `Order Status Updated`,
    message: `Order #${order._id.toString().slice(-8).toUpperCase()}: ${statusMessages[newStatus] || newStatus}`,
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

const sendPaymentStatusNotification = (io, order, oldStatus, newStatus, userId = null) => {
  const paymentMessages = {
    pending: "Payment is pending",
    paid: "Payment confirmed",
    failed: "Payment failed",
    refunded: "Payment refunded",
  };

  const notification = {
    type: "payment:statusChanged",
    title: "Payment Status Updated",
    message: `Order #${order._id.toString().slice(-8).toUpperCase()}: ${paymentMessages[newStatus] || newStatus}`,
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
