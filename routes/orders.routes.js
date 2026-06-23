const express = require("express");
const router = express.Router();
const controller = require("../controllers/orders.controller");
const authenticateToken = require("../middleware/authenticateToken");
const authorizeAdmin = require("../middleware/authorizeAdmin");
const optionalAuth = require("../middleware/optionalAuth");

/**
 * @swagger
 * tags:
 *   name: Orders
 *   description: Order management
 */

/**
 * @swagger
 * /orders:
 *   get:
 *     tags: [Orders]
 *     summary: Get all orders (admin only, paginated)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/page'
 *       - $ref: '#/components/parameters/limit'
 *     responses:
 *       200:
 *         description: Paginated orders list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 orders:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Order'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *   post:
 *     tags: [Orders]
 *     summary: Place a new order (guests and authenticated users)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [items, customer]
 *             properties:
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [productId, quantity]
 *                   properties:
 *                     productId: { type: string }
 *                     quantity: { type: integer, minimum: 1 }
 *                     variantLabel: { type: string, description: "Required when product hasVariants is true", example: "Red" }
 *                     sizeLabel: { type: string, description: "Required when variant hasSizes is true", example: "M" }
 *               customer:
 *                 $ref: '#/components/schemas/Customer'
 *               paymentMethod: { type: string }
 *               deliveryCharge: { type: number }
 *               notes: { type: string }
 *     responses:
 *       201:
 *         description: Order placed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Order'
 *       400:
 *         description: Validation error or insufficient stock
 *       404:
 *         description: Product not found
 */
/**
 * @swagger
 * /admin/stats/overview:
 *   get:
 *     tags: [Orders]
 *     summary: All-time platform overview — total products, categories, users, successful orders, sales (admin only)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All-time counts
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 stats:
 *                   type: object
 *                   properties:
 *                     totalProducts: { type: integer }
 *                     totalCategories: { type: integer }
 *                     totalUsers: { type: integer }
 *                     successfulOrders: { type: integer }
 *                     totalSales: { type: number }
 */
router.get("/admin/stats/overview", authenticateToken, authorizeAdmin, controller.getOverviewStats);

/**
 * @swagger
 * /admin/stats:
 *   get:
 *     tags: [Orders]
 *     summary: Time-filtered order stats — ongoing, completed, cancelled orders and sales (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema: { type: string, enum: [today, week, month, year] }
 *         description: Preset time range. Omit for all-time.
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Order stats for the given period
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 period: { type: string }
 *                 stats:
 *                   type: object
 *                   properties:
 *                     ongoingOrders: { type: integer }
 *                     completedOrders: { type: integer }
 *                     cancelledOrders: { type: integer }
 *                     totalSales: { type: number }
 */
router.get("/admin/stats", authenticateToken, authorizeAdmin, controller.getStats);

/**
 * @swagger
 * /admin/stats/revenue-by-category:
 *   get:
 *     tags: [Orders]
 *     summary: Revenue breakdown by category from paid orders (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema: { type: string, enum: [today, week, month, year] }
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Revenue per category sorted by highest revenue
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 period: { type: string }
 *                 categories:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       _id: { type: string, description: Category name }
 *                       revenue: { type: number }
 *                       unitsSold: { type: integer }
 *                       orderCount: { type: integer }
 */
router.get("/admin/stats/revenue-by-category", authenticateToken, authorizeAdmin, controller.revenueByCategory);

/**
 * @swagger
 * /admin/stats/top-products:
 *   get:
 *     tags: [Orders]
 *     summary: Top products by revenue or units sold from paid orders (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: sortBy
 *         schema: { type: string, enum: [revenue, units], default: revenue }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10, maximum: 50 }
 *       - in: query
 *         name: period
 *         schema: { type: string, enum: [today, week, month, year] }
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Top products ranked by revenue or units sold
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 period: { type: string }
 *                 sortBy: { type: string }
 *                 products:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       _id: { type: string }
 *                       productName: { type: string }
 *                       revenue: { type: number }
 *                       unitsSold: { type: integer }
 */
router.get("/admin/stats/top-products", authenticateToken, authorizeAdmin, controller.topProducts);

/**
 * @swagger
 * /admin/stats/new-users:
 *   get:
 *     tags: [Orders]
 *     summary: New user registrations grouped by day (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema: { type: string, enum: [today, week, month, year] }
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Total new users and daily breakdown
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 period: { type: string }
 *                 total: { type: integer }
 *                 byDay:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       _id: { type: string, description: Date (YYYY-MM-DD) }
 *                       count: { type: integer }
 */
router.get("/admin/stats/new-users", authenticateToken, authorizeAdmin, controller.newUsers);

/**
 * @swagger
 * /admin/stats/orders-by-day:
 *   get:
 *     tags: [Orders]
 *     summary: Order count and revenue grouped by day (admin only, useful for charts)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period
 *         schema: { type: string, enum: [today, week, month, year] }
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Daily orders and revenue (revenue only counts paid orders)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 period: { type: string }
 *                 byDay:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       _id: { type: string, description: Date (YYYY-MM-DD) }
 *                       orders: { type: integer }
 *                       revenue: { type: number }
 */
router.get("/admin/stats/orders-by-day", authenticateToken, authorizeAdmin, controller.ordersByDay);

/**
 * @swagger
 * /orders/ongoing:
 *   get:
 *     tags: [Orders]
 *     summary: Get all ongoing orders — pending, processing, shipped (admin only, paginated)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/page'
 *       - $ref: '#/components/parameters/limit'
 *     responses:
 *       200:
 *         description: Paginated ongoing orders
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 orders:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Order'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
router.get("/orders/ongoing", authenticateToken, authorizeAdmin, controller.getOngoingOrders);

// Admin only — list all orders
router.get("/orders", authenticateToken, authorizeAdmin, controller.getOrders);

/**
 * @swagger
 * /orders/user/{userId}:
 *   get:
 *     tags: [Orders]
 *     summary: Get orders by user ID (own orders only, paginated)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema: { type: string }
 *       - $ref: '#/components/parameters/page'
 *       - $ref: '#/components/parameters/limit'
 *     responses:
 *       200:
 *         description: Paginated orders for the user
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 orders:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Order'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *       403:
 *         description: Access denied
 *       404:
 *         description: No orders found for this user
 */
// Authenticated — ownership enforced in controller
router.get("/orders/user/:userId", authenticateToken, controller.getOrdersByUserId);

/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     tags: [Orders]
 *     summary: Get order by ID (own order or admin)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Order found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Order'
 *       403:
 *         description: Access denied
 *       404:
 *         description: Order not found
 *   put:
 *     tags: [Orders]
 *     summary: Update an order (own pending order or admin)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     productId: { type: string }
 *                     quantity: { type: integer }
 *                     variantLabel: { type: string, description: "Required when product hasVariants is true", example: "Red" }
 *                     sizeLabel: { type: string, description: "Required when variant hasSizes is true", example: "M" }
 *               customer:
 *                 $ref: '#/components/schemas/Customer'
 *               paymentMethod: { type: string }
 *               notes: { type: string }
 *     responses:
 *       200:
 *         description: Order updated
 *       403:
 *         description: Access denied
 *   delete:
 *     tags: [Orders]
 *     summary: Delete an order (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Order deleted
 *       404:
 *         description: Order not found
 */
router.get("/orders/:id", authenticateToken, controller.getOrderById);

// Guests and authenticated users can place orders
router.post("/orders", optionalAuth, controller.addOrder);

// Authenticated — ownership enforced in controller
router.put("/orders/:id", authenticateToken, controller.updateOrder);

/**
 * @swagger
 * /orders/{id}/cancel:
 *   patch:
 *     tags: [Orders]
 *     summary: Cancel own pending or processing order
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Order cancelled
 *       400:
 *         description: Order cannot be cancelled in its current status
 *       403:
 *         description: Access denied
 */
// Customer can cancel their own pending order
router.patch("/orders/:id/cancel", authenticateToken, controller.cancelOrder);

/**
 * @swagger
 * /orders/{id}/status:
 *   patch:
 *     tags: [Orders]
 *     summary: Update order status (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderStatus]
 *             properties:
 *               orderStatus:
 *                 type: string
 *                 enum: [pending, processing, shipped, delivered, cancelled]
 *     responses:
 *       200:
 *         description: Status updated
 *       400:
 *         description: Invalid order status
 */
// Admin only
router.patch("/orders/:id/status", authenticateToken, authorizeAdmin, controller.updateOrderStatus);

/**
 * @swagger
 * /orders/{id}/payment:
 *   patch:
 *     tags: [Orders]
 *     summary: Update payment status (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [paymentStatus]
 *             properties:
 *               paymentStatus:
 *                 type: string
 *                 enum: [pending, paid, failed, refunded]
 *               paymentDetails: { type: object }
 *     responses:
 *       200:
 *         description: Payment status updated
 *       400:
 *         description: Invalid payment status
 */
router.patch("/orders/:id/payment", authenticateToken, authorizeAdmin, controller.updatePaymentStatus);
router.delete("/orders/:id", authenticateToken, authorizeAdmin, controller.deleteOrder);

module.exports = router;
