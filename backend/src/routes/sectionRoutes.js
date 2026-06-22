const express = require("express");
const sectionController = require("../controllers/sectionController");
const lessonController = require("../controllers/lessonController");
const teacherController = require("../controllers/teacherController");
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");

const router = express.Router();
const teacherGuard = [authenticate, authorize("teacher", "admin")];

// Public endpoints
router.get("/:id/lessons", lessonController.getLessonsBySectionId);

// Teacher/Admin endpoints
router.post("/", ...teacherGuard, teacherController.createSection);
router.delete("/:id", ...teacherGuard, teacherController.deleteSection);

module.exports = router;
