const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "products", required: true },
    productName: { type: String, required: true },
    productImage: { type: String, default: null },
    variantLabel: { type: String, default: null },
    sizeLabel: { type: String, default: null },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    finalPrice: { type: Number, required: true },
  },
  { _id: true }
);

const orderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "users" }, // Optional for guest orders
    items: { type: [orderItemSchema], required: true },
    customer: {
      name: { type: String },
      email: { type: String },
      address: { type: String },
      phone: { type: String },
    },
    subtotal: { type: Number, required: true },
    deliveryCharge: { type: Number, default: 0 },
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
    isGuest: { type: Boolean, default: false }, // Track if order is from guest
  },
  { timestamps: true }
);

orderSchema.set("toJSON", {
  virtuals: true,
  transform: (doc, ret) => {
    if (ret.subtotal == null) {
      ret.subtotal = (ret.items || []).reduce((sum, item) => sum + (item.finalPrice || 0), 0);
    }
    if (ret.deliveryCharge == null) {
      ret.deliveryCharge = 0;
    }
    return ret;
  },
});

orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1 });

module.exports = mongoose.model("orders", orderSchema);