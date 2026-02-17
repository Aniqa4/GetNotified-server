const express = require("express");
const router = express.Router();
const controller = require("../controllers/products.controller");
const authenticateToken = require("../middleware/authenticateToken");

// Get all products
router.get("/products", controller.getProducts);

// Get product by _id
router.get("/products/:id", controller.getProduct);

// Search products by name (partial, case-insensitive)
router.get("/search-products/:name", controller.searchProductsByName);

// Featured products (max 5)
router.get("/featured-products", controller.featuredProducts);

// Best selling products (max 5)
router.get("/best-selling", controller.bestSelling);

// New arrivals (latest added, max 5)
router.get("/new-arrivals", controller.newArrivals);

// Products by category (_id of category)
router.get("/products-by-category/:id", controller.productsByCategoryId);

// Add a new product
router.post("/add-product", authenticateToken, controller.addProduct);

// Update product by _id
router.put("/update-product/:id", authenticateToken, controller.updateProduct);

// Delete product by _id
router.delete("/delete-product/:id", authenticateToken, controller.deleteProduct);

// Set/unset featured product (PATCH)
router.patch("/products/:id/featured", authenticateToken, controller.setFeatured);

module.exports = router;
