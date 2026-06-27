const Cart = require("../models/cart");
const Product = require("../models/products");

function getAvailableStock(product, variantLabel, sizeLabel) {
  if (!product.hasVariants) return product.availableQuantity || 0;
  const variant = product.variants.find((v) => v.label === variantLabel);
  if (!variant) return 0;
  if (variant.hasSizes) {
    const size = variant.sizes.find((s) => s.label === sizeLabel);
    return size ? (size.quantity || 0) : 0;
  }
  return variant.quantity || 0;
}

function validateItem(product, variantLabel, sizeLabel) {
  if (!product.hasVariants) return;
  if (!variantLabel) throw { status: 400, message: `variantLabel required for "${product.productName}"` };
  const variant = product.variants.find((v) => v.label === variantLabel);
  if (!variant) throw { status: 400, message: `Variant "${variantLabel}" not found in "${product.productName}"` };
  if (variant.hasSizes) {
    if (!sizeLabel) throw { status: 400, message: `sizeLabel required for variant "${variantLabel}"` };
    const size = variant.sizes.find((s) => s.label === sizeLabel);
    if (!size) throw { status: 400, message: `Size "${sizeLabel}" not found in variant "${variantLabel}"` };
  }
}

async function buildEnrichedItems(cartItems) {
  if (!cartItems.length) return [];
  const productIds = [...new Set(cartItems.map((i) => i.productId.toString()))];
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  return cartItems.map((item) => {
    const product = productMap.get(item.productId.toString());
    if (!product) return null;
    const effectivePrice = product.discountedPrice != null ? product.discountedPrice : product.price;
    let productImage = product.productImage?.[0] || null;
    if (item.variantLabel) {
      const variant = product.variants.find((v) => v.label === item.variantLabel);
      if (variant?.image) productImage = variant.image;
    }
    return {
      _id: item._id,
      productId: product._id,
      productName: product.productName,
      productImage,
      price: product.price,
      discountedPrice: product.discountedPrice ?? null,
      variantLabel: item.variantLabel,
      sizeLabel: item.sizeLabel,
      quantity: item.quantity,
      availableStock: getAvailableStock(product, item.variantLabel, item.sizeLabel),
      finalPrice: effectivePrice * item.quantity,
    };
  }).filter(Boolean);
}

exports.getCart = async (req, res) => {
  try {
    const query = { userId: req.user.userId };
    const cart = await Cart.findOne(query);
    if (!cart || cart.items.length === 0) return res.json({ success: true, items: [] });

    const items = await buildEnrichedItems(cart.items);
    res.json({ success: true, items });
  } catch (error) {
    if (error?.status) return res.status(error.status).json({ message: error.message });
    res.status(500).send(error);
  }
};

exports.addToCart = async (req, res) => {
  try {
    const query = { userId: req.user.userId };
    const { productId, variantLabel = null, sizeLabel = null, quantity = 1 } = req.body;

    if (!productId) return res.status(400).json({ message: "productId is required" });
    const qty = parseInt(quantity);
    if (isNaN(qty) || qty < 1) return res.status(400).json({ message: "quantity must be a positive integer" });

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    validateItem(product, variantLabel, sizeLabel);

    let cart = await Cart.findOne(query);
    if (!cart) cart = new Cart({ userId: req.user.userId, items: [] });

    const existingIdx = cart.items.findIndex(
      (i) =>
        i.productId.toString() === productId.toString() &&
        i.variantLabel === variantLabel &&
        i.sizeLabel === sizeLabel
    );

    const newQty = existingIdx >= 0 ? cart.items[existingIdx].quantity + qty : qty;
    const stock = getAvailableStock(product, variantLabel, sizeLabel);

    if (newQty > stock) {
      return res.status(400).json({ message: `Only ${stock} unit(s) available in stock` });
    }

    if (existingIdx >= 0) {
      cart.items[existingIdx].quantity = newQty;
    } else {
      cart.items.push({ productId, variantLabel, sizeLabel, quantity: qty });
    }

    const saved = await cart.save();
    const items = await buildEnrichedItems(saved.items);
    res.status(201).json({ success: true, items });
  } catch (error) {
    if (error?.status) return res.status(error.status).json({ message: error.message });
    res.status(500).send(error);
  }
};

exports.updateCartItem = async (req, res) => {
  try {
    const query = { userId: req.user.userId };
    const qty = parseInt(req.body.quantity);
    if (isNaN(qty) || qty < 1) return res.status(400).json({ message: "quantity must be a positive integer" });

    const cart = await Cart.findOne(query);
    if (!cart) return res.status(404).json({ message: "Cart not found" });

    const item = cart.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ message: "Cart item not found" });

    const product = await Product.findById(item.productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const stock = getAvailableStock(product, item.variantLabel, item.sizeLabel);
    if (qty > stock) return res.status(400).json({ message: `Only ${stock} unit(s) available in stock` });

    item.quantity = qty;
    const saved = await cart.save();
    const items = await buildEnrichedItems(saved.items);
    res.json({ success: true, items });
  } catch (error) {
    if (error?.status) return res.status(error.status).json({ message: error.message });
    res.status(500).send(error);
  }
};

exports.removeCartItem = async (req, res) => {
  try {
    const query = { userId: req.user.userId };
    const cart = await Cart.findOne(query);
    if (!cart) return res.status(404).json({ message: "Cart not found" });

    const item = cart.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ message: "Cart item not found" });

    cart.items.pull({ _id: req.params.itemId });
    await cart.save();
    res.json({ success: true, message: "Item removed from cart" });
  } catch (error) {
    if (error?.status) return res.status(error.status).json({ message: error.message });
    res.status(500).send(error);
  }
};

exports.clearCart = async (req, res) => {
  try {
    const query = { userId: req.user.userId };
    await Cart.findOneAndUpdate(query, { items: [] });
    res.json({ success: true, message: "Cart cleared" });
  } catch (error) {
    if (error?.status) return res.status(error.status).json({ message: error.message });
    res.status(500).send(error);
  }
};

exports.adminGetCarts = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;
    const filter = { "items.0": { $exists: true } };

    const [carts, total] = await Promise.all([
      Cart.find(filter)
        .populate("userId", "name email")
        .populate("items.productId", "productName productImage price discountedPrice")
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Cart.countDocuments(filter),
    ]);

    res.json({
      success: true,
      carts,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).send(error);
  }
};
