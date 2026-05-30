const db = require("../models");
const Section = db.Section;

class SectionRepository {
  /**
   * Tạo phần mới cho khóa học
   * @param {string} courseId - ID của khóa học (ObjectId string)
   * @param {string} title - Tiêu đề của phần
   * @param {number} orderIndex - Thứ tự hiển thị của phần
   * @return {Promise<string>} - ID của phần mới được tạo (ObjectId string)
   */
  async createSection(courseId, title, orderIndex) {
    const newSection = new Section({
      courseId: courseId,
      title,
      orderIndex: Number(orderIndex)
    });
    const saved = await newSection.save();
    return saved._id.toString();
  }

  /**
   * Lấy danh sách phần của khóa học
   * @param {string} courseId - ID của khóa học (ObjectId string)
   * @return {Promise<Array>} - Danh sách phần của khóa học
   */
  async getSectionsByCourseId(courseId) {
    const mongoose = require("mongoose");
    let resolvedId = courseId;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      const course = await db.Course.findOne({ slug: courseId }, "_id").lean();
      resolvedId = course ? course._id : null;
    }
    if (!resolvedId) return [];

    const sections = await Section.find({ courseId: resolvedId }).sort({ orderIndex: 1 });

    const sectionIds = sections.map(s => s._id);
    const Lesson = require("../models/lesson");
    const lessons = await Lesson.find({ sectionId: { $in: sectionIds } }).sort({ orderIndex: 1 }).lean();

    const lessonMap = new Map();
    lessons.forEach(l => {
      const sId = l.sectionId.toString();
      if (!lessonMap.has(sId)) {
        lessonMap.set(sId, []);
      }
      lessonMap.get(sId).push({
        ...l,
        id: l._id.toString()
      });
    });

    return sections.map(s => {
      const obj = s.toObject();
      const sId = obj._id.toString();
      const sectLessons = lessonMap.get(sId) || [];
      return {
        ...obj,
        id: sId,
        lessons: sectLessons,
        lessonCount: sectLessons.length
      };
    });
  }

  /**
   * Cập nhật phần của khóa học
   * @param {string} sectionId - ID của phần cần cập nhật (ObjectId string)
   * @param {string} title - Tiêu đề mới của phần
   * @param {number} orderIndex - Thứ tự hiển thị mới của phần
   * @return {Promise<void>}
   */
  async updateSection(sectionId, title, orderIndex) {
    await Section.updateOne(
      { _id: sectionId },
      {
        $set: {
          title,
          orderIndex: Number(orderIndex)
        }
      }
    );
  }

  /**
   * Xóa phần của khóa học
   * @param {string} sectionId - ID của phần cần xóa (ObjectId string)
   * @return {Promise<void>}
   */
  async deleteSection(sectionId) {
    await Section.deleteOne({ _id: sectionId });
  }
}

module.exports = new SectionRepository();
