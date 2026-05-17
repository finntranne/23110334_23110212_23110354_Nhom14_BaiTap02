const pool = require("../config/database");

class CourseRepository {
  /**
   * Lấy chi tiết khóa học
   * @param {number} courseId - ID của khóa học
   * @return {Promise<Object|null>} - Thông tin chi tiết của khóa học hoặc null nếu không tìm thấy
   */
  async getCourseById(courseId) {
    const query = "SELECT * FROM courses WHERE id = ?";
    const [rows] = await pool.query(query, [courseId]);
    return rows[0] || null;
  }
}

module.exports = new CourseRepository();
