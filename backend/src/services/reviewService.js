const ReviewRepository = require("../repositories/ReviewRepository");
const redisService = require("./redisService");

class ReviewService {
  async createReview(courseId, userId, rating, comment) {
    if (!courseId || !userId || !rating) {
      throw new Error("Course ID, User ID, and rating are required");
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new Error("Rating must be an integer between 1 and 5");
    }
    if (!comment || comment.trim() === "") {
      throw new Error("Comment content cannot be empty");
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
    if (!reviewId || !rating) {
      throw new Error("Review ID and rating are required");
    }
    await ReviewRepository.updateReview(reviewId, rating, comment);
    await redisService.deleteHomepageCache();
  }

  async deleteReview(reviewId) {
    if (!reviewId) {
      throw new Error("Review ID is required");
    }

    await ReviewRepository.deleteReview(reviewId);
    await redisService.deleteHomepageCache();
  }
}

module.exports = new ReviewService();
