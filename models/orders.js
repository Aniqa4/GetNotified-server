/**
 * @swagger
 * components:
 *   schemas:
 *     OrderItem:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         productId:
 *           type: string
 *         productName:
 *           type: string
 *         price:
 *           type: number
 *         quantity:
 *           type: number
 *         finalPrice:
 *           type: number
 *     Customer:
 *       type: object
 *       properties:
 *         name:
 *           type: string
 *         email:
 *           type: string
 *         address:
 *           type: string
 *         phone:
 *           type: string
 *     Order:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         items:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/OrderItem'
 *         customer:
 *           $ref: '#/components/schemas/Customer'
 *         totalAmount:
 *           type: number
 *         paymentStatus:
 *           type: string
 *           enum: [pending, paid, failed, refunded]
 *         orderStatus:
 *           type: string
 *           enum: [pending, processing, shipped, delivered, cancelled]
 *         paymentMethod:
 *           type: string
 *         paymentDetails:
 *           type: object
 *         notes:
 *           type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 */

const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "products", required: true },
    productName: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    finalPrice: { type: Number, required: true },
  },
  { _id: true }
);

const orderSchema = new mongoose.Schema(
  {
    items: { type: [orderItemSchema], required: true },
    customer: {
      name: { type: String },
      email: { type: String },
      address: { type: String },
      phone: { type: String },
    },
    totalAmount: { type: Number, required: true },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    orderStatus: {
      type: String,
      enum: ["pending", "processing", "shipped", "delivered", "cancelled"],
      default: "pending",
    },
    paymentMethod: { type: String },
    paymentDetails: { type: mongoose.Schema.Types.Mixed, default: {} },
    notes: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("orders", orderSchema);