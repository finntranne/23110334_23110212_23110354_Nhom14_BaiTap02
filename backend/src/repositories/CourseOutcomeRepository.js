const pool = require("../config/database");

class CourseOutcomeRepository {
  /**
   * Lấy danh sách kết quả học tập của khóa học
   * @param {number} courseId - ID của khóa học
   * @return {Promise<Array>} - Danh sách kết quả học tập của khóa học
   * */
  async getOutcomesByCourseId(courseId) {
    const query = "SELECT * FROM course_outcomes WHERE courseId = ?";
    const [rows] = await pool.query(query, [courseId]);
    return rows;
  }
}

module.exports = new CourseOutcomeRepository();
