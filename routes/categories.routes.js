const express = require("express");
const router = express.Router();
const controller = require("../controllers/categories.controller");

router.get("/categories", controller.getCategories);

router.get("/categories/:id", controller.getCategoryById);

router.post("/categories", controller.addCategory);

router.put("/categories/:id", controller.updateCategory);

router.delete("/categories/:id", controller.deleteCategory);

router.post("/categories/:id/subcategories", controller.addSubCategory);

router.post(
  "/categories/:id/subcategories/:subId/subsub",
  controller.addSubSubCategory
);


router.delete(
  "/subcategories/:subId",
  controller.deleteSubCategory
);


router.delete(
  "/subsub/:subSubId",
  controller.deleteSubSubCategory
);

module.exports = router;
