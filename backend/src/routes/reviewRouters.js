const express = require("express");

const reviewController = require("../controllers/reviewController");
const adminController = require("../controllers/adminController");

const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const validate = require("../middlewares/validationMiddleware");

const router = express.Router();

const adminGuard = [authenticate, authorize("admin")];

// Public / authenticated
router.get("/course/:courseId", reviewController.getReviewsByCourseId);
router.post("/course/:courseId", authenticate, reviewController.createReview);
router.put("/:reviewId", authenticate, reviewController.updateReview);

// ============ ADMIN REVIEW MANAGEMENT ============
// Get all reviews across all courses (pagination + search + filter)
router.get("/admin/all", ...adminGuard, adminController.getAdminReviews);
// Delete a review
router.delete("/admin/:id", ...adminGuard, adminController.deleteAdminReview);
// Warn user and delete review
router.post("/admin/:id/warn", ...adminGuard, adminController.warnReviewUser);

module.exports = router;
