const Category = require("../models/categories");

// Get all categories
exports.getCategories = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const [result, total] = await Promise.all([
      Category.find().skip(skip).limit(parseInt(limit)),
      Category.countDocuments(),
    ]);

    res.json({
      success: true,
      categories: result,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).send(error);
  }
};

// Get category by ID
exports.getCategoryById = async (req, res) => {
  try {
    const result = await Category.findById(req.params.id);
    if (!result) return res.status(404).send({ message: "Category not found" });

    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Add new category (accepts optional subCategories array)
exports.addCategory = async (req, res) => {
  try {
    const category = new Category({
      categoryName: req.body.categoryName,
      description: req.body.description,
      subCategories: req.body.subCategories || [],
    });

    const saved = await category.save();
    res.status(201).send(saved);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Update category (overwrites subCategories if provided)
exports.updateCategory = async (req, res) => {
  try {
    const updated = await Category.findByIdAndUpdate(
      req.params.id,
      {
        categoryName: req.body.categoryName,
        description: req.body.description,
        subCategories: req.body.subCategories || [],
      },
      { new: true }
    );

    if (!updated)
      return res.status(404).send({ message: "Category not found" });

    res.send(updated);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Delete category
exports.deleteCategory = async (req, res) => {
  try {
    const deleted = await Category.findByIdAndDelete(req.params.id);

    if (!deleted)
      return res.status(404).send({ message: "Category not found" });

    res.send({ message: "Category deleted successfully" });
  } catch (error) {
    res.status(500).send(error);
  }
};

// Add a subcategory to a category
exports.addSubCategory = async (req, res) => {
  try {
    const { name, description } = req.body;
    const updated = await Category.findByIdAndUpdate(
      req.params.id,
      { $push: { subCategories: { name, description } } },
      { new: true }
    );

    if (!updated)
      return res.status(404).send({ message: "Category not found" });

    res.status(201).send(updated);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Add a sub-sub-category to a specific subcategory
exports.addSubSubCategory = async (req, res) => {
  try {
    const { name, description } = req.body;
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).send({ message: "Category not found" });

    const sub = category.subCategories.id(req.params.subId);
    if (!sub) return res.status(404).send({ message: "Subcategory not found" });

    sub.subSubCategories.push({ name, description });
    await category.save();

    res.status(201).send(category);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Delete a subcategory (supports both /categories/:id/subcategories/:subId and /subcategories/:subId)
exports.deleteSubCategory = async (req, res) => {
  try {
    const subId = req.params.subId;
    if (!subId) return res.status(400).send({ message: "subId is required" });

    let updated;
    if (req.params.id && req.params.subId) {
      // Remove by known category id
      updated = await Category.findByIdAndUpdate(
        req.params.id,
        { $pull: { subCategories: { _id: subId } } },
        { new: true }
      );
    } else {
      // Find category that contains the subcategory and remove it
      updated = await Category.findOneAndUpdate(
        { "subCategories._id": subId },
        { $pull: { subCategories: { _id: subId } } },
        { new: true }
      );
    }

    // Fallback: if atomic update didn't work, do manual removal
    if (!updated) {
      const category = await Category.findOne({ "subCategories._id": subId });
      if (!category) return res.status(404).send({ message: "Subcategory not found" });

      const sub = category.subCategories.id(subId);
      if (!sub) return res.status(404).send({ message: "Subcategory not found" });

      sub.remove();
      await category.save();
      updated = category;
    }

    res.send(updated);
  } catch (error) {
    console.error("deleteSubCategory error:", error);
    res.status(500).send({ message: "Internal Server Error" });
  }
};

// Delete a sub-sub-category (supports both /categories/:id/subcategories/:subId/subsub/:subSubId and /subsub/:subSubId)
exports.deleteSubSubCategory = async (req, res) => {
  try {
    const subSubId = req.params.subSubId;
    if (!subSubId) return res.status(400).send({ message: "subSubId is required" });

    let updated;
    if (req.params.id && req.params.subId && req.params.subSubId) {
      // Use array filter to remove from specific subcategory
      updated = await Category.findOneAndUpdate(
        { _id: req.params.id, "subCategories._id": req.params.subId },
        { $pull: { "subCategories.$.subSubCategories": { _id: subSubId } } },
        { new: true }
      );
    } else {
      // Remove from whichever subcategory contains it
      updated = await Category.findOneAndUpdate(
        { "subCategories.subSubCategories._id": subSubId },
        { $pull: { "subCategories.$[].subSubCategories": { _id: subSubId } } },
        { new: true }
      );
    }

    // Fallback: if atomic update didn't work, do manual removal
    if (!updated) {
      const category = await Category.findOne({ "subCategories.subSubCategories._id": subSubId });
      if (!category) return res.status(404).send({ message: "Sub-subcategory not found" });

      let removed = false;
      for (const sub of category.subCategories) {
        const subSub = sub.subSubCategories.id(subSubId);
        if (subSub) {
          subSub.remove();
          removed = true;
          break;
        }
      }

      if (!removed) return res.status(404).send({ message: "Sub-subcategory not found" });

      await category.save();
      updated = category;
    }

    res.send(updated);
  } catch (error) {
    console.error("deleteSubSubCategory error:", error);
    res.status(500).send({ message: "Internal Server Error" });
  }
};
