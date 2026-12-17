const express = require("express");
const path = require("path");
const fs = require("fs");
const app = express();

const cors = require("cors");
const dotenv = require("dotenv").config();
const cookieParser = require("cookie-parser");

const connectDB = require("./config/db");

// Cover images are written here by multer and served from /images/<file>
const IMAGES_DIR = path.join(__dirname, "public", "images");
fs.mkdirSync(IMAGES_DIR, { recursive: true });

app.use(cookieParser());

connectDB();

app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json());

app.use("/images", express.static(IMAGES_DIR));

app.use("/users", require("./routes/users"));
app.use("/books", require("./routes/books"));
app.use("/category", require("./routes/category"));
app.use("/admin", require("./routes/admin"));
app.use("/carts", require("./routes/carts"));

// 5000 by default: 3000 is the React dev server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`server is runing on port ${PORT}`);
});
