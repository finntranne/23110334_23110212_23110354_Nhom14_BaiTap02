const express = require("express");
const router = express.Router();
const teacherController = require("../controllers/teacherController");
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");

const teacherGuard = [authenticate, authorize("teacher", "admin")];

router.get("/", ...teacherGuard, teacherController.getSubmissions);
router.put("/:id/grade", ...teacherGuard, teacherController.gradeSubmission);

module.exports = router;
