const SectionService = require("../services/sectionService");
const db = require("../models");
const mongoose = require("mongoose");
const { verifyToken } = require("../utils/jwtService");

class SectionController {
  async getSectionsByCourseId(req, res, next) {
    try {
      const { id } = req.params;
      const sections = await SectionService.getSectionsByCourseId(id);
      
      // Determine if user is enrolled
      let isEnrolled = false;
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith("Bearer ")) {
        try {
          const token = authHeader.split(" ")[1];
          const decoded = verifyToken(token);
          const userId = decoded.id;
          const userRole = decoded.role ? decoded.role.toLowerCase() : "user";

          if (userRole === "admin" || userRole === "teacher") {
            isEnrolled = true;
          } else {
            // Find resolved course ID
            let resolvedId = id;
            if (!mongoose.Types.ObjectId.isValid(id)) {
              const courseDoc = await db.Course.findOne({ slug: id }, "_id").lean();
              resolvedId = courseDoc ? courseDoc._id : null;
            }

            if (resolvedId) {
              const uId = new mongoose.Types.ObjectId(userId);
              const cId = new mongoose.Types.ObjectId(resolvedId);
              isEnrolled = !!(await db.Enrollment.exists({ userId: uId, courseId: cId }));
            }
          }
        } catch (err) {
          // Token invalid, treated as not enrolled
        }
      }

      // If not enrolled, mask the video URLs of lessons that are NOT previews
      const securedSections = sections.map(section => {
        const lessons = (section.lessons || []).map(lesson => {
          if (!isEnrolled && !lesson.isPreview) {
            return {
              ...lesson,
              videoUrl: "", // Mask video URL
              content: "",   // Mask document/quiz content
              videoQuestions: [] // Mask video questions
            };
          }
          return lesson;
        });

        return {
          ...section,
          lessons
        };
      });

      return res.status(200).json({
        success: true,
        message: "Lấy chương theo khóa học thành công",
        data: securedSections,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new SectionController();
