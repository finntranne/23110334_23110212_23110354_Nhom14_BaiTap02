const pool = require("../config/database");

class CourseReasonRepository {
  /**
   * Lấy danh sách lý do học khóa học
   * @param {number} courseId - ID của khóa học
   * @return {Promise<Array>} - Danh sách lý do học khóa học
   * */
  async getReasonsByCourseId(courseId) {
    const query = "SELECT * FROM course_reasons WHERE courseId = ?";
    const [rows] = await pool.query(query, [courseId]);
    return rows;
  }
}

module.exports = new CourseReasonRepository();
