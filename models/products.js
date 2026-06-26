const mongoose = require("mongoose");

const sizeSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    quantity: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: false, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

sizeSchema.virtual("inStock").get(function () {
  return (this.quantity || 0) > 0;
});

const variantSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    image: { type: String, default: null },
    hasSizes: { type: Boolean, default: false },
    sizes: { type: [sizeSchema], default: [] },
    quantity: { type: Number, min: 0, default: 0 },
  },
  { _id: false, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

variantSchema.virtual("inStock").get(function () {
  if (this.hasSizes) return this.sizes.some((s) => (s.quantity || 0) > 0);
  return (this.quantity || 0) > 0;
});

const productsSchema = new mongoose.Schema(
  {
    productName: { type: String, required: true },
    productImage: { type: [String], default: [] },
    price: { type: Number, required: true },
    discountedPrice: { type: Number, default: null, min: 0 },
    categoryName: { type: String, required: true },
    categoryID: { type: String, required: true },
    subCategoryName: { type: String, default: null },
    subCategoryID: { type: String, default: null },
    subSubCategoryName: { type: String, default: null },
    subSubCategoryID: { type: String, default: null },
    availableQuantity: { type: Number, default: 0 },
    soldQuantity: { type: Number, default: 0 },
    description: { type: String, required: true },
    featured: { type: Boolean, default: false },
    hasVariants: { type: Boolean, default: false },
    variants: { type: [variantSchema], default: [] },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Keep availableQuantity in sync with variants automatically
productsSchema.pre("save", function (next) {
  if (this.hasVariants && this.variants.length > 0) {
    this.availableQuantity = this.variants.reduce((sum, v) => {
      if (v.hasSizes) return sum + v.sizes.reduce((s, sz) => s + (sz.quantity || 0), 0);
      return sum + (v.quantity || 0);
    }, 0);
  }
  next();
});

productsSchema.virtual("finalPrice").get(function () {
  return this.discountedPrice != null ? this.discountedPrice : this.price;
});

productsSchema.virtual("inStock").get(function () {
  return (this.availableQuantity || 0) > 0;
});

productsSchema.index({ featured: 1, createdAt: -1 });
productsSchema.index({ soldQuantity: -1 });
productsSchema.index({ categoryID: 1 });
productsSchema.index({ subCategoryID: 1 });
productsSchema.index({ subSubCategoryID: 1 });
productsSchema.index({ productName: 1 });

const Product = mongoose.model("products", productsSchema);
module.exports = Product;
