const express = require("express");
const router = express.Router();
const controller = require("../controllers/orders.controller");
const authenticateToken = require("../middleware/authenticateToken");
const optionalAuth = require("../middleware/optionalAuth");

router.get("/orders", authenticateToken, controller.getOrders);

router.get("/orders/user/:userId", authenticateToken, controller.getOrdersByUserId);

router.get("/orders/:id", authenticateToken, controller.getOrderById);

// Allow both authenticated and guest users to create orders
router.post("/orders", optionalAuth, controller.addOrder);

router.put("/orders/:id", authenticateToken, controller.updateOrder);

router.patch("/orders/:id/status", authenticateToken, controller.updateOrderStatus);

router.patch("/orders/:id/payment", authenticateToken, controller.updatePaymentStatus);

router.delete("/orders/:id", authenticateToken, controller.deleteOrder);

module.exports = router;