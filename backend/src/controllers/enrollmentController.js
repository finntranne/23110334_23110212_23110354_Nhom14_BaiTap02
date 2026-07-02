const db = require('../models');
const Enrollment = db.Enrollment;
const Course = db.Course;

// Get list of courses the authenticated user has enrolled in
const getMyEnrollments = async (req, res) => {
  try {
    const userId = req.user.id;
    const enrollments = await Enrollment.find({ userId }).populate('courseId').lean();
    
    // Filter out enrollments with deleted or missing courses
    const validEnrollments = enrollments.filter(e => e.courseId);

    // transform to include course details directly
    const data = await Promise.all(validEnrollments.map(async (e) => {
      const courseData = e.courseId ? { ...e.courseId, id: e.courseId._id.toString() } : null;
      
      // Count total lessons for this course
      let totalLessons = 0;
      if (e.courseId) {
        const Section = db.Section;
        const Lesson = db.Lesson;
        const sections = await Section.find({ courseId: e.courseId._id }).lean();
        const sectionIds = sections.map(s => s._id);
        totalLessons = await Lesson.countDocuments({ sectionId: { $in: sectionIds } });
      }
      
      return {
        id: e._id.toString(),
        courseId: e.courseId ? (e.courseId._id ? e.courseId._id.toString() : e.courseId.toString()) : null,
        progress: e.progress,
        completedLessons: e.completedLessons,
        totalLessons: totalLessons,
        completedLessonDetails: e.completedLessonDetails || [],
        course: courseData,
      };
    }));
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error in getMyEnrollments:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
const updateProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const { courseId } = req.params;
    const { progress, completedLessons, completedLessonDetails } = req.body || {};

    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ success: false, message: "Thiếu dữ liệu tiến độ" });
    }

    const normalizedProgress = progress ?? 0;
    const normalizedCompletedLessons = completedLessons ?? 0;
    const normalizedCompletedLessonDetails = completedLessonDetails || [];

    const enrollment = await Enrollment.findOneAndUpdate(
      { userId, courseId },
      { $set: { progress: normalizedProgress, completedLessons: normalizedCompletedLessons, completedLessonDetails: normalizedCompletedLessonDetails, updatedAt: Date.now() } },
      { new: true }
    );

    if (!enrollment) {
      return res.status(404).json({ success: false, message: "Đăng ký không tồn tại" });
    }

    return res.status(200).json({ success: true, data: enrollment });
  } catch (error) {
    console.error("Error in updateProgress:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const submitQuiz = async (req, res) => {
  try {
    const userId = req.user.id;
    const { courseId, lessonId } = req.params;
    const { quizTitle, score, answers } = req.body;

    if (!quizTitle) {
      return res.status(400).json({ success: false, message: "Thiếu tiêu đề Quiz" });
    }

    // Verify student is actually enrolled in this course
    const isEnrolled = await Enrollment.exists({ userId, courseId });
    if (!isEnrolled) {
      return res.status(403).json({ success: false, message: "Bạn chưa đăng ký học khóa này" });
    }

    const submission = await db.Submission.create({
      userId,
      courseId,
      lessonId,
      quizTitle,
      score: score !== undefined ? Number(score) : null,
      answers: answers || [],
    });

    return res.status(201).json({ success: true, data: submission });
  } catch (error) {
    console.error("Error in submitQuiz:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = { getMyEnrollments, updateProgress, submitQuiz };

