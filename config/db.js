const mongoose = require("mongoose");
const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URI).then(() => {
    "mongoDB conected successfully";
  });
};

module.exports = connectDB;
