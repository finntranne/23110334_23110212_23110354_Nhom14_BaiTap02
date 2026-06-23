const db = require("../models");
const CourseReason = db.CourseReason;

class CourseReasonRepository {
  /**
   * Lấy danh sách lý do nên chọn khóa học
   * @param {string} courseId - ID của khóa học
   * @return {Promise<Array>} - Danh sách lý do của khóa học
   */
  async getReasonsByCourseId(courseId) {
    const reasons = await CourseReason.find({ courseId: courseId }).sort({ orderIndex: 1 }).lean();
    return reasons.map(r => ({
      ...r,
      id: r._id.toString()
    }));
  }

  async create(data) {
    const saved = await CourseReason.create(data);
    return saved;
  }

  /**
   * Cập nhật lý do của khóa học
   * @param {string} id - ID của lý do cần cập nhật
   * @param {string} content - Nội dung mới
   * @param {number} orderIndex - Thứ tự hiển thị mới
   * @return {Promise<void>}
   */
  async update(id, content, orderIndex) {
    await CourseReason.updateOne(
      { _id: id },
      {
        $set: {
          content,
          orderIndex: Number(orderIndex) || 0
        }
      }
    );
  }

  /**
   * Xóa lý do của khóa học
   * @param {string} id - ID của lý do cần xóa
   * @return {Promise<void>}
   */
  async delete(id) {
    await CourseReason.deleteOne({ _id: id });
  }
}

module.exports = new CourseReasonRepository();
