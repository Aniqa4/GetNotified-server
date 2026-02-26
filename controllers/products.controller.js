const Product = require("../models/products");
const { sendProductNotification } = require("../utils/notificationService");

// Get all products
exports.getProducts = async (req, res) => {
  try {
    const result = await Product.find();
    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Get product by _id
exports.getProduct = async (req, res) => {
  try {
    const result = await Product.findById(req.params.id);
    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Search products by name (partial, case-insensitive)
exports.searchProductsByName = async (req, res) => {
  try {
    const regex = new RegExp(req.params.name, "i"); // 'i' for case-insensitive
    const projection = {
      productName: 1,
      productImage: 1,
      price: 1,
      discountedPrice: 1,
      finalPrice: 1,
      availableCopies: 1,
      soldCopies: 1,
      categoryID: 1,
      categoryName: 1,
      subCategoryID: 1,
      subCategoryName: 1,
      subSubCategoryID: 1,
      subSubCategoryName: 1,
    };

    const result = await Product.find({ productName: regex }, projection).sort({
      productName: 1,
    });

    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Get featured products (max 5)
exports.featuredProducts = async (req, res) => {
  try {
    const projection = {
      productName: 1,
      productImage: 1,
      price: 1,
      discountedPrice: 1,
      finalPrice: 1,
      availableCopies: 1,
      soldCopies: 1,
      categoryID: 1,
      categoryName: 1,
      subCategoryID: 1,
      subCategoryName: 1,
      subSubCategoryID: 1,
      subSubCategoryName: 1,
      featured: 1,
    };

    const result = await Product.find({ featured: true }, projection)
      .sort({ createdAt: -1 })
      .limit(5);

    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Best selling
exports.bestSelling = async (req, res) => {
  try {
    const projection = {
      productName: 1,
      productImage: 1,
      price: 1,
      discountedPrice: 1,
      finalPrice: 1,
      soldCopies: 1,
      availableCopies: 1,
      categoryID: 1,
      categoryName: 1,
      subCategoryID: 1,
      subCategoryName: 1,
      subSubCategoryID: 1,
      subSubCategoryName: 1,
    };

    const result = await Product.find({}, projection)
      .sort({ soldCopies: -1 })
      .limit(5);

    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// New arrivals (latest added)
exports.newArrivals = async (req, res) => {
  try {
    const projection = {
      productName: 1,
      productImage: 1,
      price: 1,
      discountedPrice: 1,
      finalPrice: 1,
      soldCopies: 1,
      availableCopies: 1,
      categoryID: 1,
      categoryName: 1,
      subCategoryID: 1,
      subCategoryName: 1,
      subSubCategoryID: 1,
      subSubCategoryName: 1,
    };

    const result = await Product.find({}, projection)
      .sort({ createdAt: -1 })
      .limit(5);

    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Products by category (_id of category)
exports.productsByCategoryId = async (req, res) => {
  try {
    const projection = {
      productName: 1,
      productImage: 1,
      price: 1,
      discountedPrice: 1,
      finalPrice: 1,
      soldCopies: 1,
      availableCopies: 1,
      categoryID: 1,
      categoryName: 1,
      subCategoryID: 1,
      subCategoryName: 1,
      subSubCategoryID: 1,
      subSubCategoryName: 1,
    };

    // Match products whose any category id equals the provided id
    const id = req.params.id;
    const result = await Product.find(
      { $or: [{ categoryID: id }, { subCategoryID: id }, { subSubCategoryID: id }] },
      projection
    );

    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Add product
exports.addProduct = async (req, res) => {
  try {
    const result = await Product.create(req.body);
    
    // Emit notification via socket.io. pass the authenticated user id so the
    // database entry can be saved successfully (schema requires userId).
    const io = req.app.get("io");
    if (io) {
      // JWT payload uses "userId" field, not "id"
      const userId = req.user && (req.user.userId || req.user.id);
      if (!userId) {
        console.warn(
          "addProduct: no userId available on req.user (expected userId), notification will not be saved"
        );
      }
      await sendProductNotification(io, result, userId);
    }
    
    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Update product by _id
exports.updateProduct = async (req, res) => {
  try {
    const result = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      upsert: true,
    });

    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Set featured status (max 5)
exports.setFeatured = async (req, res) => {
  try {
    const { featured } = req.body;
    const productId = req.params.id;

    if (typeof featured !== "boolean") {
      return res.status(400).send({ error: "featured must be true or false" });
    }

    if (featured) {
      const count = await Product.countDocuments({ featured: true });
      if (count >= 5) {
        return res
          .status(400)
          .send({ error: "Cannot have more than 5 featured products" });
      }
    }

    const updatedProduct = await Product.findByIdAndUpdate(
      productId,
      { featured },
      { new: true }
    );

    if (!updatedProduct)
      return res.status(404).send({ error: "Product not found" });

    res.send(updatedProduct);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Delete product by _id
exports.deleteProduct = async (req, res) => {
  try {
    const result = await Product.findByIdAndDelete(req.params.id);
    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};
