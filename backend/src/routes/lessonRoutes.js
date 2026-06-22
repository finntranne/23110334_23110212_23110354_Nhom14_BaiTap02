const express = require("express");
const router = express.Router();
const teacherController = require("../controllers/teacherController");
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");

const teacherGuard = [authenticate, authorize("teacher", "admin")];

router.post("/", ...teacherGuard, teacherController.createLesson);
router.put("/:id", ...teacherGuard, teacherController.updateLesson);
router.delete("/:id", ...teacherGuard, teacherController.deleteLesson);

module.exports = router;
