const express = require("express");
const router = express.Router();
const controller = require("../controllers/auth.controller");
const authenticateToken = require("../middleware/authenticateToken");
const authorizeAdmin = require("../middleware/authorizeAdmin");
const { authLimiter } = require("../middleware/rateLimiter");

// Public routes (rate limited)
router.post("/signup", authLimiter, controller.signUp);
router.post("/signin", authLimiter, controller.signIn);
router.post("/google-signin", authLimiter, controller.googleSignUp);
router.post("/google-signup", authLimiter, controller.googleSignUp); // backwards compat
router.post("/refresh-token", authLimiter, controller.refreshAccessToken);
router.get("/verify-email/:token", controller.verifyEmail);

// Protected routes
router.post("/logout", authenticateToken, controller.logout);
router.post("/resend-verification", authenticateToken, controller.resendVerification);
router.get("/profile", authenticateToken, controller.getProfile);
router.put("/profile", authenticateToken, controller.updateProfile);
router.put("/change-password", authenticateToken, controller.changePassword);

// Admin routes
router.get("/admin/users", authenticateToken, authorizeAdmin, controller.listUsers);
router.post("/add-admin", authenticateToken, authorizeAdmin, controller.addAdmin);
router.post("/remove-admin", authenticateToken, authorizeAdmin, controller.removeAdmin);

module.exports = router;
