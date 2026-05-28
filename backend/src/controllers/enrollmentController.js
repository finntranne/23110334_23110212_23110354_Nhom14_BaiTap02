const db = require('../models');
const Enrollment = db.Enrollment;
const Course = db.Course;

// Get list of courses the authenticated user has enrolled in
const getMyEnrollments = async (req, res) => {
  try {
    const userId = req.user.id;
    const enrollments = await Enrollment.findAll({
      where: { userId },
      include: [{ model: Course }],
    });
    // transform to include course details directly
    const data = enrollments.map(e => ({
      id: e.id,
      courseId: e.courseId,
      progress: e.progress,
      completedLessons: e.completedLessons,
      course: e.Course,
    }));
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error in getMyEnrollments:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = { getMyEnrollments };
