// Seeds the store with real books and categories.
// Usage: npm run seed   (reads MONGO_URI from .env)
//
// Safe to run more than once: categories and books are upserted by name/title,
// so re-running updates the existing rows instead of duplicating them.

require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const Category = require("../models/CategorySchema");
const Book = require("../models/BookSchema");
const User = require("../models/UserSchema");

const { categories, books } = require("./seed-data");

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@bookstore.dev";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@12345";

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not set. Add it to your .env file.");
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");

  // Categories
  const categoryIds = {};
  for (const name of categories) {
    const category = await Category.findOneAndUpdate(
      { name },
      { name },
      { returnDocument: "after", upsert: true, setDefaultsOnInsert: true },
    );
    categoryIds[name] = category._id;
  }
  console.log(`Seeded ${categories.length} categories`);

  // Books
  let created = 0;
  let updated = 0;
  for (const book of books) {
    const payload = {
      ...book,
      category: categoryIds[book.category],
    };
    delete payload.categoryName;

    const existing = await Book.findOne({ title: book.title });
    if (existing) {
      await Book.updateOne({ _id: existing._id }, payload);
      updated += 1;
    } else {
      await Book.create(payload);
      created += 1;
    }
  }
  console.log(`Books: ${created} created, ${updated} updated`);

  // Admin account, so the dashboard is usable on a fresh database
  const admin = await User.findOne({ email: ADMIN_EMAIL });
  if (!admin) {
    await User.create({
      name: "Store Admin",
      email: ADMIN_EMAIL,
      password: await bcrypt.hash(ADMIN_PASSWORD, 10),
      role: "admin",
    });
    console.log(`Admin created: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  } else {
    console.log(`Admin already exists: ${ADMIN_EMAIL}`);
  }

  const total = await Book.countDocuments();
  console.log(`Done. ${total} books in the database.`);
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error("Seed failed:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
