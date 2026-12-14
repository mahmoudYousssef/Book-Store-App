const express = require("express");
const router = express.Router();
const Book = require("../models/BookSchema");
const multer = require("multer");
const { auth } = require("../auth/middleware");




const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "./public/images");
  },
  filename: (req, file, cb) => {
    const filename = Date.now() + "-" + file.originalname;
    cb(null, filename);
  },
});

const upload = multer({ storage: storage });

router.post("/createBook",auth("admin"), upload.single("coverImage"), async (req, res) => {
  try {
    const {
      title,
      author,
      description,
      price,
      stock,
      isFeatured,
      isOnSale,
      discountPercent,
      category,
      coverImage,
    } = req.body;

    if (!title || !author || !description || !price || !stock || !category) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    const newBook = new Book({
      title,
      author,
      description,
      price,
      stock,
      isFeatured,
      isOnSale,
      discountPercent,
      category,
      coverImage : req.file ?.filename,
    });

    await newBook.save();

    res
      .status(201)
      .json({ message: "Book created successfully", book: newBook });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/getBooks",auth("admin"), async (req, res) => {
  try {
    const books = await Book.find().populate("category", "name");
    return res.status(200).json({ books });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:id",auth("admin"), async (req, res) => {
  try {
    const book = await Book.findById(req.params.id).populate(
      "category",
      "name",
    );
    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }
    res.status(200).json(book);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/updatedBook/:id", upload.single("coverImage"), async (req, res) => {
  try {
    const updatedBook = await Book.findByIdAndUpdate(
      req.params.id,
      req.body,

      { new: true }, // after updating the book, return the updated book instead of the old one
    ).populate("category", "name");
    if (!updatedBook) {
      return res.status(404).json({ message: "Book not found" });
    }
    res
      .status(200)
      .json({ message: "Book updated successfully", book: updatedBook });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/deleteBook/:id", upload.single("coverImage"), async (req, res) => {
  try {
    const deletedBook = await Book.findByIdAndDelete(req.params.id);
    if (!deletedBook) {
      return res.status(404).json({ message: "Book not found" });
    }
    res.status(200).json({ message: "Book deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
