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
    type: Number,
    require: true,
  },
  stock: {
    type: String,
    require: true,
    default: 0,
  },
  isFeautred: {
    type:Boolean,
    default: false,
  },
  isOnSale: {
    type: Boolean,
    default: false,
  },
  discountPercent: {
    type: String,
    default: "0",
  },
  category: {
    type:mongoose.Schema.ObjectId, ref:"Category"
  },
  coverImage: {
    type: String,
  },
});

module.exports = mongoose.model("Book", BookSchema);
