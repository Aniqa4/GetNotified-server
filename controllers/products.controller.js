const mongoose = require("mongoose");
const Product = require("../models/products");
const { sendProductNotification } = require("../utils/notificationService");
const { cloudinary } = require("../utils/cloudinary");

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Get all products
exports.getProducts = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const [result, total] = await Promise.all([
      Product.find().skip(skip).limit(parseInt(limit)),
      Product.countDocuments(),
    ]);

    res.json({
      success: true,
      products: result,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
    });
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
    const regex = new RegExp(escapeRegex(req.params.name), "i");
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

    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const [result, total] = await Promise.all([
      Product.find({ productName: regex }, projection).sort({ productName: 1 }).skip(skip).limit(parseInt(limit)),
      Product.countDocuments({ productName: regex }),
    ]);

    res.json({
      success: true,
      products: result,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
    });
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

    const result = await Product.find({ featured: true }, projection).sort({ createdAt: -1 }).limit(5);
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

    const result = await Product.find({}, projection).sort({ soldCopies: -1 }).limit(5);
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

    const result = await Product.find({}, projection).sort({ createdAt: -1 }).limit(5);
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

    const id = req.params.id;
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;
    const filter = { $or: [{ categoryID: id }, { subCategoryID: id }, { subSubCategoryID: id }] };

    const [result, total] = await Promise.all([
      Product.find(filter, projection).skip(skip).limit(parseInt(limit)),
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      products: result,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).send(error);
  }
};

function parseProductImage(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try { return JSON.parse(value); } catch { return [value]; }
  }
  return value;
}

// Add product — admin only (enforced in route)
exports.addProduct = async (req, res) => {
  try {
    const body = { ...req.body, productImage: parseProductImage(req.body.productImage) };
    const result = await Product.create(body);
    const userId = req.user.userId;
    if (userId) sendProductNotification(result, userId).catch((err) => console.error("sendProductNotification failed:", err));
    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Update product by _id — admin only (enforced in route)
exports.updateProduct = async (req, res) => {
  try {
    const body = req.body.productImage !== undefined
      ? { ...req.body, productImage: parseProductImage(req.body.productImage) }
      : req.body;

    const existing = await Product.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Product not found" });

    // Delete old Cloudinary image if productImage is being replaced
    if (body.productImage && existing.productImage && body.productImage !== existing.productImage) {
      const base = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`;
      if (existing.productImage.startsWith(base)) {
        const withoutBase = existing.productImage.slice(base.length);
        const withoutVersion = withoutBase.replace(/^v\d+\//, "");
        const publicId = withoutVersion.replace(/\.[^.]+$/, "");
        await cloudinary.uploader.destroy(publicId);
      }
    }

    const result = await Product.findByIdAndUpdate(req.params.id, body, { new: true });
    res.send(result);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Set featured status (max 5, enforced atomically) — admin only (enforced in route)
exports.setFeatured = async (req, res) => {
  try {
    const { featured } = req.body;
    const productId = req.params.id;

    if (typeof featured !== "boolean") {
      return res.status(400).send({ error: "featured must be true or false" });
    }

    if (!featured) {
      const updatedProduct = await Product.findByIdAndUpdate(productId, { featured: false }, { new: true });
      if (!updatedProduct) return res.status(404).send({ error: "Product not found" });
      return res.send(updatedProduct);
    }

    // Use a transaction to atomically check the limit and update
    const session = await mongoose.startSession();
    try {
      let updatedProduct;
      await session.withTransaction(async () => {
        const count = await Product.countDocuments({ featured: true }, { session });
        if (count >= 5) {
          throw Object.assign(new Error("Cannot have more than 5 featured products"), { status: 400 });
        }
        updatedProduct = await Product.findByIdAndUpdate(
          productId,
          { featured: true },
          { new: true, session }
        );
        if (!updatedProduct) {
          throw Object.assign(new Error("Product not found"), { status: 404 });
        }
      });
      res.send(updatedProduct);
    } catch (err) {
      if (err.status) return res.status(err.status).send({ error: err.message });
      throw err;
    } finally {
      session.endSession();
    }
  } catch (error) {
    res.status(500).send(error);
  }
};

// Delete product by _id — admin only (enforced in route)
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    if (product.productImage) {
      // e.g. https://res.cloudinary.com/<cloud>/image/upload/v1782241685/products/abc123.jpg
      const base = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`;
      if (product.productImage.startsWith(base)) {
        const withoutBase = product.productImage.slice(base.length); // "v1782241685/products/abc123.jpg"
        const withoutVersion = withoutBase.replace(/^v\d+\//, "");   // "products/abc123.jpg"
        const publicId = withoutVersion.replace(/\.[^.]+$/, "");     // "products/abc123"
        await cloudinary.uploader.destroy(publicId);
      }
    }

    res.json(product);
  } catch (error) {
    res.status(500).send(error);
  }
};
