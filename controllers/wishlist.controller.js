const Wishlist = require("../models/wishlist");
const Product = require("../models/products");


exports.getWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({ userId: req.user.userId });
    if (!wishlist || wishlist.productIds.length === 0) return res.json({ success: true, products: [] });

    const products = await Product.find({ _id: { $in: wishlist.productIds } });
    res.json({ success: true, products });
  } catch (error) {
    res.status(500).send(error);
  }
};

exports.addToWishlist = async (req, res) => {
  try {
    const { productId } = req.body;
    if (!productId) return res.status(400).json({ message: "productId is required" });

    const exists = await Product.exists({ _id: productId });
    if (!exists) return res.status(404).json({ message: "Product not found" });

    await Wishlist.findOneAndUpdate(
      { userId: req.user.userId },
      { $addToSet: { productIds: productId } },
      { upsert: true }
    );

    res.status(201).json({ success: true, message: "Added to wishlist" });
  } catch (error) {
    res.status(500).send(error);
  }
};

exports.removeFromWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOneAndUpdate(
      { userId: req.user.userId },
      { $pull: { productIds: req.params.productId } }
    );
    if (!wishlist) return res.status(404).json({ message: "Wishlist not found" });
    res.json({ success: true, message: "Removed from wishlist" });
  } catch (error) {
    res.status(500).send(error);
  }
};

exports.adminGetWishlists = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;
    const filter = { "productIds.0": { $exists: true } };

    const [wishlists, total] = await Promise.all([
      Wishlist.find(filter)
        .populate("userId", "name email")
        .populate("productIds", "productName productImage price discountedPrice")
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Wishlist.countDocuments(filter),
    ]);

    res.json({
      success: true,
      wishlists,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).send(error);
  }
};
