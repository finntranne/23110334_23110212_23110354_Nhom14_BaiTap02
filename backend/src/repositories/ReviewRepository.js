const db = require("../models");
const Review = db.Review;
const User = db.User;

class ReviewRepository {
  /**
   * Tạo đánh giá mới cho khóa học
   * @param {string} courseId - ID của khóa học
   * @param {string} userId - ID của người dùng đánh giá
   * @param {number} rating - Điểm đánh giá (1-5)
   * @param {string} comment - Nhận xét của học viên
   * @return {Promise<string>} - ID của đánh giá mới (ObjectId string)
   */
  async createReview(courseId, userId, rating, comment) {
    const mongoose = require("mongoose");
    let resolvedCourseId = courseId;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      const course = await db.Course.findOne({ slug: courseId }, "_id").lean();
      resolvedCourseId = course ? course._id : null;
    }
    
    if (!resolvedCourseId) {
      throw new Error("Khóa học không tồn tại");
    }

    const uId = new mongoose.Types.ObjectId(userId);
    const cId = new mongoose.Types.ObjectId(resolvedCourseId);
    
    // 1. Kiểm tra enrollment
    const isEnrolled = await db.Enrollment.exists({ userId: uId, courseId: cId });
    if (!isEnrolled) {
      const error = new Error("Bạn phải đăng ký khóa học này mới có thể đánh giá");
      error.status = 400;
      throw error;
    }

    // 2. Kiểm tra trùng đánh giá
    const alreadyReviewed = await Review.exists({ userId: uId, courseId: cId });
    if (alreadyReviewed) {
      const error = new Error("Bạn đã đánh giá khóa học này rồi");
      error.status = 400;
      throw error;
    }

    const newReview = new Review({
      courseId: cId,
      userId: uId,
      rating: Number(rating),
      comment: comment || "",
      createdAt: new Date(),
      updatedAt: new Date()
    });
    const saved = await newReview.save();
    return saved._id.toString();
  }

  /**
   * Lấy danh sách đánh giá của khóa học kèm theo thông tin người dùng
   * @param {string} courseId - ID của khóa học
   * @return {Promise<Array>} - Danh sách đánh giá
   */
  async getReviewsByCourseId(courseId) {
    const mongoose = require("mongoose");
    let resolvedId = courseId;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      const course = await db.Course.findOne({ slug: courseId }, "_id").lean();
      resolvedId = course ? course._id : null;
    }
    if (!resolvedId) return [];

    const reviews = await Review.find({ courseId: resolvedId }).sort({ createdAt: -1 }).lean();
    
    // Nạp thông tin User tương ứng
    const userIds = [...new Set(reviews.map(r => r.userId).filter(Boolean))];
    const users = await User.find({ _id: { $in: userIds } }, "fullName image").lean();
    const userMap = new Map(users.map(u => [u._id.toString(), u]));

    return reviews.map(r => {
      const u = userMap.get(r.userId ? r.userId.toString() : "");
      return {
        ...r,
        id: r._id.toString(),
        User: u ? {
          id: u._id.toString(),
          full_name: u.fullName,
          profile_image: u.image
        } : null
      };
    });
  }

  /**
   * Cập nhật đánh giá của khóa học
   * @param {string} reviewId - ID của đánh giá
   * @param {number} rating - Điểm đánh giá mới (1-5)
   * @param {string} comment - Nhận xét mới
   * @return {Promise<boolean>} - Trạng thái cập nhật thành công hay không
   */
  async updateReview(reviewId, rating, comment) {
    const res = await Review.updateOne(
      { _id: reviewId },
      { 
        $set: { 
          rating: Number(rating), 
          comment: comment || "",
          updatedAt: new Date()
        } 
      }
    );
    return res.modifiedCount > 0;
  }

  /**
   * Xóa đánh giá của người dùng
   * @param {string} id - ID của đánh giá
   * @param {string} userId - ID của học viên thực hiện đánh giá
   * @return {Promise<boolean>} - Trạng thái xóa thành công hay không
   */
  async deleteReview(id, userId) {
    const res = await Review.deleteOne({ _id: id, userId: userId });
    return res.deletedCount > 0;
  }
}

module.exports = new ReviewRepository();
