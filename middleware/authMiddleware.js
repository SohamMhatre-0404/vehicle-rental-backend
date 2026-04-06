// Backend/middleware/authMiddleware.js
const jwt = require("jsonwebtoken");
const User = require("../Models/User");

// Main auth middleware: verifies JWT and attaches req.user = { userId, role }
module.exports = async function (req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;

  if (!token) return res.status(401).json({ message: "No token, authorization denied" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // normalize shape expected by controllers
    req.user = { userId: decoded.userId, role: decoded.role };

    // Optional: refresh role from DB to reflect recent changes
    // Uncomment if you want to trust DB as source of truth for role on each request:
    // try {
    //   const dbUser = await User.findById(decoded.userId).select("role");
    //   if (dbUser) req.user.role = dbUser.role;
    // } catch (e) { /* ignore DB role refresh errors */ }

    next();
  } catch (err) {
    console.error("auth middleware verify error:", err);
    return res.status(401).json({ message: "Token is not valid" });
  }
};

// Dev/test helper (keeps same shape)
// Use for development/testing only: set header "x-user-id" to bypass real auth
module.exports.requireAuth = (req, res, next) => {
  if (req.headers["x-user-id"]) {
    req.user = { userId: req.headers["x-user-id"], role: "dev" };
    return next();
  }
  return res.status(401).json({ success: false, message: "Unauthorized" });
};

// Real admin guard (use after the main middleware or requireAuth)
module.exports.requireAdmin = (req, res, next) => {
  // this expects req.user to already be set by the main middleware
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Not authenticated" });
  }
  if (req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "Forbidden — admin only" });
  }
  return next();
};
