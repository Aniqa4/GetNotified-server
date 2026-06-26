const mongoose = require("mongoose");
const Product = require("../models/products");
const { sendProductNotification } = require("../utils/notificationService");
const { cloudinary } = require("../utils/cloudinary");

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}


async function deleteCloudinaryImages(images) {
  const base = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`;
  const urls = Array.isArray(images) ? images : [images];
  for (const url of urls) {
    if (typeof url === "string" && url.startsWith(base)) {
      const publicId = url.slice(base.length).replace(/^v\d+\//, "").replace(/\.[^.]+$/, "");
      try { await cloudinary.uploader.destroy(publicId); } catch {}
    }
  }
}

function computeAvailableQuantity(variants) {
  return variants.reduce((sum, v) => {
    if (v.hasSizes) return sum + v.sizes.reduce((s, sz) => s + (sz.quantity || 0), 0);
    return sum + (v.quantity || 0);
  }, 0);
}

const EXCLUDE_CATEGORY = { categoryName: 0, categoryID: 0, subCategoryName: 0, subCategoryID: 0, subSubCategoryName: 0, subSubCategoryID: 0 };

function toPublicProduct(doc) {
  const obj = doc.toObject ? doc.toObject({ virtuals: true }) : { ...doc };
  delete obj.availableQuantity;
  delete obj.soldQuantity;
  if (Array.isArray(obj.variants)) {
    obj.variants = obj.variants.map((v) => {
      const stripped = { ...v };
      delete stripped.quantity;
      if (Array.isArray(stripped.sizes)) {
        stripped.sizes = stripped.sizes.map((sz) => {
          const s = { ...sz };
          delete s.quantity;
          return s;
        });
      }
      return stripped;
    });
  }
  return obj;
}

// Get all products
exports.getProducts = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const [result, total] = await Promise.all([
      Product.find({}, EXCLUDE_CATEGORY).skip(skip).limit(parseInt(limit)),
      Product.countDocuments(),
    ]);

    res.json({
      success: true,
      products: result.map(toPublicProduct),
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
    res.send(result ? toPublicProduct(result) : null);
  } catch (error) {
    res.status(500).send(error);
  }
};

// Search products by name (partial, case-insensitive)
exports.searchProductsByName = async (req, res) => {
  try {
    const regex = new RegExp(escapeRegex(req.params.name), "i");
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const [result, total] = await Promise.all([
      Product.find({ productName: regex }, EXCLUDE_CATEGORY).sort({ productName: 1 }).skip(skip).limit(parseInt(limit)),
      Product.countDocuments({ productName: regex }),
    ]);

    res.json({
      success: true,
      products: result.map(toPublicProduct),
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).send(error);
  }
};

// Get featured products (max 5)
exports.featuredProducts = async (req, res) => {
  try {
    const result = await Product.find({ featured: true }, EXCLUDE_CATEGORY).sort({ createdAt: -1 }).limit(5);
    res.send(result.map(toPublicProduct));
  } catch (error) {
    res.status(500).send(error);
  }
};

// Best selling
exports.bestSelling = async (req, res) => {
  try {
    const result = await Product.find({}, EXCLUDE_CATEGORY).sort({ soldQuantity: -1 }).limit(5);
    res.send(result.map(toPublicProduct));
  } catch (error) {
    res.status(500).send(error);
  }
};

// New arrivals (latest added)
exports.newArrivals = async (req, res) => {
  try {
    const result = await Product.find({}, EXCLUDE_CATEGORY).sort({ createdAt: -1 }).limit(5);
    res.send(result.map(toPublicProduct));
  } catch (error) {
    res.status(500).send(error);
  }
};

// Products by category (_id of category)
exports.productsByCategoryId = async (req, res) => {
  try {
    const id = req.params.id;
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;
    const filter = { $or: [{ categoryID: id }, { subCategoryID: id }, { subSubCategoryID: id }] };

    const [result, total] = await Promise.all([
      Product.find(filter, EXCLUDE_CATEGORY).skip(skip).limit(parseInt(limit)),
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      products: result.map(toPublicProduct),
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).send(error);
  }
};

// Admin-only: full product list including stock fields
exports.adminGetProducts = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const [result, total] = await Promise.all([
      Product.find({}, EXCLUDE_CATEGORY).skip(skip).limit(parseInt(limit)),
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

// Admin-only: full product detail including stock fields
exports.adminGetProduct = async (req, res) => {
  try {
    const result = await Product.findById(req.params.id);
    if (!result) return res.status(404).json({ message: "Product not found" });
    res.send(result);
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

    if (body.hasVariants && Array.isArray(body.variants) && body.variants.length > 0) {
      body.availableQuantity = computeAvailableQuantity(body.variants);
    }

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

    // Delete removed product-level images
    if (body.productImage && existing.productImage) {
      const newImages = Array.isArray(body.productImage) ? body.productImage : [body.productImage];
      const oldImages = Array.isArray(existing.productImage) ? existing.productImage : [existing.productImage];
      const removed = oldImages.filter((url) => !newImages.includes(url));
      if (removed.length) await deleteCloudinaryImages(removed);
    }

    // Delete removed variant images
    if (Array.isArray(body.variants)) {
      const newVariantImages = body.variants.map((v) => v.image).filter(Boolean);
      const oldVariantImages = existing.variants.map((v) => v.image).filter(Boolean);
      const removedVariantImages = oldVariantImages.filter((url) => !newVariantImages.includes(url));
      if (removedVariantImages.length) await deleteCloudinaryImages(removedVariantImages);

      // Recompute availableQuantity from new variants
      if (body.hasVariants || existing.hasVariants) {
        body.availableQuantity = computeAvailableQuantity(body.variants);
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

    if (product.productImage?.length) await deleteCloudinaryImages(product.productImage);

    const variantImages = (product.variants || []).map((v) => v.image).filter(Boolean);
    if (variantImages.length) await deleteCloudinaryImages(variantImages);

    res.json(product);
  } catch (error) {
    res.status(500).send(error);
  }
};
