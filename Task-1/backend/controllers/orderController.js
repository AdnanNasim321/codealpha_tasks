const crypto = require('node:crypto');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');

function generateUniqueOrderId() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SE-${datePart}-${randomHex}`;
}

async function createOrder(req, res, next) {
  const decremented = [];

  try {
    const customerName =
      typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const shippingAddress =
      typeof req.body?.shippingAddress === 'string' ? req.body.shippingAddress.trim() : '';
    const items = Array.isArray(req.body?.products) ? req.body.products : [];

    if (customerName.length < 2) {
      return res.status(400).json({ message: 'Please enter a valid customer name.' });
    }
    if (!/^[+\d\s()-]{7,20}$/.test(phone)) {
      return res.status(400).json({ message: 'Please enter a valid phone number.' });
    }
    if (shippingAddress.length < 8) {
      return res.status(400).json({ message: 'Please enter a complete delivery address.' });
    }
    if (items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty. Add items before checking out.' });
    }

    // Aggregate quantities per productId in case duplicates are passed
    const quantityById = new Map();
    for (const entry of items) {
      const productId = entry?.productId || entry?.product;
      const quantity = Number(entry?.quantity);

      if (!productId || !mongoose.isValidObjectId(productId)) {
        return res.status(400).json({ message: 'Invalid product ID in cart.' });
      }
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return res.status(400).json({ message: 'Item quantity must be a positive whole number.' });
      }

      const key = String(productId);
      quantityById.set(key, (quantityById.get(key) || 0) + quantity);
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const [productId, quantity] of quantityById.entries()) {
      const updatedProduct = await Product.findOneAndUpdate(
        { _id: productId, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true }
      );

      if (!updatedProduct) {
        const existing = await Product.findById(productId).lean();
        const reason = existing
          ? `Insufficient stock for "${existing.name}". Available: ${existing.stock}.`
          : 'One of the products in your cart is no longer available.';
        const err = new Error(reason);
        err.statusCode = 400;
        throw err;
      }

      decremented.push({ productId, quantity });
      const linePrice = Number((updatedProduct.price * quantity).toFixed(2));
      totalAmount = Number((totalAmount + linePrice).toFixed(2));

      orderItems.push({
        product: updatedProduct._id,
        name: updatedProduct.name,
        image: updatedProduct.image,
        quantity,
        price: updatedProduct.price
      });
    }

    const order = await Order.create({
      orderId: generateUniqueOrderId(),
      user: req.user._id,
      customerName,
      products: orderItems,
      shippingAddress,
      phone,
      totalAmount,
      paymentMethod: 'COD',
      orderStatus: 'Pending'
    });

    return res.status(201).json({ order });
  } catch (err) {
    // Roll back stock decrements if a later item or order write fails
    for (const item of decremented) {
      await Product.findByIdAndUpdate(item.productId, { $inc: { stock: item.quantity } }).catch(
        () => {}
      );
    }
    return next(err);
  }
}

async function getMyOrders(req, res, next) {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    return res.json({ orders });
  } catch (err) {
    return next(err);
  }
}

async function getOrderById(req, res, next) {
  try {
    const param = req.params.id;
    const query = mongoose.isValidObjectId(param)
      ? { $or: [{ _id: param }, { orderId: param }] }
      : { orderId: param };

    const order = await Order.findOne(query).lean();
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (String(order.user) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You are not authorized to view this order.' });
    }

    return res.json({ order });
  } catch (err) {
    return next(err);
  }
}

module.exports = { createOrder, getMyOrders, getOrderById };
