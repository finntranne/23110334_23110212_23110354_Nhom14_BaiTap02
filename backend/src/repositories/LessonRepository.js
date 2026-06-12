const db = require("../models");
const Lesson = db.Lesson;

class LessonRepository {
  /**
   * Tạo bài học mới cho khóa học
   * @param {Object} lessonData - Dữ liệu của bài học mới
   * @return {Promise<string>} - ID của bài học mới được tạo (ObjectId string)
   */
  async createLesson(lessonData) {
    const { sectionId, title, lessonType, videoUrl, content, isPreview, orderIndex } = lessonData;
    const newLesson = new Lesson({
      sectionId: sectionId,
      title,
      lessonType: lessonType || "video",
      videoUrl: videoUrl || "",
      content: content || "",
      isPreview: isPreview || false,
      orderIndex: Number(orderIndex) || 0,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    const saved = await newLesson.save();
    return saved._id.toString();
  }

  /**
   * Lấy chi tiết bài học
   * @param {string} lessonId - ID của bài học
   * @return {Promise<Object|null>} - Chi tiết bài học
   */
  async getLessonById(lessonId) {
    const lesson = await Lesson.findById(lessonId).lean();
    if (!lesson) return null;
    return {
      ...lesson,
      id: lesson._id.toString()
    };
  }

  /**
   * Lấy danh sách bài học thuộc về một chương (Section)
   * @param {string} sectionId - ID của chương
   * @return {Promise<Array>} - Danh sách bài học
   */
  async getLessonsBySectionId(sectionId) {
    const lessons = await Lesson.find({ sectionId: sectionId }).sort({ orderIndex: 1 }).lean();
    return lessons.map(l => ({
      ...l,
      id: l._id.toString()
    }));
  }

  /**
   * Cập nhật thông tin bài học
   * @param {string} lessonId - ID của bài học cần cập nhật
   * @param {Object} lessonData - Dữ liệu mới của bài học
   * @return {Promise<void>}
   */
  async updateLesson(lessonId, lessonData) {
    const { title, lessonType, videoUrl, content, isPreview, orderIndex } = lessonData;
    await Lesson.updateOne(
      { _id: lessonId },
      {
        $set: {
          title,
          lessonType,
          videoUrl,
          content,
          isPreview,
          orderIndex: Number(orderIndex) || 0,
          updatedAt: new Date()
        }
      }
    );
  }

  /**
   * Xóa bài học
   * @param {string} lessonId - ID của bài học cần xóa
   * @return {Promise<void>}
   */
  async deleteLesson(lessonId) {
    await Lesson.deleteOne({ _id: lessonId });
  }
}

module.exports = new LessonRepository();
