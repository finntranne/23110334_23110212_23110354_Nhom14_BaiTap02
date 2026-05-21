import api from "./api";

export const reviewAPI = {
  // Fetch reviews by course ID
  getReviewsByCourseId: async (courseId) => {
    const response = await api.get(`/review/course/${courseId}`);
    return response.data;
  },
};
