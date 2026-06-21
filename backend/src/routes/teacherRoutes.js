const express = require("express");
const router = express.Router();
const teacherController = require("../controllers/teacherController");
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");

// All teacher routes require authentication and teacher or admin role
router.use(authenticate);
router.use(authorize("teacher", "admin"));

// Stats
router.get("/stats", teacherController.getStats);

// Courses
router.get("/courses", teacherController.getCourses);
router.post("/courses", teacherController.createCourse);
router.put("/courses/:id", teacherController.updateCourse);
router.delete("/courses/:id", teacherController.deleteCourse);

// Course sections & lessons
router.get("/courses/:courseId/sections", teacherController.getCourseSections);
router.post("/sections", teacherController.createSection);
router.delete("/sections/:id", teacherController.deleteSection);
router.post("/lessons", teacherController.createLesson);
router.delete("/lessons/:id", teacherController.deleteLesson);

// Students
router.get("/students", teacherController.getStudents);
router.post("/students/notify", teacherController.notifyStudent);

// Q&A / Interaction
router.get("/qa", teacherController.getQA);
router.put("/qa/:id/answer", teacherController.answerQA);

// Submissions / Grading
router.get("/submissions", teacherController.getSubmissions);
router.put("/submissions/:id/grade", teacherController.gradeSubmission);

// Announcements
router.get("/announcements", teacherController.getAnnouncements);
router.post("/announcements", teacherController.createAnnouncement);
router.delete("/announcements/:id", teacherController.deleteAnnouncement);

// Coupons
router.get("/coupons", teacherController.getTeacherCoupons);
router.post("/coupons", teacherController.createTeacherCoupon);
router.put("/coupons/:id", teacherController.updateTeacherCoupon);
router.delete("/coupons/:id", teacherController.deleteTeacherCoupon);

// Categories
router.get("/categories", teacherController.getCategories);

module.exports = router;
