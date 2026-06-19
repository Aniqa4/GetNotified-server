const express = require("express");
const router = express.Router();
const controller = require("../controllers/categories.controller");
const authenticateToken = require("../middleware/authenticateToken");
const authorizeAdmin = require("../middleware/authorizeAdmin");

/**
 * @swagger
 * tags:
 *   name: Categories
 *   description: Product categories and sub-categories
 */

/**
 * @swagger
 * /categories:
 *   get:
 *     tags: [Categories]
 *     summary: Get all categories (paginated)
 *     parameters:
 *       - $ref: '#/components/parameters/page'
 *       - $ref: '#/components/parameters/limit'
 *     responses:
 *       200:
 *         description: Paginated category list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 categories:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Category'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *   post:
 *     tags: [Categories]
 *     summary: Add a new category (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [categoryName]
 *             properties:
 *               categoryName: { type: string }
 *               description: { type: string }
 *               subCategories:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     name: { type: string }
 *                     description: { type: string }
 *     responses:
 *       201:
 *         description: Category created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Category'
 */
router.get("/categories", controller.getCategories);

/**
 * @swagger
 * /categories/{id}:
 *   get:
 *     tags: [Categories]
 *     summary: Get a category by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Category found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Category'
 *       404:
 *         description: Category not found
 *   put:
 *     tags: [Categories]
 *     summary: Update a category (admin only)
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
 *             properties:
 *               categoryName: { type: string }
 *               description: { type: string }
 *               subCategories: { type: array, items: { type: object } }
 *     responses:
 *       200:
 *         description: Category updated
 *       404:
 *         description: Category not found
 *   delete:
 *     tags: [Categories]
 *     summary: Delete a category (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Category deleted
 *       404:
 *         description: Category not found
 */
router.get("/categories/:id", controller.getCategoryById);

router.post("/categories", authenticateToken, authorizeAdmin, controller.addCategory);
router.put("/categories/:id", authenticateToken, authorizeAdmin, controller.updateCategory);
router.delete("/categories/:id", authenticateToken, authorizeAdmin, controller.deleteCategory);

/**
 * @swagger
 * /categories/{id}/subcategories:
 *   post:
 *     tags: [Categories]
 *     summary: Add a sub-category to a category (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: Category ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *     responses:
 *       201:
 *         description: Sub-category added
 *       404:
 *         description: Category not found
 */
router.post("/categories/:id/subcategories", authenticateToken, authorizeAdmin, controller.addSubCategory);

/**
 * @swagger
 * /categories/{id}/subcategories/{subId}/subsub:
 *   post:
 *     tags: [Categories]
 *     summary: Add a sub-sub-category (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: subId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *     responses:
 *       201:
 *         description: Sub-sub-category added
 *       404:
 *         description: Category or sub-category not found
 */
router.post("/categories/:id/subcategories/:subId/subsub", authenticateToken, authorizeAdmin, controller.addSubSubCategory);

/**
 * @swagger
 * /subcategories/{subId}:
 *   delete:
 *     tags: [Categories]
 *     summary: Delete a sub-category by ID (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: subId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Sub-category deleted
 *       404:
 *         description: Sub-category not found
 */
router.delete("/subcategories/:subId", authenticateToken, authorizeAdmin, controller.deleteSubCategory);

/**
 * @swagger
 * /subsub/{subSubId}:
 *   delete:
 *     tags: [Categories]
 *     summary: Delete a sub-sub-category by ID (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: subSubId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Sub-sub-category deleted
 *       404:
 *         description: Sub-sub-category not found
 */
router.delete("/subsub/:subSubId", authenticateToken, authorizeAdmin, controller.deleteSubSubCategory);

module.exports = router;
