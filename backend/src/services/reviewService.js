const ReviewRepository = require("../repositories/ReviewRepository");
const redisService = require("./redisService");

class ReviewService {
  async createReview(courseId, userId, rating, comment) {
    if (!courseId || !userId || rating === undefined) {
      const error = new Error("Course ID, User ID, and rating are required");
      error.status = 400;
      throw error;
    }
    
    // Kiểm tra xem học viên đã sở hữu khóa học này chưa
    const db = require("../models");
    const isEnrolled = await db.Enrollment.exists({ userId, courseId });
    if (!isEnrolled) {
      const error = new Error("Bạn phải đăng ký khóa học này mới được quyền đánh giá");
      error.status = 400;
      throw error;
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      const error = new Error("Rating must be an integer between 1 and 5");
      error.status = 400;
      throw error;
    }
    if (comment === undefined || comment.trim() === "") {
      const error = new Error("Comment content cannot be empty");
      error.status = 400;
      throw error;
    }
    const review = await ReviewRepository.createReview(
      courseId,
      userId,
      rating,
      comment.trim(),
    );
    if (global.io) {
      global.io.to("admin_room").emit("admin_notification_update");
    }
    await redisService.deleteHomepageCache();
    return review;
  }

  async getReviewsByCourseId(courseId) {
    if (!courseId) {
      throw new Error("Course ID is required");
    }
    return await ReviewRepository.getReviewsByCourseId(courseId);
  }

  async updateReview(reviewId, rating, comment) {
    if (!reviewId || rating === undefined) {
      const error = new Error("Review ID and rating are required");
      error.status = 400;
      throw error;
    }
    await ReviewRepository.updateReview(reviewId, rating, comment);
    await redisService.deleteHomepageCache();
  }

  async deleteReview(reviewId) {
    if (!reviewId) {
      const error = new Error("Review ID is required");
      error.status = 400;
      throw error;
    }

    await ReviewRepository.deleteReview(reviewId);
    await redisService.deleteHomepageCache();
  }
}

module.exports = new ReviewService();
