const express = require("express");
const router = express.Router();
const controller = require("../controllers/categories.controller");
const authenticateToken = require("../middleware/authenticateToken");
const authorizeAdmin = require("../middleware/authorizeAdmin");

router.get("/categories", controller.getCategories);
router.get("/categories/:id", controller.getCategoryById);

router.post("/categories", authenticateToken, authorizeAdmin, controller.addCategory);
router.put("/categories/:id", authenticateToken, authorizeAdmin, controller.updateCategory);
router.delete("/categories/:id", authenticateToken, authorizeAdmin, controller.deleteCategory);
router.post("/categories/:id/subcategories", authenticateToken, authorizeAdmin, controller.addSubCategory);
router.post("/categories/:id/subcategories/:subId/subsub", authenticateToken, authorizeAdmin, controller.addSubSubCategory);
router.delete("/subcategories/:subId", authenticateToken, authorizeAdmin, controller.deleteSubCategory);
router.delete("/subsub/:subSubId", authenticateToken, authorizeAdmin, controller.deleteSubSubCategory);

module.exports = router;
