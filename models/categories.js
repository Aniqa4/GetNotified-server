const mongoose = require("mongoose");

// Sub-sub category schema
const subSubCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String },
  },
  { _id: true }
);

// Sub category schema
const subCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String },
    subSubCategories: [subSubCategorySchema],
  },
  { _id: true }
);

// Main category schema
const categoriesSchema = new mongoose.Schema(
  {
    categoryName: { type: String, required: true },
    // description is optional per request
    description: { type: String },
    subCategories: [subCategorySchema],
  },
  { timestamps: true }
);

const Categories = mongoose.model("categories", categoriesSchema);
module.exports = Categories;
