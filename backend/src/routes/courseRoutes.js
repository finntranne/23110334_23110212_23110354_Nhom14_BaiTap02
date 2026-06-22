const express = require("express");
const courseController = require("../controllers/courseController");
const sectionController = require("../controllers/sectionController");
const teacherController = require("../controllers/teacherController");
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");

const router = express.Router();
const teacherGuard = [authenticate, authorize("teacher", "admin")];
const adminGuard = [authenticate, authorize("admin")];

// Admin - get all courses for management
router.get("/admin/all", ...adminGuard, courseController.getCourses);

// Admin - update course (approval, status)
router.put("/admin/:id", ...adminGuard, courseController.updateCourse);

// Teacher/Admin - get only their own courses (specific route first)
router.get("/teacher/my-courses", ...teacherGuard, teacherController.getCourses);

// Public endpoints - get all courses and course detail
router.get("/", courseController.getCourses);
router.get("/:id", courseController.getCourseDetail);
router.get("/:id/sections", sectionController.getSectionsByCourseId);

// Teacher/Admin endpoints - manage courses
router.post("/", ...teacherGuard, teacherController.createCourse);
router.put("/:id", ...teacherGuard, teacherController.updateCourse);
router.delete("/:id", ...teacherGuard, teacherController.deleteCourse);

// Teacher/Admin - get course sections for management
router.get("/:courseId/sections/manage", ...teacherGuard, teacherController.getCourseSections);

module.exports = router;
