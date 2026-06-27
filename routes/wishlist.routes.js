const express = require("express");
const router = express.Router();
const controller = require("../controllers/wishlist.controller");
const authenticateToken = require("../middleware/authenticateToken");
const authorizeAdmin = require("../middleware/authorizeAdmin");

/**
 * @swagger
 * tags:
 *   name: Wishlist
 *   description: User wishlist (authenticated users only)
 */

/**
 * @swagger
 * /wishlist:
 *   get:
 *     tags: [Wishlist]
 *     summary: Get current user's wishlist with product details
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Wishlist products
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
 */
router.get("/wishlist", authenticateToken, controller.getWishlist);

/**
 * @swagger
 * /wishlist/items:
 *   post:
 *     tags: [Wishlist]
 *     summary: Add a product to the wishlist (no-op if already present)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [productId]
 *             properties:
 *               productId: { type: string }
 *     responses:
 *       201:
 *         description: Added to wishlist
 *       404:
 *         description: Product not found
 */
router.post("/wishlist/items", authenticateToken, controller.addToWishlist);

/**
 * @swagger
 * /wishlist/items/{productId}:
 *   delete:
 *     tags: [Wishlist]
 *     summary: Remove a product from the wishlist
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Removed from wishlist
 *       404:
 *         description: Wishlist not found
 */
router.delete("/wishlist/items/:productId", authenticateToken, controller.removeFromWishlist);

/**
 * @swagger
 * /admin/wishlists:
 *   get:
 *     tags: [Wishlist]
 *     summary: Get all non-empty user wishlists with user and product details (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/page'
 *       - $ref: '#/components/parameters/limit'
 *     responses:
 *       200:
 *         description: Paginated list of wishlists
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 wishlists:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       _id: { type: string }
 *                       userId:
 *                         type: object
 *                         properties:
 *                           _id: { type: string }
 *                           name: { type: string }
 *                           email: { type: string }
 *                       productIds:
 *                         type: array
 *                         items:
 *                           type: object
 *                           properties:
 *                             _id: { type: string }
 *                             productName: { type: string }
 *                             productImage: { type: array, items: { type: string } }
 *                             price: { type: number }
 *                             discountedPrice: { type: number, nullable: true }
 *                       updatedAt: { type: string, format: date-time }
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
router.get("/admin/wishlists", authenticateToken, authorizeAdmin, controller.adminGetWishlists);

module.exports = router;
