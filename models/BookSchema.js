const mongoose = require("mongoose");

const BookSchema = new mongoose.Schema({
  title: {
    type: String,
    require: true,
  },
  author: {
    type: String,
    require: true,
  },
  description: {
    type: String,
    require: true,
  },
  price: {
    type: number,
    require: true,
  },
  stock: {
    type: String,
    require: true,
    default: 0,
  },
  isFeautred: {
    type: Boolian,
    default: false,
  },
  isOnSale: {
    type: Boolian,
    default: false,
  },
  discountPercent: {
    type: Boolian,
    default: false,
  },
  category: {
    type:mongoose.Schema.ObjectId, ref:"Category"
  },
  coverImage: {
    type: String,
  },
});

module.exports = mongoose.model("Book", BookSchema);
