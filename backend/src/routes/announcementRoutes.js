const express = require("express");
const router = express.Router();
const teacherController = require("../controllers/teacherController");
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");

const teacherGuard = [authenticate, authorize("teacher", "admin")];

router.get("/", ...teacherGuard, teacherController.getAnnouncements);
router.post("/", ...teacherGuard, teacherController.createAnnouncement);
router.delete("/:id", ...teacherGuard, teacherController.deleteAnnouncement);

module.exports = router;
