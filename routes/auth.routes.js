const express = require("express");
const router = express.Router();
const controller = require("../controllers/auth.controller");
const authenticateToken = require("../middleware/authenticateToken");
const authorizeAdmin = require("../middleware/authorizeAdmin");

// Public routes
router.post("/signup", controller.signUp);
router.post("/signin", controller.signIn);
router.post("/google-signup", controller.googleSignUp);

// Protected routes (requires authentication)
router.get("/profile", authenticateToken, controller.getProfile);
router.put("/profile", authenticateToken, controller.updateProfile);

// Admin routes (requires authentication and admin role)
router.post("/add-admin", authenticateToken, authorizeAdmin, controller.addAdmin);

module.exports = router;
