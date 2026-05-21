const express = require("express");
const courseController = require("../controllers/courseController");
const sectionController = require("../controllers/sectionController");
const reviewController = require("../controllers/reviewController");

const router = express.Router();

router.get("/:id", courseController.getCourseDetail);

router.get("/:id/sections", sectionController.getSectionsByCourseId);

//router.get("/:courseId/reviews", reviewController.getReviewsByCourseId);

module.exports = router;
