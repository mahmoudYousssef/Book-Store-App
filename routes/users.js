const express = require("express");
const router = express.Router();

const User = require("../models/UserSchema");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { auth, cookieAuth } = require("../auth/middleware");

// one week in milliseconds, used for the auth cookie
const WEEK = 7 * 24 * 60 * 60 * 1000;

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
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: WEEK,
  });
  const { password: _hashedPassword, ...safeUser } = newUSer.toObject();

  res
    .status(201)
    .json({ message: "User registered successfully", user: safeUser, token });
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
    const role = (user.role || "user").trim(); // Default to "user" if role is not set
    let token = jwt.sign(
      { email, id: user._id, role },
      process.env.SECRET_KEY,
      {
        expiresIn: "1w",
      },
    );
    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: WEEK,
    });

    const redirectPath = role === "admin" ? "/admin" : "/";

    const { password: _hashedPassword, ...safeUser } = user.toObject();

    return res.status(200).json({
      message: "User Signin successful",
      user: safeUser,
      token,
      role,
      redirect: redirectPath,
    });
  } else {
    return res.status(400).json({ message: "Invalid email or password" });
  }
});

router.get("/verify", async (req, res) => {
  // Returns 200 with user: null when nobody is signed in, so a visitor simply
  // loading the site does not trigger a failed request in the console.
  const token = req.cookies.token;

  if (!token) {
    return res.status(200).json({ message: "Not signed in", user: null });
  }

  try {
    const decoded = jwt.verify(token, process.env.SECRET_KEY);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(200).json({ message: "Not signed in", user: null });
    }

    res.status(200).json({
      message: "Token valid",
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    return res.status(200).json({ message: "Not signed in", user: null });
  }
});
router.post("/logout", async(req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  res.status(200).json({ message: "Logged out successfully" });
});

router.get("/:id", auth, async (req, res) => {
  if (req.params.id !== req.user.id) {
    return res.status(403).json({ message: "Forbidden" });
  }
  res.json({ user: req.user });
});

module.exports = router;