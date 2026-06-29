const express = require("express");
const router = express.Router();
const controller = require("../controllers/auth.controller");
const authenticateToken = require("../middleware/authenticateToken");
const authorizeAdmin = require("../middleware/authorizeAdmin");
const { authLimiter } = require("../middleware/rateLimiter");

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication and user management
 */

/**
 * @swagger
 * /signup:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new user
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password, confirmPassword]
 *             properties:
 *               name: { type: string }
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 8, description: "Min 8 chars, 1 uppercase, 1 number" }
 *               confirmPassword: { type: string }
 *               phone: { type: string }
 *               address: { type: string }
 *     responses:
 *       201:
 *         description: Registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthTokens'
 *       400:
 *         description: Validation error or email already registered
 */
// Public routes (rate limited)
router.post("/signup", authLimiter, controller.signUp);
/**
 * @swagger
 * /signin:
 *   post:
 *     tags: [Auth]
 *     summary: Sign in with email and password
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: Sign in successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthTokens'
 *       401:
 *         description: Invalid email or password
 */
router.post("/signin", authLimiter, controller.signIn);
/**
 * @swagger
 * /google-signin:
 *   post:
 *     tags: [Auth]
 *     summary: Sign in or register with Google
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token]
 *             properties:
 *               token: { type: string, description: Google ID token }
 *     responses:
 *       200:
 *         description: Google sign in successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthTokens'
 *       400:
 *         description: Invalid or missing Google token
 */
router.post("/google-signin", authLimiter, controller.googleSignUp);
router.post("/google-signup", authLimiter, controller.googleSignUp); // backwards compat

/**
 * @swagger
 * /refresh-token:
 *   post:
 *     tags: [Auth]
 *     summary: Refresh access token using a refresh token
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200:
 *         description: New token pair issued
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 accessToken: { type: string }
 *                 refreshToken: { type: string }
 *       401:
 *         description: Invalid or expired refresh token
 */
router.post("/refresh-token", authLimiter, controller.refreshAccessToken);

/**
 * @swagger
 * /forgot-password:
 *   post:
 *     tags: [Auth]
 *     summary: Request a password reset email
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email }
 *               appType: { type: string, enum: [admin], description: "Pass 'admin' to send link pointing to admin panel" }
 *     responses:
 *       200:
 *         description: Reset email sent if account exists (always returns 200 to prevent enumeration)
 */
router.post("/forgot-password", authLimiter, controller.forgotPassword);

/**
 * @swagger
 * /reset-password/{token}:
 *   post:
 *     tags: [Auth]
 *     summary: Reset password using the token from the reset email
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [password, confirmPassword]
 *             properties:
 *               password: { type: string, minLength: 8 }
 *               confirmPassword: { type: string }
 *     responses:
 *       200:
 *         description: Password reset successfully
 *       400:
 *         description: Invalid/expired token or validation error
 */
router.post("/reset-password/:token", authLimiter, controller.resetPassword);

/**
 * @swagger
 * /verify-email/{token}:
 *   get:
 *     tags: [Auth]
 *     summary: Verify email address using the token from the verification email
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Email verified successfully
 *       400:
 *         description: Invalid or expired verification link
 */
router.get("/verify-email/:token", controller.verifyEmail);

/**
 * @swagger
 * /logout:
 *   post:
 *     tags: [Auth]
 *     summary: Logout and invalidate tokens
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200:
 *         description: Logged out successfully
 */
// Protected routes
router.post("/logout", authenticateToken, controller.logout);

/**
 * @swagger
 * /resend-verification:
 *   post:
 *     tags: [Auth]
 *     summary: Resend verification email
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Verification email resent
 *       400:
 *         description: Email already verified
 */
router.post("/resend-verification", authenticateToken, controller.resendVerification);

/**
 * @swagger
 * /profile:
 *   get:
 *     tags: [Auth]
 *     summary: Get current user's profile
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *   put:
 *     tags: [Auth]
 *     summary: Update current user's profile
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               phone: { type: string }
 *               address: { type: string }
 *               profilePicture: { type: string }
 *     responses:
 *       200:
 *         description: Profile updated
 */
router.get("/profile", authenticateToken, controller.getProfile);
router.put("/profile", authenticateToken, controller.updateProfile);

/**
 * @swagger
 * /change-password:
 *   put:
 *     tags: [Auth]
 *     summary: Change password
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword, confirmNewPassword]
 *             properties:
 *               currentPassword: { type: string }
 *               newPassword: { type: string }
 *               confirmNewPassword: { type: string }
 *     responses:
 *       200:
 *         description: Password changed. All sessions invalidated.
 *       401:
 *         description: Current password is incorrect
 */
router.put("/change-password", authenticateToken, controller.changePassword);

/**
 * @swagger
 * /admin/users:
 *   get:
 *     tags: [Auth]
 *     summary: List all users (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/page'
 *       - $ref: '#/components/parameters/limit'
 *       - in: query
 *         name: role
 *         schema: { type: string, enum: [user, admin] }
 *         description: Filter by role
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *         description: Search by name or email
 *     responses:
 *       200:
 *         description: Paginated list of users
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 users:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/User'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
// Admin routes
router.get("/admin/users", authenticateToken, authorizeAdmin, controller.listUsers);

/**
 * @swagger
 * /add-admin:
 *   post:
 *     tags: [Auth]
 *     summary: Promote a user to admin (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email }
 *     responses:
 *       200:
 *         description: User promoted to admin
 *       404:
 *         description: User not found
 */
router.post("/add-admin", authenticateToken, authorizeAdmin, controller.addAdmin);

/**
 * @swagger
 * /remove-admin:
 *   post:
 *     tags: [Auth]
 *     summary: Remove admin privileges from a user (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email }
 *     responses:
 *       200:
 *         description: Admin privileges removed
 *       400:
 *         description: Cannot remove own privileges or user is not an admin
 */
router.post("/remove-admin", authenticateToken, authorizeAdmin, controller.removeAdmin);

module.exports = router;
