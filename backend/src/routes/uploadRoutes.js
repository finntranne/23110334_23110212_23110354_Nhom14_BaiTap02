const express = require("express");
const router = express.Router();
const teacherController = require("../controllers/teacherController");
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const upload = require("../middlewares/uploadMiddleware");

const teacherGuard = [authenticate, authorize("teacher", "admin")];

// File Upload - with error handling for multer
router.post("/", ...teacherGuard, (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
}, teacherController.uploadFile);

module.exports = router;
