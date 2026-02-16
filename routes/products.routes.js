/**
 * @swagger
 * tags:
 *   name: Products
 *   description: Product management
 */

const express = require("express");
const router = express.Router();
const controller = require("../controllers/products.controller");

/**
 * @swagger
 * /products:
 *   get:
 *     summary: Get all products
 *     tags: [Products]
 *     responses:
 *       200:
 *         description: List of products
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Product'
 */
// Get all products
router.get("/products", controller.getProducts);

/**
 * @swagger
 * /products/{id}:
 *   get:
 *     summary: Get a product by id
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: Product id
 *     responses:
 *       200:
 *         description: Product object
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 *       404:
 *         description: Product not found
 */
// Get product by _id
router.get("/products/:id", controller.getProduct);

/**
 * @swagger
 * /search-products/{name}:
 *   get:
 *     summary: Search products by name (partial match)
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: name
 *         schema:
 *           type: string
 *         required: true
 *         description: Partial or full product name
 *     responses:
 *       200:
 *         description: Matching products
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Product'
 */
// Search products by name (partial, case-insensitive)
router.get("/search-products/:name", controller.searchProductsByName);

/**
 * @swagger
 * /featured-products:
 *   get:
 *     summary: Get featured products (max 5)
 *     tags: [Products]
 *     responses:
 *       200:
 *         description: Featured products
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Product'
 */
// Featured products (max 5)
router.get("/featured-products", controller.featuredProducts);

/**
 * @swagger
 * /best-selling:
 *   get:
 *     summary: Get best selling products (max 5)
 *     tags: [Products]
 *     responses:
 *       200:
 *         description: Best selling products
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Product'
 */
// Best selling products (max 5)
router.get("/best-selling", controller.bestSelling);

/**
 * @swagger
 * /new-arrivals:
 *   get:
 *     summary: Get new arrival products (latest, max 5)
 *     tags: [Products]
 *     responses:
 *       200:
 *         description: New arrival products
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Product'
 */
// New arrivals (latest added, max 5)
router.get("/new-arrivals", controller.newArrivals);

/**
 * @swagger
 * /products-by-category/{id}:
 *   get:
 *     summary: Get products by category ID (matches category, subcategory, or sub-subcategory)
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: Category id (top-level or nested subcategory id)
 *     responses:
 *       200:
 *         description: Products for the category
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Product'
 */
// Products by category (_id of category)
router.get("/products-by-category/:id", controller.productsByCategoryId);

/**
 * @swagger
 * /add-product:
 *   post:
 *     summary: Add a new product
 *     tags: [Products]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Product'
 *           example:
 *             productName: "Example Product"
 *             productImage: "https://example.com/image.jpg"
 *             price: 200
 *             discountedPrice: null
 *             categoryID: "topCategoryId"
 *             categoryName: "Top Category"
 *             subCategoryID: "subCategoryId"
 *             subCategoryName: "Sub Category"
 *             subSubCategoryID: "subSubCategoryId"
 *             subSubCategoryName: "Sub-Sub Category"
 *             availableCopies: 10
 *             description: "An example product with nested category ids."
 *     responses:
 *       201:
 *         description: Product created
 */
// Add a new product
router.post("/add-product", controller.addProduct);

/**
 * @swagger
 * /update-product/{id}:
 *   put:
 *     summary: Update a product by id
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Product'
 *     responses:
 *       200:
 *         description: Product updated
 */
// Update product by _id
router.put("/update-product/:id", controller.updateProduct);

/**
 * @swagger
 * /delete-product/{id}:
 *   delete:
 *     summary: Delete a product by id
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Product deleted
 */
// Delete product by _id
router.delete("/delete-product/:id", controller.deleteProduct);

/**
 * @swagger
 * /products/{id}/featured:
 *   patch:
 *     summary: Set or unset featured flag for a product
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               featured:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Product feature status updated
 */
// Set/unset featured product (PATCH)
router.patch("/products/:id/featured", controller.setFeatured);

module.exports = router;
