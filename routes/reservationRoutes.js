const express = require('express');
const router = express.Router();
const Reservation = require('../models/Reservation');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const mongoose = require('mongoose');

// Middleware to get user from request, assume user id in header or something
// For simplicity, assume req.user is set

// GET /reservations - get all reservations of user
router.get('/', async (req, res) => {
  try {
    const userId = req.user; // assume set by auth middleware
    const reservations = await Reservation.find({ user: userId }).populate('items.product');
    res.json(reservations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /reservations/:id - get one reservation of user
router.get('/:id', async (req, res) => {
  try {
    const userId = req.user;
    const reservation = await Reservation.findOne({ _id: req.params.id, user: userId }).populate('items.product');
    if (!reservation) return res.status(404).json({ error: 'Reservation not found' });
    res.json(reservation);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /reserveACart - reserve the entire cart
router.post('/reserveACart', async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const userId = req.user;
    const cart = await Cart.findOne({ user: userId }).populate('items.product').session(session);
    if (!cart || cart.items.length === 0) {
      await session.abortTransaction();
      return res.status(400).json({ error: 'Cart is empty' });
    }

    // Check stock
    for (let item of cart.items) {
      if (item.product.quantity < item.quantity) {
        await session.abortTransaction();
        return res.status(400).json({ error: `Insufficient stock for ${item.product.name}` });
      }
    }

    // Create reservation
    const reservation = new Reservation({
      user: userId,
      items: cart.items
    });
    await reservation.save({ session });

    // Update product quantities
    for (let item of cart.items) {
      await Product.findByIdAndUpdate(item.product._id, { $inc: { quantity: -item.quantity } }, { session });
    }

    // Clear cart
    cart.items = [];
    await cart.save({ session });

    await session.commitTransaction();
    res.json(reservation);
  } catch (err) {
    await session.abortTransaction();
    res.status(500).json({ error: err.message });
  } finally {
    session.endSession();
  }
});

// POST /reserveItems - reserve specific items
router.post('/reserveItems', async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const userId = req.user;
    const { items } = req.body; // [{ productId, quantity }]

    // Check stock
    for (let item of items) {
      const product = await Product.findById(item.productId).session(session);
      if (!product || product.quantity < item.quantity) {
        await session.abortTransaction();
        return res.status(400).json({ error: `Insufficient stock for product ${item.productId}` });
      }
    }

    // Create reservation
    const reservationItems = items.map(item => ({ product: item.productId, quantity: item.quantity }));
    const reservation = new Reservation({
      user: userId,
      items: reservationItems
    });
    await reservation.save({ session });

    // Update quantities
    for (let item of items) {
      await Product.findByIdAndUpdate(item.productId, { $inc: { quantity: -item.quantity } }, { session });
    }

    await session.commitTransaction();
    res.json(reservation);
  } catch (err) {
    await session.abortTransaction();
    res.status(500).json({ error: err.message });
  } finally {
    session.endSession();
  }
});

// POST /cancelReserve/:id - cancel reservation
router.post('/cancelReserve/:id', async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const userId = req.user;
    const reservation = await Reservation.findOne({ _id: req.params.id, user: userId }).session(session);
    if (!reservation || reservation.status !== 'active') {
      await session.abortTransaction();
      return res.status(404).json({ error: 'Reservation not found or not active' });
    }

    // Restore quantities
    for (let item of reservation.items) {
      await Product.findByIdAndUpdate(item.product, { $inc: { quantity: item.quantity } }, { session });
    }

    // Update status
    reservation.status = 'cancelled';
    await reservation.save({ session });

    await session.commitTransaction();
    res.json({ message: 'Reservation cancelled' });
  } catch (err) {
    await session.abortTransaction();
    res.status(500).json({ error: err.message });
  } finally {
    session.endSession();
  }
});

module.exports = router;