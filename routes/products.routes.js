const express = require("express");
const router = express.Router();
const controller = require("../controllers/products.controller");
const authenticateToken = require("../middleware/authenticateToken");
const authorizeAdmin = require("../middleware/authorizeAdmin");

router.get("/products", controller.getProducts);
router.get("/products/:id", controller.getProduct);
router.get("/search-products/:name", controller.searchProductsByName);
router.get("/featured-products", controller.featuredProducts);
router.get("/best-selling", controller.bestSelling);
router.get("/new-arrivals", controller.newArrivals);
router.get("/products-by-category/:id", controller.productsByCategoryId);

router.post("/add-product", authenticateToken, authorizeAdmin, controller.addProduct);
router.put("/update-product/:id", authenticateToken, authorizeAdmin, controller.updateProduct);
router.delete("/delete-product/:id", authenticateToken, authorizeAdmin, controller.deleteProduct);
router.patch("/products/:id/featured", authenticateToken, authorizeAdmin, controller.setFeatured);

module.exports = router;
