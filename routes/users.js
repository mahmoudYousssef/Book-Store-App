const express = require("express");
const router = express.Router();

const User = require("../models/UserSchema");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

router.post("/register", async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({
      message: "Email, password, and name are required",
    });
  }

  let user = await User.findOne({ email });
  if (user) {
    return res.status(400).json({ message: "User Already Exists" });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const newUSer = new User({
    email,
    password: hashedPassword,
    name,
    role: "user", // Default role is set to "user"
  });

  await newUSer.save();

  let token = jwt.sign(
    { email, id: newUSer._id, role: newUSer.role },
    process.env.SECRET_KEY,
    {
      expiresIn: "1w",
    },
  );
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production", // Set to true in production
    sameSite: "1ax", // Adjust based on your needs
    maxAge: 7 * 24 * 60 * 60 * 1000, // 1 week
  });
  res
    .status(201)
    .json({ message: "User registered successfully", user: newUSer, token });
});

router.post("/signin", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({
      message: "Email and password are required",
    });
  }

  let user = await User.findOne({ email });
  if (user && (await bcrypt.compare(password, user.password))) {
    const role = user.role || "user"; // Default to "user" if role is not set
    let token = jwt.sign(
      { email, id: user._id, role },
      process.env.SECRET_KEY,
      {
        expiresIn: "1w",
      },
    );
      res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production", // Set to true in production
    sameSite: "1ax", // Adjust based on your needs
    maxAge: 7 * 24 * 60 * 60 * 1000, // 1 week
  });

    const redirectPath = role === "admin" ? "/admin" : "/";

    return res.status(201).json({
      message: "User Signin successful",
      user,
      token,
      role,
      redirect: redirectPath,
    });
  } else {
    return res.status(400).json({ message: "Invalid email or password" });
  }
});

router.get("/:id", async (req, res) => {
  const user = await User.findById(req.params.id, "-password");
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  return res.status(200).json({ user });
});

module.exports = router;
