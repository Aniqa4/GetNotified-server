const express = require("express");
const router = express.Router();
const controller = require("../controllers/cart.controller");
const authenticateToken = require("../middleware/authenticateToken");
const authorizeAdmin = require("../middleware/authorizeAdmin");

/**
 * @swagger
 * tags:
 *   name: Cart
 *   description: Shopping cart (authenticated users only)
 */

/**
 * @swagger
 * /cart:
 *   get:
 *     tags: [Cart]
 *     summary: Get current user's cart with enriched product details
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cart items
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CartItem'
 *   delete:
 *     tags: [Cart]
 *     summary: Clear all items from the cart
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cart cleared
 */
router.get("/cart", authenticateToken, controller.getCart);
router.delete("/cart", authenticateToken, controller.clearCart);

/**
 * @swagger
 * /cart/items:
 *   post:
 *     tags: [Cart]
 *     summary: Add an item to the cart — increments quantity if the same product/variant/size already exists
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
 *               quantity: { type: integer, minimum: 1, default: 1 }
 *               variantLabel: { type: string, description: "Required when product hasVariants is true", example: "Red" }
 *               sizeLabel: { type: string, description: "Required when variant hasSizes is true", example: "M" }
 *     responses:
 *       201:
 *         description: Item added — returns updated cart
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CartItem'
 *       400:
 *         description: Validation error or insufficient stock
 *       404:
 *         description: Product not found
 */
router.post("/cart/items", authenticateToken, controller.addToCart);

/**
 * @swagger
 * /cart/items/{itemId}:
 *   put:
 *     tags: [Cart]
 *     summary: Update the quantity of a cart item
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [quantity]
 *             properties:
 *               quantity: { type: integer, minimum: 1 }
 *     responses:
 *       200:
 *         description: Updated cart
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CartItem'
 *       400:
 *         description: Insufficient stock
 *       404:
 *         description: Cart or item not found
 *   delete:
 *     tags: [Cart]
 *     summary: Remove a specific item from the cart
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Item removed
 *       404:
 *         description: Cart or item not found
 */
router.put("/cart/items/:itemId", authenticateToken, controller.updateCartItem);
router.delete("/cart/items/:itemId", authenticateToken, controller.removeCartItem);

/**
 * @swagger
 * /admin/carts:
 *   get:
 *     tags: [Cart]
 *     summary: Get all non-empty user carts with user and product details (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/page'
 *       - $ref: '#/components/parameters/limit'
 *     responses:
 *       200:
 *         description: Paginated list of carts
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 carts:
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
 *                       items:
 *                         type: array
 *                         items:
 *                           type: object
 *                           properties:
 *                             _id: { type: string }
 *                             productId:
 *                               type: object
 *                               properties:
 *                                 _id: { type: string }
 *                                 productName: { type: string }
 *                                 productImage: { type: array, items: { type: string } }
 *                                 price: { type: number }
 *                                 discountedPrice: { type: number, nullable: true }
 *                             variantLabel: { type: string, nullable: true }
 *                             sizeLabel: { type: string, nullable: true }
 *                             quantity: { type: integer }
 *                       updatedAt: { type: string, format: date-time }
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
router.get("/admin/carts", authenticateToken, authorizeAdmin, controller.adminGetCarts);

module.exports = router;
