const express = require("express");
const router = express.Router();
const controller = require("../controllers/orders.controller");

router.get("/orders", controller.getOrders);

router.get("/orders/:id", controller.getOrderById);

router.post("/orders", controller.addOrder);

router.put("/orders/:id", controller.updateOrder);

router.patch("/orders/:id/status", controller.updateOrderStatus);

router.patch("/orders/:id/payment", controller.updatePaymentStatus);

router.delete("/orders/:id", controller.deleteOrder);

module.exports = router;