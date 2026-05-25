const ReviewService = require("../services/reviewService");

class ReviewController {
  async createReview(req, res, next) {
    try {
      const { courseId } = req.params;
      const userId = req.user.id;
      const { rating, comment } = req.body;

      const review = await ReviewService.createReview(
        courseId,
        userId,
        rating,
        comment,
      );
      res.status(201).json({
        success: true,
        message: "Đánh giá đã được tạo thành công",
        data: review,
      });
    } catch (error) {
      next(error);
    }
  }

  async getReviewsByCourseId(req, res, next) {
    try {
      const { courseId } = req.params;
      const reviews = await ReviewService.getReviewsByCourseId(courseId);
      res.status(200).json({
        success: true,
        message: "Lấy đánh giá thành công",
        data: reviews,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateReview(req, res, next) {
    try {
      const { reviewId } = req.params;
      const { rating, comment } = req.body;

      await ReviewService.updateReview(reviewId, rating, comment);
      res.status(200).json({
        success: true,
        message: "Đánh giá đã được cập nhật thành công",
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteReview(req, res, next) {
    try {
      const { reviewId } = req.params;
      await ReviewService.deleteReview(reviewId);
      res.status(200).json({
        success: true,
        message: "Đánh giá đã được xóa thành công",
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ReviewController();
