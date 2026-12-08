const express = require("express");
const app = express();

const cors = require("cors");
const dotenv = require("dotenv").config();

// const connectDB = require("./config/db");

// connectDB();

app.use(cors());

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`server is runing on port ${PORT}`);
});
