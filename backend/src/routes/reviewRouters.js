const express = require("express");

const reviewController = require("../controllers/reviewController");

const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const validate = require("../middlewares/validationMiddleware");

const router = express.Router();

router.get("/course/:courseId", reviewController.getReviewsByCourseId);
router.post("/course/:courseId", authenticate, reviewController.createReview);
router.put("/:reviewId", authenticate, reviewController.updateReview);

module.exports = router;
