const express = require("express");
const router = express.Router();
const path = require("path");
const Book = require("../models/BookSchema");
const multer = require("multer");
const { cookieAuth, adminOnly } = require("../auth/middleware");

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, "..", "public", "images"));
  },
  filename: function (req, file, cb) {
    const filename =
      Date.now() + "-" + file.fieldname + path.extname(file.originalname);
    cb(null, filename);
  },
});

const upload = multer({ storage: storage });

// multipart/form-data sends every field as a string, so "false" would be
// stored as true by mongoose. Coerce the flags and numbers explicitly.
const toBoolean = (value) => value === true || value === "true" || value === "on";
const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isNaN(parsed) ? fallback : parsed;
};

router.post(
  "/createBook",
  cookieAuth,
  adminOnly,
  upload.single("coverImage"),
  async (req, res) => {
    try {
      const {
        title,
        author,
        description,
        price,
        stock,
        isFeatured,
        category,
        discountPercent,
        isOnSale,
      } = req.body;

      if (!title || !author || !description || !price || !stock) {
        return res.status(400).json({ error: "All fields are required" });
      }

      const newBook = new Book({
        title,
        author,
        description,
        price: toNumber(price),
        stock: toNumber(stock),
        isFeatured: toBoolean(isFeatured),
        isOnSale: toBoolean(isOnSale),
        discountPercent: toNumber(discountPercent),
        category: category || undefined,
        coverImage: req.file?.filename,
      });

      await newBook.save();
      res
        .status(201)
        .json({ message: "Book created successfully", book: newBook });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },
);

router.get("/getBooks", cookieAuth, adminOnly, async (req, res) => {
  try {
    const books = await Book.find()
      .populate("category", "name")
      .sort({ title: 1 });

    return res.json(books);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const book = await Book.findById(req.params.id).populate("category", "name");
    if (!book) {
      return res.status(404).json({ message: "Book Is Not Found" });
    }

    return res.json(book);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/updateBook/:id", cookieAuth, adminOnly, async (req, res) => {
  try {
    const book = await Book.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: "after",
      runValidators: true,
    }).populate("category", "name");

    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }
    res.json({ message: "Book updated successfully", book });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/deleteBook/:id", cookieAuth, adminOnly, async (req, res) => {
  try {
    const book = await Book.findByIdAndDelete(req.params.id);

    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }

    res.json({ message: "Book deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
