const Order = require("../models/orders");
const Product = require("../models/products");
const { sendOrderNotification, sendOrderStatusNotification, sendPaymentStatusNotification } = require("../utils/notificationService");

const ALLOWED_ORDER_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];
const ALLOWED_PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];

// Fetch all items in one query, validate stock, build prepared list
async function validateAndPrepareItems(items) {
  if (!items || !Array.isArray(items) || items.length === 0) {
    throw { status: 400, message: "Order must include at least one item" };
  }

  for (const it of items) {
    if (!it.productId || !it.quantity) {
      throw { status: 400, message: "Each item needs productId and quantity" };
    }
  }

  const productIds = items.map((it) => it.productId);
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  let total = 0;
  const prepared = [];

  for (const it of items) {
    const product = productMap.get(it.productId.toString());
    if (!product) throw { status: 404, message: `Product ${it.productId} not found` };

    const available = product.availableCopies || 0;
    if (available < it.quantity) {
      throw { status: 400, message: `Insufficient stock for product ${product.productName}` };
    }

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

// Bulk update stock for all items in one operation
async function applyStockChange(items, sign = -1) {
  if (!items || items.length === 0) return;

  const ops = items.map((it) => ({
    updateOne: {
      filter: { _id: it.productId },
      update: [
        {
          $set: {
            availableCopies: {
              $max: [0, { $add: [{ $ifNull: ["$availableCopies", 0] }, sign * it.quantity] }],
            },
            soldCopies: {
              $max: [0, { $add: [{ $ifNull: ["$soldCopies", 0] }, sign * -1 * it.quantity] }],
            },
          },
        },
      ],
    },
  }));

  await Product.bulkWrite(ops);
}

// Create order
exports.addOrder = async (req, res) => {
  try {
    const { items, customer, paymentMethod, notes, deliveryCharge = 0 } = req.body;
    const { prepared, total: subtotal } = await validateAndPrepareItems(items);

    if (!customer || !customer.name || !customer.email) {
      return res.status(400).send({ message: "Customer name and email are required" });
    }

    const charge = Math.max(0, Number(deliveryCharge) || 0);

    await applyStockChange(prepared, -1);

    const orderData = {
      items: prepared,
      customer,
      subtotal,
      deliveryCharge: charge,
      totalAmount: subtotal + charge,
      paymentMethod,
      notes,
    };

    if (req.user?.userId) {
      orderData.userId = req.user.userId;
      orderData.isGuest = false;
    } else {
      orderData.isGuest = true;
    }

    const order = new Order(orderData);
    const saved = await order.save();
    sendOrderNotification(saved, req.user?.userId);
    res.status(201).send(saved);
  } catch (error) {
    if (error?.status) return res.status(error.status).send({ message: error.message });
    res.status(500).send(error);
  }
};

// Get all orders — admin only (enforced in route)
exports.getOrders = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const [result, total] = await Promise.all([
      Order.find().sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Order.countDocuments(),
    ]);

    res.json({
      success: true,
      orders: result,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).send(error);
  }
};

// Get orders by user ID — users can only fetch their own
exports.getOrdersByUserId = async (req, res) => {
  try {
    const { userId } = req.params;

    if (req.user.role !== "admin" && req.user.userId !== userId) {
      return res.status(403).send({ message: "Access denied" });
    }

    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const [result, total] = await Promise.all([
      Order.find({ userId }).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Order.countDocuments({ userId }),
    ]);

    if (total === 0) return res.status(404).send({ message: "No orders found for this user" });

    res.json({
      success: true,
      orders: result,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).send(error);
  }
};

// Get order by ID — users can only fetch their own
exports.getOrderById = async (req, res) => {
  try {
    const result = await Order.findById(req.params.id);
    if (!result) return res.status(404).send({ message: "Order not found" });

    if (req.user.role !== "admin" && result.userId?.toString() !== req.user.userId) {
      return res.status(403).send({ message: "Access denied" });
    }

    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Update order — users can only update their own pending orders
exports.updateOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).send({ message: "Order not found" });

    if (req.user.role !== "admin" && order.userId?.toString() !== req.user.userId) {
      return res.status(403).send({ message: "Access denied" });
    }

    if (req.body.items) {
      if (order.orderStatus !== "pending") {
        return res.status(400).send({ message: "Can only change items when order is pending" });
      }

      await applyStockChange(order.items, +1);
      const { prepared, total } = await validateAndPrepareItems(req.body.items);
      await applyStockChange(prepared, -1);

      order.items = prepared;
      order.totalAmount = total;
    }

    if (req.body.customer) order.customer = req.body.customer;
    if (req.body.paymentMethod) order.paymentMethod = req.body.paymentMethod;
    if (req.body.notes) order.notes = req.body.notes;

    const saved = await order.save();
    res.send(saved);
  } catch (error) {
    if (error?.status) return res.status(error.status).send({ message: error.message });
    res.status(500).send(error);
  }
};

// Update order status — admin only (enforced in route)
exports.updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus } = req.body;
    if (!ALLOWED_ORDER_STATUSES.includes(orderStatus)) {
      return res.status(400).send({ message: "Invalid order status" });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).send({ message: "Order not found" });

    const oldStatus = order.orderStatus;
    order.orderStatus = orderStatus;

    if (oldStatus !== "cancelled" && orderStatus === "cancelled") {
      await applyStockChange(order.items, +1);
    }

    if (oldStatus === "cancelled" && orderStatus !== "cancelled") {
      const { prepared } = await validateAndPrepareItems(
        order.items.map((i) => ({ productId: i.productId, quantity: i.quantity }))
      );
      await applyStockChange(prepared, -1);
      order.items = prepared;
    }

    const saved = await order.save();
    sendOrderStatusNotification(saved, oldStatus, orderStatus, order.userId);
    res.send(saved);
  } catch (error) {
    if (error?.status) return res.status(error.status).send({ message: error.message });
    res.status(500).send(error);
  }
};

// Update payment status — admin only (enforced in route)
exports.updatePaymentStatus = async (req, res) => {
  try {
    const { paymentStatus, paymentDetails } = req.body;
    if (!ALLOWED_PAYMENT_STATUSES.includes(paymentStatus)) {
      return res.status(400).send({ message: "Invalid payment status" });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).send({ message: "Order not found" });

    const oldPaymentStatus = order.paymentStatus;
    order.paymentStatus = paymentStatus;
    if (paymentDetails) order.paymentDetails = paymentDetails;

    if (paymentStatus === "paid" && order.orderStatus === "pending") {
      order.orderStatus = "processing";
    }

    if (paymentStatus === "refunded" && order.orderStatus !== "cancelled") {
      await applyStockChange(order.items, +1);
      order.orderStatus = "cancelled";
    }

    const saved = await order.save();
    sendPaymentStatusNotification(saved, oldPaymentStatus, paymentStatus, order.userId);
    res.send(saved);
  } catch (error) {
    if (error?.status) return res.status(error.status).send({ message: error.message });
    res.status(500).send(error);
  }
};

// Cancel own order — owner only, pending/processing only
exports.cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).send({ message: "Order not found" });

    if (order.userId?.toString() !== req.user.userId) {
      return res.status(403).send({ message: "Access denied" });
    }

    if (!["pending", "processing"].includes(order.orderStatus)) {
      return res.status(400).send({ message: "Only pending or processing orders can be cancelled" });
    }

    await applyStockChange(order.items, +1);
    order.orderStatus = "cancelled";
    const saved = await order.save();
    res.send(saved);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Delete order — admin only (enforced in route)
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
