const CourseTargetRepository = require("../repositories/CourseTargetRepository");

class CourseTargetService {
  async createCourseTarget(courseId, content, orderIndex) {
    if (!courseId || !content) {
      throw new Error("Course ID and content are required");
    }
    return await CourseTargetRepository.createTarget(courseId, content, orderIndex);
  }

  async getCourseTargets(courseId) {
    if (!courseId) {
      throw new Error("Course ID is required");
    }
    return await CourseTargetRepository.getTargetsByCourseId(courseId);
  }

  async updateCourseTarget(targetId, content, orderIndex) {
    if (!targetId || !content) {
      throw new Error("Target ID and content are required");
    }
    await CourseTargetRepository.updateTarget(targetId, content, orderIndex);
  }

  async deleteCourseTarget(targetId) {
    if (!targetId) {
      throw new Error("Target ID is required");
    }
    await CourseTargetRepository.deleteTarget(targetId);
  }
}

module.exports = new CourseTargetService();
