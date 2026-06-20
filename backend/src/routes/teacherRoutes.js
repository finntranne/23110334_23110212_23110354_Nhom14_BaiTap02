const express = require("express");
const router = express.Router();
const teacherController = require("../controllers/teacherController");
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const upload = require("../middlewares/uploadMiddleware");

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
router.put("/lessons/:id", teacherController.updateLesson);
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

// Categories
router.get("/categories", teacherController.getCategories);

// File Upload - with error handling for multer
router.post("/upload", (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
}, teacherController.uploadFile);

module.exports = router;
