import api from './api';

const qaAPI = {
  // Student: Create a Q&A question
  createQA: async (courseId, lessonId, question) => {
    const response = await api.post('/qa', {
      courseId,
      lessonId,
      question
    });
    return response.data;
  },

  // Student: Get Q&A for a specific course (optionally filtered by lesson)
  getQAByCourse: async (courseId, lessonId = null) => {
    let url = `/qa/course/${courseId}`;
    if (lessonId) {
      url += `?lessonId=${lessonId}`;
    }
    const response = await api.get(url);
    return response.data;
  },

  // Teacher: Get all Q&A (in their courses)
  getAllQA: async () => {
    const response = await api.get('/qa');
    return response.data;
  },

  // Teacher: Answer a Q&A question
  answerQA: async (qaId, answer) => {
    const response = await api.put(`/qa/${qaId}/answer`, { answer });
    return response.data;
  }
};

export default qaAPI;
