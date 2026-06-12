const ReviewRepository = require("../repositories/ReviewRepository");

class ReviewService {
  async createReview(courseId, userId, rating, comment) {
    if (!courseId || !userId || !rating) {
      throw new Error("Course ID, User ID, and rating are required");
    }

    if (rating < 1 || rating > 5) {
      throw new Error("Rating must be between 1 and 5");
    }

    return await ReviewRepository.createReview(
      courseId,
      userId,
      rating,
      comment,
    );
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
  }

  async deleteReview(reviewId) {
    if (!reviewId) {
      throw new Error("Review ID is required");
    }

    await ReviewRepository.deleteReview(reviewId);
  }
}

module.exports = new ReviewService();
