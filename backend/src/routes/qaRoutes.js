const express = require("express");
const router = express.Router();
const teacherController = require("../controllers/teacherController");
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");

const teacherGuard = [authenticate, authorize("teacher", "admin")];

// Student: Create Q&A
router.post("/", authenticate, teacherController.createQA);

// Teacher: Get all Q&A for their courses
router.get("/", ...teacherGuard, teacherController.getQA);

// Student: Get Q&A for a specific course
router.get("/course/:courseId", authenticate, teacherController.getQAByCourse);

// Teacher: Answer Q&A
router.put("/:id/answer", ...teacherGuard, teacherController.answerQA);

module.exports = router;
