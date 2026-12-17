const express = require("express");
const mongoose = require("mongoose");
const Cart = require("../models/CartSchema");
const Book = require("../models/BookSchema");
const { cookieAuth } = require("../auth/middleware");
const { CartError, toCents, updateTotals } = require("../services/cart");
const { supportsTransactions } = require("../services/mongo");

const router = express.Router();
router.use(cookieAuth);
const bookFields = { path: "items.book", select: "title author price coverImage stock", transform: (book, id) => book || { _id: id } };

router.get("/", async (req, res, next) => {
  try {
    const cart = await Cart.findOneAndUpdate({ user: req.user.id }, { $setOnInsert: { user: req.user.id } }, { upsert: true, returnDocument: "after" }).populate(bookFields);
    return res.json({ success: true, cart });
  } catch (error) {
    return next(error);
  }
});

function changeCart(change) {
  return async (req, res, next) => {
    const bookId = req.params.bookId || req.body?.bookId;
    if (!mongoose.isObjectIdOrHexString(bookId)) return res.status(400).json({ message: "Invalid book ID." });
    const quantity = req.body?.quantity;
    if (change === "update" && (!Number.isSafeInteger(quantity) || quantity < 1)) {
      return res.status(400).json({ message: "Quantity must be a whole number of at least one." });
    }
    try {
      const mutate = async (session) => {
        const current = await Cart.findOne({ user: req.user.id }).session(session)
          || new Cart({ user: req.user.id, items: [] });
        const item = current.items.find((entry) => entry.book.equals(bookId));
        if (!item && change !== "add") throw new CartError(404, "Item not found in cart.");
        const oldQuantity = item?.quantity || 0;
        const newQuantity = change === "add" ? oldQuantity + 1 : change === "remove" ? 0 : quantity;
        const delta = newQuantity - oldQuantity;
        const book = await Book.findById(bookId).session(session);
        if (!book && change !== "remove") throw new CartError(404, "Book not found.");
        if (!item && (!Number.isSafeInteger(toCents(book.price)) || book.price < 0)) {
          throw new CartError(409, "This book has an invalid price.");
        }
        let inventoryUpdated = false;
        if (book && delta !== 0) {
          const updated = await Book.updateOne(
            delta > 0 ? { _id: bookId, stock: { $gte: delta } } : { _id: bookId },
            { $inc: { stock: -delta } }, { session },
          );
          inventoryUpdated = updated.modifiedCount === 1;
          if (!inventoryUpdated && delta > 0) throw new CartError(409, "Not enough stock.");
        }
        if (change === "remove") item.deleteOne();
        else if (item) item.quantity = newQuantity;
        else current.items.push({ book: bookId, price: toCents(book.price) / 100, quantity: newQuantity });
        updateTotals(current);
        try {
          await current.save({ session });
        } catch (error) {
          // Replica sets roll back both writes. Standalone use is for local demos.
          if (!session && inventoryUpdated) await Book.updateOne({ _id: bookId }, { $inc: { stock: delta } });
          if (!session && (error instanceof mongoose.Error.VersionError || error.code === 11000)) {
            throw new CartError(409, "Your cart changed. Reload it and try again.");
          }
          throw error;
        }
        return current.populate(bookFields);
      };
      const cart = await supportsTransactions()
        ? await mongoose.connection.transaction(mutate)
        : await mutate(null);
      return res.json({ success: true, cart });
    } catch (error) {
      if (error instanceof CartError) return res.status(error.status).json({ message: error.message });
      return next(error);
    }
  };
}

router.post("/add", changeCart("add"));
router.put("/update", changeCart("update"));
router.delete("/remove/:bookId", changeCart("remove"));

module.exports = router;
