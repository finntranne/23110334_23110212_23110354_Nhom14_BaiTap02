const db = require("../models");
const CourseOutcome = db.CourseOutcome;

class CourseOutcomeRepository {
  /**
   * Lấy danh sách kết quả đạt được của khóa học
   * @param {string} courseId - ID của khóa học
   * @return {Promise<Array>} - Danh sách kết quả của khóa học
   */
  async getOutcomesByCourseId(courseId) {
    const outcomes = await CourseOutcome.find({ courseId: courseId }).sort({ orderIndex: 1 }).lean();
    return outcomes.map(o => ({
      ...o,
      id: o._id.toString()
    }));
  }

  /**
   * Tạo kết quả mới cho khóa học
   * @param {string} courseId - ID của khóa học
   * @param {string} content - Nội dung kết quả
   * @param {number} orderIndex - Thứ tự hiển thị
   * @return {Promise<string>} - ID của kết quả mới được tạo (ObjectId string)
   */
  async createOutcome(courseId, content, orderIndex) {
    const newOutcome = new CourseOutcome({
      courseId: courseId,
      content,
      orderIndex: Number(orderIndex) || 0
    });
    const saved = await newOutcome.save();
    return saved._id.toString();
  }

  /**
   * Cập nhật kết quả của khóa học
   * @param {string} id - ID của kết quả cần cập nhật
   * @param {string} content - Nội dung mới
   * @param {number} orderIndex - Thứ tự hiển thị mới
   * @return {Promise<void>}
   */
  async updateOutcome(id, content, orderIndex) {
    await CourseOutcome.updateOne(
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
   * Xóa kết quả của khóa học
   * @param {string} id - ID của kết quả cần xóa
   * @return {Promise<void>}
   */
  async deleteOutcome(id) {
    await CourseOutcome.deleteOne({ _id: id });
  }
}

module.exports = new CourseOutcomeRepository();
