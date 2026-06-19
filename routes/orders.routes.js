const express = require("express");
const router = express.Router();
const controller = require("../controllers/orders.controller");
const authenticateToken = require("../middleware/authenticateToken");
const authorizeAdmin = require("../middleware/authorizeAdmin");
const optionalAuth = require("../middleware/optionalAuth");

// Admin only — list all orders
router.get("/orders", authenticateToken, authorizeAdmin, controller.getOrders);

// Authenticated — ownership enforced in controller
router.get("/orders/user/:userId", authenticateToken, controller.getOrdersByUserId);
router.get("/orders/:id", authenticateToken, controller.getOrderById);

// Guests and authenticated users can place orders
router.post("/orders", optionalAuth, controller.addOrder);

// Authenticated — ownership enforced in controller
router.put("/orders/:id", authenticateToken, controller.updateOrder);

// Customer can cancel their own pending order
router.patch("/orders/:id/cancel", authenticateToken, controller.cancelOrder);

// Admin only
router.patch("/orders/:id/status", authenticateToken, authorizeAdmin, controller.updateOrderStatus);
router.patch("/orders/:id/payment", authenticateToken, authorizeAdmin, controller.updatePaymentStatus);
router.delete("/orders/:id", authenticateToken, authorizeAdmin, controller.deleteOrder);

module.exports = router;
