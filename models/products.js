const mongoose = require("mongoose");

const productsSchema = new mongoose.Schema(
  {
    productName: { type: String, required: true },
    productImage: { type: [String], required: true },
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

productsSchema.index({ featured: 1, createdAt: -1 });
productsSchema.index({ soldCopies: -1 });
productsSchema.index({ categoryID: 1 });
productsSchema.index({ subCategoryID: 1 });
productsSchema.index({ subSubCategoryID: 1 });
productsSchema.index({ productName: 1 });

const Product = mongoose.model("products", productsSchema);
module.exports = Product;
