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
  });

  await newUSer.save();

  let token = jwt.sign({ email, id: newUSer._id }, process.env.JWT_SECRET_Key, {
    expiresIn: "1w",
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
    let token = jwt.sign({ email, id: user._id }, process.env.SECRET_KEY, {
      expiresIn: "1w"});

      return res.status(201).json({ message: "Signin successful", user, token });
  }
  else{
    return res.status(400).json({ message: "Invalid email or password" });
  }

  res.json({ message: "Signin successful", user, token });
});

router.get("/:id", async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  return res.status(200).json({ user });
})
  
  

module.exports = router;
