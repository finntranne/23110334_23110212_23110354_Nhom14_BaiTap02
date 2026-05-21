const pool = require("../config/database");

class ReviewRepository {
  /**
   * Tạo đánh giá mới cho khóa học
   * @param {number} courseId - ID của khóa học
   * @param {number} userId - ID của người dùng đánh giá
   *
   * @param {number} rating - Điểm đánh giá (1-5)
   * @param {string} comment - Bình luận đánh giá
   * @return {Promise<number>} - ID của đánh giá mới được tạo
   * */
  async createReview(courseId, userId, rating, comment) {
    const query =
      "INSERT INTO reviews (courseId, userId, rating, comment) VALUES (?, ?, ?, ?)";
    const [result] = await pool.query(query, [
      courseId,
      userId,
      rating,
      comment,
    ]);
    return result.insertId;
  }

  /**
   * Lấy danh sách đánh giá của khóa học
   * @param {number} courseId - ID của khóa học
   * @return {Promise<Array>} - Danh sách đánh giá của khóa học
   * */
  async getReviewsByCourseId(courseId) {
    const query = `
    SELECT 
      reviews.id,
      reviews.courseId,
      reviews.userId,
      reviews.rating,
      reviews.comment,
      reviews.createdAt,
      reviews.updatedAt,

      users.fullName,
      users.email,
      users.image

    FROM reviews

    JOIN users
      ON reviews.userId = users.id

    WHERE reviews.courseId = ?

    ORDER BY reviews.createdAt DESC
  `;

    const [reviews] = await pool.query(query, [courseId]);

    return reviews;
  }

  /**
   * Cập nhật đánh giá của người dùng cho khóa học
   * @param {number} reviewId - ID của đánh giá cần cập nhật
   * @param {number} rating - Điểm đánh giá mới (1-5)
   * @param {string} comment - Bình luận đánh giá mới
   * @return {Promise<void>}
   * */
  async updateReview(reviewId, rating, comment) {
    const query = "UPDATE reviews SET rating = ?, comment = ? WHERE id = ?";
    await pool.query(query, [rating, comment, reviewId]);
  }

  /**
   * Xóa đánh giá của người dùng cho khóa học
   * @param {number} reviewId - ID của đánh giá cần xóa
   * @return {Promise<void>}
   * */
  async deleteReview(reviewId) {
    const query = "DELETE FROM reviews WHERE id = ?";
    await pool.query(query, [reviewId]);
  }
}

module.exports = new ReviewRepository();
