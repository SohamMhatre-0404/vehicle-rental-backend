// Backend/Controllers/authController.js
const { validationResult } = require("express-validator");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../Models/User");

const jwtSecret = process.env.JWT_SECRET;
const jwtExpiry = process.env.JWT_EXPIRES_IN || "7d";

if (!jwtSecret) {
  console.warn("WARNING: JWT_SECRET is not set. Please set it in .env");
}

// POST /api/auth/register
exports.register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { name, email, password } = req.body;
  try {
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ message: "User with this email already exists" });

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    user = new User({ name, email, password: hashed });
    await user.save();

    const payload = { userId: user._id, role: user.role };
    const token = jwt.sign(payload, jwtSecret, { expiresIn: jwtExpiry });

    res.status(201).json({
      message: "User registered",
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    console.error("register error:", err);
    res.status(500).json({ message: "Registration failed", error: err.message });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    const payload = { userId: user._id, role: user.role };
    const token = jwt.sign(payload, jwtSecret, { expiresIn: jwtExpiry });

    res.json({
      message: "Login successful",
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    console.error("login error:", err);
    res.status(500).json({ message: "Login failed", error: err.message });
  }
};

// GET /api/auth/profile  (protected)
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    console.error("getProfile error:", err);
    res.status(500).json({ message: "Failed to fetch profile", error: err.message });
  }
};

// PATCH /api/auth/profile  (protected)
exports.updateProfile = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const userId = req.user.userId;
    const { name, email, phone, bio } = req.body;

    if (!name || !email) {
      return res.status(400).json({ message: "Name and email are required" });
    }

    const existing = await User.findOne({ email });
    if (existing && existing._id.toString() !== userId) {
      return res.status(400).json({ message: "Email already in use by another account" });
    }

    const updated = await User.findByIdAndUpdate(
      userId,
      { name, email, phone, bio },
      { new: true, runValidators: true, context: "query" }
    ).select("-password");

    if (!updated) return res.status(404).json({ message: "User not found" });

    res.json(updated);
  } catch (err) {
    console.error("updateProfile error:", err);
    res.status(500).json({ message: "Failed to update profile", error: err.message });
  }
};

//
// -------------------- Admin related functions (added) --------------------
//

// POST /api/auth/create-first-admin
// This endpoint is intended to be called once from Postman while no admin exists
// POST /api/auth/create-admin  (admin-only)
exports.createAdmin = async (req, res) => {
  try {
    // admin guard (extra safety)
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(409).json({ message: "User already exists" });
    }

    const hashed = await bcrypt.hash(password, 10);

    const admin = await User.create({
      name,
      email,
      password: hashed,
      role: "admin",
    });

    res.status(201).json({
      message: "Admin created successfully",
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (err) {
    console.error("createAdmin error:", err);
    res.status(500).json({ message: "Server error" });
  }
};


// GET /api/auth/users  (admin-only)
exports.listUsers = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit || "100", 10), 500);
    const skip = Math.max(parseInt(req.query.skip || "0", 10), 0);

    const users = await User.find().select("-password").skip(skip).limit(limit).sort({ createdAt: -1 });
    const total = await User.countDocuments();

    return res.json({ total, count: users.length, users });
  } catch (err) {
    console.error("listUsers error:", err);
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};

// PATCH /api/auth/users/:id/role  (admin-only)  body: { role: "admin" | "user" }
exports.changeUserRole = async (req, res) => {
  try {
    const targetId = req.params.id;
    const { role } = req.body;
    if (!["user", "admin"].includes(role)) return res.status(400).json({ message: "Invalid role" });

    // Prevent admin from demoting themselves
    if (req.user.userId === targetId && role !== "admin") {
      return res.status(400).json({ message: "You cannot demote yourself" });
    }

    const updated = await User.findByIdAndUpdate(
      targetId,
      { role },
      { new: true, runValidators: true, context: "query" }
    ).select("-password");

    if (!updated) return res.status(404).json({ message: "User not found" });
    return res.json({ message: "Role updated", user: updated });
  } catch (err) {
    console.error("changeUserRole error:", err);
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};

// DELETE /api/auth/users/:id  (admin-only)
exports.deleteUser = async (req, res) => {
  try {
    const targetId = req.params.id;

    if (req.user.userId === targetId) {
      return res.status(400).json({ message: "You cannot delete your own account" });
    }

    const deleted = await User.findByIdAndDelete(targetId).select("-password");
    if (!deleted) return res.status(404).json({ message: "User not found" });

    return res.json({ message: "User deleted", user: deleted });
  } catch (err) {
    console.error("deleteUser error:", err);
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};
