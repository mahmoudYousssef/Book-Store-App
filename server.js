const express = require("express");
const path = require("path");
const fs = require("fs");
const app = express();

const cors = require("cors");
const cookieParser = require("cookie-parser");

// Cover images are written here by multer and served from /images/<file>.
// On a serverless host the filesystem is read-only, so this must not be fatal.
const IMAGES_DIR = path.join(__dirname, "public", "images");
try {
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
} catch (error) {
  console.warn("image directory is not writable:", error.message);
}

app.use(cookieParser());

// Comma separated list so the deployed front end can be added without code changes
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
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
app.use("/orders", require("./routes/orders"));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON request." });
  }
  console.error(error);
  return res.status(500).json({ message: "Something went wrong. Please try again." });
});

if (require.main === module) {
  require("dotenv").config();
  const connectDB = require("./config/db");
  connectDB().then(async () => {
    // Build the unique indexes before the first transaction or cart upsert.
    await Promise.all([require("./models/CartSchema").init(), require("./models/OrderSchema").init()]);
    const port = process.env.PORT || 5000;
    app.listen(port, () => console.log(`Server running on port ${port}`));
  }).catch(async (error) => {
    console.error("Server startup failed:", error.message);
    await require("mongoose").disconnect();
    process.exitCode = 1;
  });
}

module.exports = app;
