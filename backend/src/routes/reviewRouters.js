const express = require("express");

const reviewController = require("../controllers/reviewController");

const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const validate = require("../middlewares/validationMiddleware");

const router = express.Router();

router.get("/course/:courseId", reviewController.getReviewsByCourseId);

module.exports = router;
