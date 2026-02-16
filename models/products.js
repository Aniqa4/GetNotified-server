/**
 * @swagger
 * components:
 *   schemas:
 *     Product:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         productName:
 *           type: string
 *         productImage:
 *           type: string
 *         price:
 *           type: number
 *         discountedPrice:
 *           type: number
 *           nullable: true
 *         finalPrice:
 *           type: number
 *         categoryName:
 *           type: string
 *         categoryID:
 *           type: string
 *         subCategoryName:
 *           type: string
 *           nullable: true
 *         subCategoryID:
 *           type: string
 *           nullable: true
 *         subSubCategoryName:
 *           type: string
 *           nullable: true
 *         subSubCategoryID:
 *           type: string
 *           nullable: true
 *         availableCopies:
 *           type: number
 *         soldCopies:
 *           type: number
 *           nullable: true
 *         description:
 *           type: string
 *         featured:
 *           type: boolean
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 */

const mongoose = require("mongoose");

const productsSchema = new mongoose.Schema(
  {
    productName: { type: String, required: true },
    productImage: { type: String, required: true },
    price: { type: Number, required: true },
    discountedPrice: { type: Number, default: null, min: 0 },
    categoryName: { type: String, required: true },
    categoryID: { type: String, required: true },
    // Optional nested category references
    subCategoryName: { type: String, default: null },
    subCategoryID: { type: String, default: null },
    subSubCategoryName: { type: String, default: null },
    subSubCategoryID: { type: String, default: null },
    availableCopies: { type: Number, required: true },
    soldCopies: { type: Number, default: null },
    description: { type: String, required: true },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } } // enable virtuals
);

// Virtual field: finalPrice
productsSchema.virtual("finalPrice").get(function () {
  return this.discountedPrice != null ? this.discountedPrice : this.price;
});

const Product = mongoose.model("products", productsSchema);
module.exports = Product;
