const pool = require("../config/database");

class CourseTargetRepository {
  /**
   * Lấy danh sách đối tượng mục tiêu của khóa học
   * @param {number} courseId - ID của khóa học
   * @return {Promise<Array>} - Danh sách đối tượng mục tiêu của khóa học
   * */
  async getTargetsByCourseId(courseId) {
    const query = "SELECT * FROM course_targets WHERE courseId = ?";
    const [rows] = await pool.query(query, [courseId]);
    return rows;
  }
}

module.exports = new CourseTargetRepository();
