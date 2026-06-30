const db = require("../models");
const Course = db.Course;

class CourseRepository {
  /**
   * Tạo khóa học mới
   * @param {Object} courseData - Dữ liệu của khóa học mới
   * @return {Promise<string>} - ID của khóa học mới được tạo (string ObjectId)
   */
  async createCourse(courseData) {
    const {
      title,
      description,
      overview,
      originalPrice,
      discountPercent,
      categoryId,
      tags,
      startDate,
      endDate,
      schedule,
      meetLink,
      slug,
      thumbnail,
      status,
      type,
      approvalStatus,
      teacherId
    } = courseData;
    const newCourse = new Course({
      title,
      description,
      overview,
      originalPrice: Number(originalPrice) || 0,
      discountPercent: Number(discountPercent) || 0,
      categoryId: categoryId, // Mongoose ObjectId reference
      tags,
      startDate,
      endDate,
      schedule,
      meetLink: meetLink || "",
      slug,
      thumbnail,
      status: status || "published",
      type: type || "video",
      approvalStatus: approvalStatus || "pending",
      teacherId,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    return await newCourse.save();
  }

  /**
   * Lấy chi tiết khóa học và tự động tính toán rating, reviewCount, lessonCount và price động
   * @param {string} courseId - ID của khóa học
   * @return {Promise<Object|null>} - Thông tin chi tiết của khóa học hoặc null nếu không tìm thấy
   */
  async getCourseById(courseId) {
    const mongoose = require("mongoose");
    const query = mongoose.Types.ObjectId.isValid(courseId) ? { _id: courseId } : { slug: courseId };
    const course = await Course.findOne(query).lean();
    if (!course) return null;

    // Tính toán động giá bán (price) từ originalPrice và discountPercent
    const originalPrice = course.originalPrice || 0;
    const discountPercent = course.discountPercent || 0;
    const price = Math.round(originalPrice * (1 - discountPercent / 100));

    // Tính toán động các trường thống kê từ dữ liệu gốc
    const reviews = await db.Review.find({ courseId: course._id }).lean();
    const reviewCount = reviews.length;
    const rating = reviewCount > 0 ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviewCount) : 0;

    const sections = await db.Section.find({ courseId: course._id }).lean();
    const sectionIds = sections.map((s) => s._id);
    const lessonCount = await db.Lesson.countDocuments({ sectionId: { $in: sectionIds } });

    // Lấy thông tin Tên Category để giữ tương thích ngược
    const Category = require("../models/category");
    const categoryDoc = await Category.findById(course.categoryId).lean();
    const categoryName = categoryDoc ? categoryDoc.name : null;

    return {
      ...course,
      id: course._id.toString(), // map _id to id for backwards compatibility
      price,
      category: categoryName,
      rating: Number(rating.toFixed(1)),
      reviewCount,
      lessonCount
    };
  }

  /**
   * Cập nhật thông tin khóa học
   * @param {string} courseId - ID của khóa học cần cập nhật
   * @param {Object} courseData - Dữ liệu mới của khóa học
   * @return {Promise<void>}
   */
  async updateCourse(courseId, courseData) {
    const {
      title,
      description,
      originalPrice,
      discountPercent,
      categoryId,
      tags,
      startDate,
      endDate,
      schedule,
      meetLink,
      slug,
      thumbnail,
      status
    } = courseData;
    await Course.updateOne(
      { _id: courseId },
      {
        $set: {
          title,
          description,
          originalPrice: Number(originalPrice) || 0,
          discountPercent: Number(discountPercent) || 0,
          categoryId: categoryId, // Mongoose ObjectId reference
          tags,
          startDate,
          endDate,
          schedule,
          meetLink,
          slug,
          thumbnail,
          status,
          updatedAt: new Date()
        }
      }
    );
  }
}

module.exports = new CourseRepository();
