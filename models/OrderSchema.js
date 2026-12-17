const mongoose = require("mongoose");

const orderItem = new mongoose.Schema({
  book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },
  title: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  unitPriceCents: { type: Number, required: true, min: 0 },
}, { _id: false });

const order = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  cart: { type: mongoose.Schema.Types.ObjectId, ref: "Cart", required: true },
  cartVersion: { type: Number, required: true },
  items: { type: [orderItem], required: true },
  currency: { type: String, enum: ["USD"], default: "USD" },
  totalCents: { type: Number, required: true, min: 0 },
}, { timestamps: true });

order.index({ user: 1, cart: 1, cartVersion: 1 }, { unique: true });

module.exports = mongoose.model("Order", order);
