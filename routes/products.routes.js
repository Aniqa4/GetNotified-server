const express = require("express");
const router = express.Router();
const controller = require("../controllers/products.controller");
const authenticateToken = require("../middleware/authenticateToken");
const authorizeAdmin = require("../middleware/authorizeAdmin");

/**
 * @swagger
 * tags:
 *   name: Products
 *   description: Product catalogue
 */

/**
 * @swagger
 * /products:
 *   get:
 *     tags: [Products]
 *     summary: Get all products (paginated)
 *     parameters:
 *       - $ref: '#/components/parameters/page'
 *       - $ref: '#/components/parameters/limit'
 *     responses:
 *       200:
 *         description: Paginated product list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 products:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Product'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
router.get("/products", controller.getProducts);
/**
 * @swagger
 * /products/{id}:
 *   get:
 *     tags: [Products]
 *     summary: Get a product by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Product found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 */
router.get("/products/:id", controller.getProduct);

/**
 * @swagger
 * /search-products/{name}:
 *   get:
 *     tags: [Products]
 *     summary: Search products by name (partial, case-insensitive, paginated)
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema: { type: string }
 *       - $ref: '#/components/parameters/page'
 *       - $ref: '#/components/parameters/limit'
 *     responses:
 *       200:
 *         description: Matching products
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 products:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Product'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
router.get("/search-products/:name", controller.searchProductsByName);

/**
 * @swagger
 * /featured-products:
 *   get:
 *     tags: [Products]
 *     summary: Get featured products (max 5)
 *     responses:
 *       200:
 *         description: List of up to 5 featured products
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Product'
 */
router.get("/featured-products", controller.featuredProducts);

/**
 * @swagger
 * /best-selling:
 *   get:
 *     tags: [Products]
 *     summary: Get best selling products (top 5 by sold copies)
 *     responses:
 *       200:
 *         description: Top 5 best sellers
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Product'
 */
router.get("/best-selling", controller.bestSelling);

/**
 * @swagger
 * /new-arrivals:
 *   get:
 *     tags: [Products]
 *     summary: Get newest products (latest 5)
 *     responses:
 *       200:
 *         description: 5 most recently added products
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Product'
 */
router.get("/new-arrivals", controller.newArrivals);

/**
 * @swagger
 * /products-by-category/{id}:
 *   get:
 *     tags: [Products]
 *     summary: Get products by category, sub-category, or sub-sub-category ID (paginated)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: categoryID, subCategoryID, or subSubCategoryID
 *       - $ref: '#/components/parameters/page'
 *       - $ref: '#/components/parameters/limit'
 *     responses:
 *       200:
 *         description: Paginated products for the given category
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 products:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Product'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
router.get("/products-by-category/:id", controller.productsByCategoryId);

/**
 * @swagger
 * /add-product:
 *   post:
 *     tags: [Products]
 *     summary: Add a new product (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductInput'
 *     responses:
 *       200:
 *         description: Product created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 */
router.post("/add-product", authenticateToken, authorizeAdmin, controller.addProduct);

/**
 * @swagger
 * /update-product/{id}:
 *   put:
 *     tags: [Products]
 *     summary: Update a product (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductInput'
 *     responses:
 *       200:
 *         description: Product updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 */
router.put("/update-product/:id", authenticateToken, authorizeAdmin, controller.updateProduct);

/**
 * @swagger
 * /delete-product/{id}:
 *   delete:
 *     tags: [Products]
 *     summary: Delete a product (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Product deleted
 */
router.delete("/delete-product/:id", authenticateToken, authorizeAdmin, controller.deleteProduct);

/**
 * @swagger
 * /products/{id}/featured:
 *   patch:
 *     tags: [Products]
 *     summary: Set or unset a product as featured (admin only, max 5 featured at a time)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [featured]
 *             properties:
 *               featured: { type: boolean }
 *     responses:
 *       200:
 *         description: Featured status updated
 *       400:
 *         description: Cannot have more than 5 featured products
 */
router.patch("/products/:id/featured", authenticateToken, authorizeAdmin, controller.setFeatured);

module.exports = router;
