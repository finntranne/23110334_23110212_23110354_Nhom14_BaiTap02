const db = require("../models");
const CourseTarget = db.CourseTarget;

class CourseTargetRepository {
  /**
   * Lấy danh sách đối tượng học viên của khóa học
   * @param {string} courseId - ID của khóa học
   * @return {Promise<Array>} - Danh sách đối tượng của khóa học
   */
  async getTargetsByCourseId(courseId) {
    const targets = await CourseTarget.find({ courseId: courseId }).sort({ orderIndex: 1 }).lean();
    return targets.map(t => ({
      ...t,
      id: t._id.toString()
    }));
  }

  /**
   * Tạo đối tượng học viên mới cho khóa học
   * @param {string} courseId - ID của khóa học
   * @param {string} content - Nội dung đối tượng
   * @param {number} orderIndex - Thứ tự hiển thị
   * @return {Promise<string>} - ID của đối tượng mới được tạo (ObjectId string)
   */
  async createTarget(courseId, content, orderIndex) {
    const newTarget = new CourseTarget({
      courseId: courseId,
      content,
      orderIndex: Number(orderIndex) || 0
    });
    const saved = await newTarget.save();
    return saved._id.toString();
  }

  /**
   * Cập nhật đối tượng học viên của khóa học
   * @param {string} id - ID của đối tượng cần cập nhật
   * @param {string} content - Nội dung mới
   * @param {number} orderIndex - Thứ tự hiển thị mới
   * @return {Promise<void>}
   */
  async updateTarget(id, content, orderIndex) {
    await CourseTarget.updateOne(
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
   * Xóa đối tượng học viên của khóa học
   * @param {string} id - ID của đối tượng cần xóa
   * @return {Promise<void>}
   */
  async deleteTarget(id) {
    await CourseTarget.deleteOne({ _id: id });
  }
}

module.exports = new CourseTargetRepository();
