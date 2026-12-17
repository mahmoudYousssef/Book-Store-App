const express = require("express");
const router = express.Router();

const Category = require("../models/CategorySchema");


router.post("/createCategory", async (req, res) => {
  try{

      const { name } = req.body;

  if (!name) {
    return res.status(400).json({
      message: "Category name is required",
    });
  }

  const newCategory = new Category({
    name
  });

  await newCategory.save();

  res.status(201).json({ message: "Category created successfully", category: newCategory });
  }
  catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error creating category", error });
  }

});
router.get("/getCategories", async (req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 })
    if (!categories) {
      return res.status(404).json({ message: "Category not found" });
    }
    res.status(200).json(categories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
module.exports = router;

