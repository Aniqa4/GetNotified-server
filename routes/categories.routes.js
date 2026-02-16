/**
 * @swagger
 * tags:
 *   name: Categories
 *   description: Category management
 */

const express = require("express");
const router = express.Router();
const controller = require("../controllers/categories.controller");

/**
 * @swagger
 * /categories:
 *   get:
 *     summary: Get all categories
 *     tags: [Categories]
 *     responses:
 *       200:
 *         description: List of categories
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Category'
 */
router.get("/categories", controller.getCategories);

/**
 * @swagger
 * /categories/{id}:
 *   get:
 *     summary: Get category by id
 *     tags: [Categories]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: Category id
 *     responses:
 *       200:
 *         description: Category object
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Category'
 *       404:
 *         description: Category not found
 */
router.get("/categories/:id", controller.getCategoryById);

/**
 * @swagger
 * /categories:
 *   post:
 *     summary: Create a new category
 *     tags: [Categories]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Category'
 *     responses:
 *       201:
 *         description: Category created
 */
router.post("/categories", controller.addCategory);

/**
 * @swagger
 * /categories/{id}:
 *   put:
 *     summary: Update a category
 *     tags: [Categories]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Category'
 *     responses:
 *       200:
 *         description: Category updated
 */
router.put("/categories/:id", controller.updateCategory);

/**
 * @swagger
 * /categories/{id}:
 *   delete:
 *     summary: Delete a category
 *     tags: [Categories]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *     responses:
 *       204:
 *         description: Category deleted
 */
router.delete("/categories/:id", controller.deleteCategory);

/**
 * @swagger
 * /categories/{id}/subcategories:
 *   post:
 *     summary: Add subcategory to a category
 *     tags: [Categories]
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
 *             $ref: '#/components/schemas/SubCategory'
 *     responses:
 *       201:
 *         description: Subcategory added
 */
router.post("/categories/:id/subcategories", controller.addSubCategory);

/**
 * @swagger
 * /categories/{id}/subcategories/{subId}/subsub:
 *   post:
 *     summary: Add sub-subcategory
 *     tags: [Categories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: subId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SubSubCategory'
 *     responses:
 *       201:
 *         description: Sub-subcategory added
 */
router.post(
  "/categories/:id/subcategories/:subId/subsub",
  controller.addSubSubCategory
);


/**
 * @swagger
 * /subcategories/{subId}:
 *   delete:
 *     summary: Delete a subcategory by its id (no category id needed)
 *     tags: [Categories]
 *     parameters:
 *       - in: path
 *         name: subId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Subcategory deleted
 */
router.delete(
  "/subcategories/:subId",
  controller.deleteSubCategory
);


/**
 * @swagger
 * /subsub/{subSubId}:
 *   delete:
 *     summary: Delete a sub-subcategory by its id (no parent ids needed)
 *     tags: [Categories]
 *     parameters:
 *       - in: path
 *         name: subSubId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Sub-subcategory deleted
 */
router.delete(
  "/subsub/:subSubId",
  controller.deleteSubSubCategory
);

module.exports = router;
