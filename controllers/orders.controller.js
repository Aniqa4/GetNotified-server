const Order = require("../models/orders");
const Product = require("../models/products");
const { sendOrderNotification, sendOrderStatusNotification, sendPaymentStatusNotification } = require("../utils/notificationService");

const ALLOWED_ORDER_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];
const ALLOWED_PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];

// Helper: calculate total and validate stock
async function validateAndPrepareItems(items) {
  if (!items || !Array.isArray(items) || items.length === 0) {
    throw { status: 400, message: "Order must include at least one item" };
  }

  let total = 0;
  const prepared = [];

  for (const it of items) {
    if (!it.productId || !it.quantity) throw { status: 400, message: "Each item needs productId and quantity" };

    const product = await Product.findById(it.productId);
    if (!product) throw { status: 404, message: `Product ${it.productId} not found` };

    const available = product.availableCopies || 0;
    if (available < it.quantity) throw { status: 400, message: `Insufficient stock for product ${product.productName}` };

    const price = product.discountedPrice != null ? product.discountedPrice : product.price;
    const finalPrice = price * it.quantity;

    prepared.push({
      productId: product._id,
      productName: product.productName,
      price,
      quantity: it.quantity,
      finalPrice,
    });

    total += finalPrice;
  }

  return { prepared, total };
}

// Decrement stock for items
async function applyStockChange(items, sign = -1) {
  for (const it of items) {
    const product = await Product.findById(it.productId);
    if (!product) continue;

    product.availableCopies = (product.availableCopies || 0) + sign * it.quantity;
    product.soldCopies = (product.soldCopies || 0) + (sign * -1) * it.quantity; // when sign=-1, soldCopies += qty
    if (product.availableCopies < 0) product.availableCopies = 0;
    if (product.soldCopies < 0) product.soldCopies = 0;
    await product.save();
  }
}

// Create order
exports.addOrder = async (req, res) => {
  try {
    const { items, customer, paymentMethod, notes } = req.body;
    const { prepared, total } = await validateAndPrepareItems(items);

    // Validate customer information
    if (!customer || !customer.name || !customer.email) {
      return res.status(400).send({ 
        message: "Customer name and email are required" 
      });
    }

    // reduce stock
    await applyStockChange(prepared, -1);

    const orderData = {
      items: prepared,
      customer,
      totalAmount: total,
      paymentMethod,
      notes,
    };

    // If user is authenticated, add userId and set isGuest to false
    if (req.user && req.user.userId) {
      orderData.userId = req.user.userId;
      orderData.isGuest = false;
    } else {
      // Order is from a guest
      orderData.isGuest = true;
    }

    const order = new Order(orderData);

    const saved = await order.save();
    
    // Emit notification via socket.io
    const io = req.app.get("io");
    if (io) {
      sendOrderNotification(io, saved, req.user?.userId);
    }
    
    res.status(201).send(saved);
  } catch (error) {
    if (error && error.status) return res.status(error.status).send({ message: error.message });
    res.status(500).send(error);
  }
};

// Get all orders
exports.getOrders = async (req, res) => {
  try {
    const result = await Order.find().sort({ createdAt: -1 });
    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Get orders by user ID
exports.getOrdersByUserId = async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await Order.find({ userId }).sort({ createdAt: -1 });
    if (result.length === 0) return res.status(404).send({ message: "No orders found for this user" });
    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Get order by ID
exports.getOrderById = async (req, res) => {
  try {
    const result = await Order.findById(req.params.id);
    if (!result) return res.status(404).send({ message: "Order not found" });
    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Update order (allow updating customer, notes, paymentMethod, and items only if order is pending)
exports.updateOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).send({ message: "Order not found" });

    // If items are provided and different, only allow when order is pending
    if (req.body.items) {
      if (order.orderStatus !== "pending") return res.status(400).send({ message: "Can only change items when order is pending" });

      // Compute old and new quantities per product
      const oldItems = order.items;
      const newItems = req.body.items;

      // Prepare new items and validate stock considering we will restore old stock first
      // restore old stock
      await applyStockChange(oldItems, +1);

      const { prepared, total } = await validateAndPrepareItems(newItems);

      // apply new stock deduction
      await applyStockChange(prepared, -1);

      order.items = prepared;
      order.totalAmount = total;
    }

    // update other updatable fields
    if (req.body.customer) order.customer = req.body.customer;
    if (req.body.paymentMethod) order.paymentMethod = req.body.paymentMethod;
    if (req.body.notes) order.notes = req.body.notes;

    const saved = await order.save();
    res.send(saved);
  } catch (error) {
    if (error && error.status) return res.status(error.status).send({ message: error.message });
    res.status(500).send(error);
  }
};

// Update order status
exports.updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus } = req.body;
    if (!ALLOWED_ORDER_STATUSES.includes(orderStatus)) return res.status(400).send({ message: "Invalid order status" });

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).send({ message: "Order not found" });

    const oldStatus = order.orderStatus;
    order.orderStatus = orderStatus;

    // if cancelling, restore stock
    if (oldStatus !== "cancelled" && orderStatus === "cancelled") {
      await applyStockChange(order.items, +1);
    }

    // if moving from cancelled to active, deduct stock (best-effort)
    if (oldStatus === "cancelled" && orderStatus !== "cancelled") {
      // attempt to re-deduct stock, could throw if insufficient
      const { prepared } = await validateAndPrepareItems(order.items.map(i => ({ productId: i.productId, quantity: i.quantity })));
      await applyStockChange(prepared, -1);
      order.items = prepared;
    }

    const saved = await order.save();
    
    // Emit notification via socket.io
    const io = req.app.get("io");
    if (io) {
      sendOrderStatusNotification(io, saved, oldStatus, orderStatus, order.userId);
    }
    
    res.send(saved);
  } catch (error) {
    if (error && error.status) return res.status(error.status).send({ message: error.message });
    res.status(500).send(error);
  }
};

// Update payment status
exports.updatePaymentStatus = async (req, res) => {
  try {
    const { paymentStatus, paymentDetails } = req.body;
    if (!ALLOWED_PAYMENT_STATUSES.includes(paymentStatus)) return res.status(400).send({ message: "Invalid payment status" });

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).send({ message: "Order not found" });

    const oldPaymentStatus = order.paymentStatus;
    order.paymentStatus = paymentStatus;
    if (paymentDetails) order.paymentDetails = paymentDetails;

    // if payment marked as paid, move to processing if pending
    if (paymentStatus === "paid" && order.orderStatus === "pending") order.orderStatus = "processing";

    // if refunded, restore stock if not cancelled
    if (paymentStatus === "refunded" && order.orderStatus !== "cancelled") {
      await applyStockChange(order.items, +1);
      order.orderStatus = "cancelled";
    }

    const saved = await order.save();
    
    // Emit notification via socket.io
    const io = req.app.get("io");
    if (io) {
      sendPaymentStatusNotification(io, saved, oldPaymentStatus, paymentStatus, order.userId);
    }
    
    res.send(saved);
  } catch (error) {
    if (error && error.status) return res.status(error.status).send({ message: error.message });
    res.status(500).send(error);
  }
};

// Delete order (restore stock if not cancelled)
exports.deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).send({ message: "Order not found" });

    if (order.orderStatus !== "cancelled") {
      await applyStockChange(order.items, +1);
    }

    await Order.findByIdAndDelete(req.params.id);
    res.send({ message: "Order deleted" });
  } catch (error) {
    res.status(500).send(error);
  }
};