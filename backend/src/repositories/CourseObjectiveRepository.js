const db = require("../models");
const CourseObjective = db.CourseObjective;

class CourseObjectiveRepository {
  /**
   * Lấy danh sách mục tiêu của khóa học
   * @param {string} courseId - ID của khóa học
   * @return {Promise<Array>} - Danh sách mục tiêu của khóa học
   */
  async getObjectivesByCourseId(courseId) {
    const objectives = await CourseObjective.find({ courseId: courseId }).sort({ orderIndex: 1 }).lean();
    return objectives.map(o => ({
      ...o,
      id: o._id.toString()
    }));
  }

  /**
   * Tạo mục tiêu mới cho khóa học
   * @param {string} courseId - ID của khóa học
   * @param {string} content - Nội dung mục tiêu
   * @param {number} orderIndex - Thứ tự hiển thị
   * @return {Promise<string>} - ID của mục tiêu mới được tạo (ObjectId string)
   */
  async createObjective(courseId, content, orderIndex) {
    const newObj = new CourseObjective({
      courseId: courseId,
      content,
      orderIndex: Number(orderIndex) || 0
    });
    const saved = await newObj.save();
    return saved._id.toString();
  }

  /**
   * Cập nhật mục tiêu của khóa học
   * @param {string} id - ID của mục tiêu cần cập nhật
   * @param {string} content - Nội dung mới
   * @param {number} orderIndex - Thứ tự hiển thị mới
   * @return {Promise<void>}
   */
  async updateObjective(id, content, orderIndex) {
    await CourseObjective.updateOne(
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
   * Xóa mục tiêu của khóa học
   * @param {string} id - ID của mục tiêu cần xóa
   * @return {Promise<void>}
   */
  async deleteObjective(id) {
    await CourseObjective.deleteOne({ _id: id });
  }
}

module.exports = new CourseObjectiveRepository();
