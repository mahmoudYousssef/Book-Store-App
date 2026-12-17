const express = require("express");
const mongoose = require("mongoose");
const Cart = require("../models/CartSchema");
const Book = require("../models/BookSchema");
const Order = require("../models/OrderSchema");
const { cookieAuth } = require("../auth/middleware");
const { CartError, toCents, updateTotals } = require("../services/cart");
const { supportsTransactions } = require("../services/mongo");

const router = express.Router();
router.use(cookieAuth);
const publicFields = "items currency totalCents createdAt";

function receipt({ _id, items, currency, totalCents, createdAt }) {
  return { _id, items, currency, totalCents, createdAt };
}

async function orderSnapshot(scope, cart, session) {
  if (!cart || !cart.items.length) throw new CartError(409, "Your cart is empty.");
  if (cart.__v !== scope.cartVersion) throw new CartError(409, "Your cart changed. Go back to review it before ordering.");

  const books = await Book.find({ _id: { $in: cart.items.map((item) => item.book) } })
    .select("title").session(session);
  const titles = new Map(books.map((book) => [String(book._id), book.title]));
  const items = cart.items.map(({ book, quantity, price }) => {
    const title = titles.get(String(book));
    if (!title) throw new CartError(409, "A book is no longer available. Remove it from your cart and try again.");
    const unitPriceCents = toCents(price);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || !Number.isSafeInteger(unitPriceCents) || unitPriceCents < 0) {
      throw new CartError(409, "An item in the cart needs to be removed and added again.");
    }
    return { book, title, quantity, unitPriceCents };
  });
  const totalCents = items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);
  if (!Number.isSafeInteger(totalCents)) throw new CartError(409, "Your cart total is invalid.");
  return new Order({ ...scope, items, totalCents });
}

function emptyCart(cart) {
  // Stock was reserved by the cart. Checkout never decrements it again.
  cart.items = [];
  updateTotals(cart);
}

async function checkoutWithTransaction(scope) {
  return mongoose.connection.transaction(async (session) => {
    const previous = await Order.findOne(scope).session(session).select(publicFields);
    if (previous) return { order: previous, created: false };

    const cart = await Cart.findOne({ _id: scope.cart, user: scope.user }).session(session);
    const order = await orderSnapshot(scope, cart, session);
    // Write the cart first to serialize concurrent checkouts and cart edits.
    emptyCart(cart);
    await cart.save({ session });
    const [saved] = await Order.create([order.toObject()], { session });
    return { order: receipt(saved), created: true };
  });
}

async function archiveOrder(cartId, pending) {
  // Both requests can safely finish the same order; only the matching marker is cleared.
  await Order.updateOne({ _id: pending._id }, { $setOnInsert: pending }, { upsert: true, timestamps: false });
  await Cart.updateOne({ _id: cartId, "pendingOrder._id": pending._id }, { $unset: { pendingOrder: "" } });
}

async function tryArchiveOrder(cartId, pending) {
  try {
    await archiveOrder(cartId, pending);
  } catch (error) {
    // The receipt is already durable in Cart. A retry can finish the Orders copy.
    console.error("Could not archive demo order:", error.message);
  }
}

async function checkoutStandalone(scope) {
  const previous = await Order.findOne(scope).select(publicFields);
  if (previous) return { order: previous, created: false };

  const cart = await Cart.findOne({ _id: scope.cart, user: scope.user }).select("+pendingOrder");
  const pending = cart?.pendingOrder;
  if (pending?.cartVersion === scope.cartVersion) {
    await tryArchiveOrder(cart._id, pending);
    return { order: receipt(pending), created: false };
  }
  if (!cart?.items.length || cart.__v !== scope.cartVersion) {
    // A request that passed the first read while another archived the order can still replay it.
    const archived = await Order.findOne(scope).select(publicFields);
    if (archived) return { order: archived, created: false };
    if (!cart?.items.length) throw new CartError(409, "Your cart is empty.");
    throw new CartError(409, "Your cart changed. Go back to review it before ordering.");
  }
  const order = await orderSnapshot(scope, cart, null);
  if (pending) await archiveOrder(cart._id, pending);

  // A version-checked write saves the receipt snapshot and empties the cart together.
  const snapshot = { ...order.toObject(), createdAt: new Date() };
  snapshot.updatedAt = snapshot.createdAt;
  cart.pendingOrder = snapshot;
  emptyCart(cart);
  try {
    await cart.save();
  } catch (error) {
    if (!(error instanceof mongoose.Error.VersionError)) throw error;
    const updated = await Cart.findOne({ _id: scope.cart, user: scope.user }).select("+pendingOrder");
    if (updated?.pendingOrder?.cartVersion === scope.cartVersion) {
      await tryArchiveOrder(updated._id, updated.pendingOrder);
      return { order: receipt(updated.pendingOrder), created: false };
    }
    const archived = await Order.findOne(scope).select(publicFields);
    if (archived) return { order: archived, created: false };
    throw new CartError(409, "Your cart changed. Go back to review it before ordering.");
  }
  await tryArchiveOrder(cart._id, snapshot);
  return { order: receipt(snapshot), created: true };
}

router.post("/", async (req, res, next) => {
  const { cartId, cartVersion } = req.body || {};
  if (!mongoose.isObjectIdOrHexString(cartId) || !Number.isSafeInteger(cartVersion) || cartVersion < 0) {
    return res.status(400).json({ message: "Review your cart before placing an order." });
  }
  try {
    const scope = { user: req.user.id, cart: cartId, cartVersion };
    const result = await supportsTransactions() ? await checkoutWithTransaction(scope) : await checkoutStandalone(scope);
    return res.status(result.created ? 201 : 200).json({ order: receipt(result.order) });
  } catch (error) {
    if (error instanceof CartError) return res.status(error.status).json({ message: error.message });
    return next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const orderId = req.params.id;
    if (!mongoose.isObjectIdOrHexString(orderId)) return res.status(404).json({ message: "Order not found." });
    const scope = { _id: orderId, user: req.user.id };
    const order = await Order.findOne(scope).select(publicFields);
    if (order) return res.json({ order: receipt(order) });

    // A standalone checkout stays readable while its Orders copy is pending.
    if (!(await supportsTransactions())) {
      const cart = await Cart.findOne({ user: req.user.id, "pendingOrder._id": new mongoose.Types.ObjectId(orderId) })
        .select("+pendingOrder");
      if (cart?.pendingOrder) {
        await tryArchiveOrder(cart._id, cart.pendingOrder);
        return res.json({ order: receipt(cart.pendingOrder) });
      }
      const archivedBetweenReads = await Order.findOne(scope).select(publicFields);
      if (archivedBetweenReads) return res.json({ order: receipt(archivedBetweenReads) });
    }
    return res.status(404).json({ message: "Order not found." });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
