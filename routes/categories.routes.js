const express = require("express");
const router = express.Router();
const controller = require("../controllers/categories.controller");
const authenticateToken = require("../middleware/authenticateToken");

router.get("/categories", controller.getCategories);

router.get("/categories/:id", controller.getCategoryById);

router.post("/categories", authenticateToken, controller.addCategory);

router.put("/categories/:id", authenticateToken, controller.updateCategory);

router.delete("/categories/:id", authenticateToken, controller.deleteCategory);

router.post("/categories/:id/subcategories", authenticateToken, controller.addSubCategory);

router.post(
  "/categories/:id/subcategories/:subId/subsub",
  authenticateToken,
  controller.addSubSubCategory
);


router.delete(
  "/subcategories/:subId",
  authenticateToken,
  controller.deleteSubCategory
);


router.delete(
  "/subsub/:subSubId",
  authenticateToken,
  controller.deleteSubSubCategory
);

module.exports = router;
