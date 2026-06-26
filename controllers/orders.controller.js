const mongoose = require("mongoose");
const Order = require("../models/orders");
const Product = require("../models/products");
const Category = require("../models/categories");
const User = require("../models/users");
const { sendOrderNotification, sendOrderStatusNotification, sendPaymentStatusNotification } = require("../utils/notificationService");

const ALLOWED_ORDER_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];
const ALLOWED_PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];

function buildDateFilter({ period, startDate, endDate }) {
  const filter = {};
  const now = new Date();

  if (period === "today") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    filter.createdAt = { $gte: start };
  } else if (period === "week") {
    const start = new Date(now);
    start.setDate(start.getDate() - 7);
    filter.createdAt = { $gte: start };
  } else if (period === "month") {
    const start = new Date(now);
    start.setDate(start.getDate() - 30);
    filter.createdAt = { $gte: start };
  } else if (period === "year") {
    const start = new Date(now);
    start.setFullYear(start.getFullYear() - 1);
    filter.createdAt = { $gte: start };
  } else if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  return {
    filter,
    label: period || (startDate || endDate ? "custom" : "all-time"),
  };
}

// Fetch all items in one query, validate stock, build prepared list
async function validateAndPrepareItems(items, session) {
  if (!items || !Array.isArray(items) || items.length === 0) {
    throw { status: 400, message: "Order must include at least one item" };
  }

  for (const it of items) {
    if (!it.productId || !it.quantity) {
      throw { status: 400, message: "Each item needs productId and quantity" };
    }
  }

  const productIds = items.map((it) => it.productId);
  const products = await Product.find({ _id: { $in: productIds } }).session(session);
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  let total = 0;
  const prepared = [];

  for (const it of items) {
    const product = productMap.get(it.productId.toString());
    if (!product) throw { status: 404, message: `Product ${it.productId} not found` };

    let available = 0;
    let productImage = product.productImage?.[0] || null;

    if (product.hasVariants) {
      if (!it.variantLabel) throw { status: 400, message: `variantLabel required for product "${product.productName}"` };
      const variant = product.variants.find((v) => v.label === it.variantLabel);
      if (!variant) throw { status: 400, message: `Variant "${it.variantLabel}" not found in product "${product.productName}"` };

      if (variant.image) productImage = variant.image;

      if (variant.hasSizes) {
        if (!it.sizeLabel) throw { status: 400, message: `sizeLabel required for variant "${it.variantLabel}"` };
        const size = variant.sizes.find((s) => s.label === it.sizeLabel);
        if (!size) throw { status: 400, message: `Size "${it.sizeLabel}" not found in variant "${it.variantLabel}"` };
        available = size.quantity;
      } else {
        available = variant.quantity;
      }
    } else {
      available = product.availableQuantity || 0;
    }

    if (available < it.quantity) {
      throw { status: 400, message: `Only ${available} pcs available for "${product.productName}"` };
    }

    const price = product.discountedPrice != null ? product.discountedPrice : product.price;
    const finalPrice = price * it.quantity;

    prepared.push({
      productId: product._id,
      productName: product.productName,
      productImage,
      variantLabel: it.variantLabel || null,
      sizeLabel: it.sizeLabel || null,
      price,
      quantity: it.quantity,
      finalPrice,
    });

    total += finalPrice;
  }

  return { prepared, total };
}

// Update stock for all items — handles both regular and variant products
async function applyStockChange(items, sign = -1, session) {
  if (!items || items.length === 0) return;

  const regularItems = items.filter((it) => !it.variantLabel);
  const variantItems = items.filter((it) => it.variantLabel);

  // Regular products — single bulk operation
  if (regularItems.length > 0) {
    const ops = regularItems.map((it) => ({
      updateOne: {
        filter: { _id: it.productId },
        update: [
          {
            $set: {
              availableQuantity: {
                $max: [0, { $add: [{ $ifNull: ["$availableQuantity", 0] }, sign * it.quantity] }],
              },
              soldQuantity: {
                $max: [0, { $add: [{ $ifNull: ["$soldQuantity", 0] }, sign * -1 * it.quantity] }],
              },
            },
          },
        ],
      },
    }));
    await Product.bulkWrite(ops, { session });
  }

  // Variant products — load, update in memory, save (triggers availableQuantity recompute)
  for (const it of variantItems) {
    const product = await Product.findById(it.productId).session(session);
    if (!product) continue;

    const variant = product.variants.find((v) => v.label === it.variantLabel);
    if (!variant) continue;

    if (variant.hasSizes && it.sizeLabel) {
      const size = variant.sizes.find((s) => s.label === it.sizeLabel);
      if (size) size.quantity = Math.max(0, (size.quantity || 0) + sign * it.quantity);
    } else {
      variant.quantity = Math.max(0, (variant.quantity || 0) + sign * it.quantity);
    }

    product.soldQuantity = Math.max(0, (product.soldQuantity || 0) + sign * -1 * it.quantity);
    product.markModified("variants");
    await product.save({ session });
  }
}

// Create order
exports.addOrder = async (req, res) => {
  const { items, customer, paymentMethod, notes, deliveryCharge = 0 } = req.body;

  if (!customer || !customer.name || !customer.email) {
    return res.status(400).send({ message: "Customer name and email are required" });
  }

  const session = await mongoose.startSession();
  try {
    let saved;

    await session.withTransaction(async () => {
      const { prepared, total: subtotal } = await validateAndPrepareItems(items, session);
      const charge = Math.max(0, Number(deliveryCharge) || 0);

      await applyStockChange(prepared, -1, session);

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
      saved = await order.save({ session });
    });

    sendOrderNotification(saved, req.user?.userId);
    res.status(201).send(saved);
  } catch (error) {
    if (error?.status) return res.status(error.status).send({ message: error.message });
    res.status(500).send(error);
  } finally {
    session.endSession();
  }
};

// All-time overview stats (no time filter)
exports.getOverviewStats = async (req, res) => {
  try {
    const [totalProducts, totalCategories, totalUsers, successfulOrders, salesResult] = await Promise.all([
      Product.countDocuments(),
      Category.countDocuments(),
      User.countDocuments(),
      Order.countDocuments({ orderStatus: "delivered" }),
      Order.aggregate([
        { $match: { paymentStatus: "paid" } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]),
    ]);

    res.json({
      success: true,
      stats: {
        totalProducts,
        totalCategories,
        totalUsers,
        successfulOrders,
        totalSales: salesResult[0]?.total || 0,
      },
    });
  } catch (error) {
    res.status(500).send(error);
  }
};

// Time-filtered dashboard stats (orders and sales only)
exports.getStats = async (req, res) => {
  try {
    const { filter, label } = buildDateFilter(req.query);

    const [ongoingOrders, completedOrders, cancelledOrders, salesResult] = await Promise.all([
      Order.countDocuments({ ...filter, orderStatus: { $in: ["pending", "processing", "shipped"] } }),
      Order.countDocuments({ ...filter, orderStatus: "delivered" }),
      Order.countDocuments({ ...filter, orderStatus: "cancelled" }),
      Order.aggregate([
        { $match: { ...filter, paymentStatus: "paid" } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]),
    ]);

    res.json({
      success: true,
      period: label,
      stats: {
        ongoingOrders,
        completedOrders,
        cancelledOrders,
        totalSales: salesResult[0]?.total || 0,
      },
    });
  } catch (error) {
    res.status(500).send(error);
  }
};

// Revenue breakdown by category (paid orders only)
exports.revenueByCategory = async (req, res) => {
  try {
    const { filter, label } = buildDateFilter(req.query);

    const result = await Order.aggregate([
      { $match: { ...filter, paymentStatus: "paid" } },
      { $unwind: "$items" },
      {
        $lookup: {
          from: "products",
          localField: "items.productId",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
      {
        $group: {
          _id: "$product.categoryName",
          revenue: { $sum: "$items.finalPrice" },
          unitsSold: { $sum: "$items.quantity" },
          orders: { $addToSet: "$_id" },
        },
      },
      { $addFields: { orderCount: { $size: "$orders" } } },
      { $project: { orders: 0 } },
      { $sort: { revenue: -1 } },
    ]);

    res.json({ success: true, period: label, categories: result });
  } catch (error) {
    res.status(500).send(error);
  }
};

// Top products by revenue or units sold (paid orders only)
exports.topProducts = async (req, res) => {
  try {
    const { filter, label } = buildDateFilter(req.query);
    const sortBy = req.query.sortBy === "units" ? "unitsSold" : "revenue";
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);

    const result = await Order.aggregate([
      { $match: { ...filter, paymentStatus: "paid" } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.productId",
          productName: { $first: "$items.productName" },
          revenue: { $sum: "$items.finalPrice" },
          unitsSold: { $sum: "$items.quantity" },
        },
      },
      { $sort: { [sortBy]: -1 } },
      { $limit: limit },
    ]);

    res.json({ success: true, period: label, sortBy, products: result });
  } catch (error) {
    res.status(500).send(error);
  }
};

// New user registrations grouped by day
exports.newUsers = async (req, res) => {
  try {
    const { filter, label } = buildDateFilter(req.query);

    const [total, byDay] = await Promise.all([
      User.countDocuments(filter),
      User.aggregate([
        { $match: filter },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    res.json({ success: true, period: label, total, byDay });
  } catch (error) {
    res.status(500).send(error);
  }
};

// Orders and revenue grouped by day (for charts)
exports.ordersByDay = async (req, res) => {
  try {
    const { filter, label } = buildDateFilter(req.query);

    const result = await Order.aggregate([
      { $match: filter },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          orders: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({ success: true, period: label, byDay: result });
  } catch (error) {
    res.status(500).send(error);
  }
};

// Get ongoing orders (pending, processing, shipped) — admin only (enforced in route)
exports.getOngoingOrders = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;
    const filter = { orderStatus: { $in: ["pending", "processing", "shipped"] } };

    const [result, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Order.countDocuments(filter),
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
