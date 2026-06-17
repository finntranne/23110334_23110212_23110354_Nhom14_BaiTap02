import api from "./api";

export const reviewAPI = {
  // Fetch reviews by course ID
  getReviewsByCourseId: async (courseId) => {
    const response = await api.get(`/review/course/${courseId}`);
    return response.data;
  },

  // Create review for course
  createReview: async (courseId, reviewData) => {
    const response = await api.post(`/review/course/${courseId}`, reviewData);
    return response.data;
  },

  // Update review
  updateReview: async (reviewId, reviewData) => {
    const response = await api.put(`/review/${reviewId}`, reviewData);
    return response.data;
  },
};
