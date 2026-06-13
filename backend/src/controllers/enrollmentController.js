const db = require('../models');
const Enrollment = db.Enrollment;
const Course = db.Course;

// Get list of courses the authenticated user has enrolled in
const getMyEnrollments = async (req, res) => {
  try {
    const userId = req.user.id;
    const enrollments = await Enrollment.find({ userId }).populate('courseId').lean();
    // transform to include course details directly
    const data = enrollments.map(e => {
      const courseData = e.courseId ? { ...e.courseId, id: e.courseId._id.toString() } : null;
      return {
        id: e._id.toString(),
        courseId: e.courseId ? (e.courseId._id ? e.courseId._id.toString() : e.courseId.toString()) : null,
        progress: e.progress,
        completedLessons: e.completedLessons,
        course: courseData,
      };
    });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error in getMyEnrollments:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = { getMyEnrollments };
