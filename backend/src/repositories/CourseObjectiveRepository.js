const pool = require("../config/database");

class CourseObjectiveRepository {
  /**
   * Lấy danh sách mục tiêu của khóa học
   * @param {number} courseId - ID của khóa học
   * @return {Promise<Array>} - Danh sách mục tiêu của khóa học
   * */
  async getObjectivesByCourseId(courseId) {
    const query = "SELECT * FROM course_objectives WHERE courseId = ?";
    const [rows] = await pool.query(query, [courseId]);
    return rows;
  }
}

module.exports = new CourseObjectiveRepository();
