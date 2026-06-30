const express = require("express");
const router = express.Router();
const blogController = require("../controllers/blogController");
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const { verifyToken } = require("../utils/jwtService");

// Optional authenticate middleware to retrieve user info if logged in
const optionalAuthenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.split(" ")[1];
    try {
      const decoded = verifyToken(token);
      req.user = decoded;
    } catch (e) {
      // Ignore token errors for public read views
    }
  }
  next();
};

const adminOrTeacherGuard = [authenticate, authorize("admin", "teacher")];

// Public routes
router.get("/", blogController.getBlogs);
router.get("/:slug", optionalAuthenticate, blogController.getBlogBySlug);

// Authenticated user routes
router.post("/:id/submit", authenticate, blogController.submitBlogExercises);

// Admin / Teacher routes
router.post("/", ...adminOrTeacherGuard, blogController.createBlog);
router.put("/:id", ...adminOrTeacherGuard, blogController.updateBlog);
router.delete("/:id", ...adminOrTeacherGuard, blogController.deleteBlog);

module.exports = router;
