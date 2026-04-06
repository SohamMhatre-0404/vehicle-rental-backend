// Backend/Routes/auth.js
const express = require("express");
const { body } = require("express-validator");
const router = express.Router();
const authCtrl = require("../Controllers/authController");
const authMiddleware = require("../middleware/authMiddleware");

// Register
router.post(
  "/register",
  [
    body("name").notEmpty().withMessage("Name is required"),
    body("email").isEmail().withMessage("Valid email required"),
    body("password").isLength({ min: 6 }).withMessage("Password must be 6+ chars")
  ],
  authCtrl.register
);

// Login
router.post(
  "/login",
  [
    body("email").isEmail().withMessage("Valid email required"),
    body("password").notEmpty().withMessage("Password is required")
  ],
  authCtrl.login
);

// Protected profile: GET
router.get("/profile", authMiddleware, authCtrl.getProfile);

// Protected profile: PATCH (update)
router.patch(
  "/profile",
  authMiddleware,
  [
    body("name").notEmpty().withMessage("Name is required"),
    body("email").isEmail().withMessage("Valid email required")
  ],
  authCtrl.updateProfile
);

// -------------------- Setup / Admin endpoints --------------------

// Create the first admin (call once from Postman while no admin exists)
// POST /api/auth/create-first-admin
// POST /api/auth/create-admin  (admin-only)
router.post(
  "/create-admin",
  authMiddleware,
  authMiddleware.requireAdmin,
  authCtrl.createAdmin
);


// Admin-only endpoints (require auth token + admin role)
// GET /api/auth/users
router.get("/users", authMiddleware, authMiddleware.requireAdmin, authCtrl.listUsers);

// PATCH /api/auth/users/:id/role  { role: "admin" | "user" }
router.patch("/users/:id/role", authMiddleware, authMiddleware.requireAdmin, authCtrl.changeUserRole);

// DELETE /api/auth/users/:id
router.delete("/users/:id", authMiddleware, authMiddleware.requireAdmin, authCtrl.deleteUser);

module.exports = router;
