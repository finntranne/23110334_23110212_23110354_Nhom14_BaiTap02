import api from "./api";

const teacherAPI = {
  // Stats
  getStats: async (range) => {
    const res = await api.get("/teacher/stats", { params: { range } });
    return res.data;
  },

  // Courses
  getCourses: async () => {
    const res = await api.get("/teacher/courses");
    return res.data;
  },
  createCourse: async (courseData) => {
    const res = await api.post("/teacher/courses", courseData);
    return res.data;
  },
  updateCourse: async (id, courseData) => {
    const res = await api.put(`/teacher/courses/${id}`, courseData);
    return res.data;
  },
  deleteCourse: async (id) => {
    const res = await api.delete(`/teacher/courses/${id}`);
    return res.data;
  },

  // Course sections & lessons
  getCourseSections: async (courseId) => {
    const res = await api.get(`/teacher/courses/${courseId}/sections`);
    return res.data;
  },
  createSection: async (sectionData) => {
    const res = await api.post("/teacher/sections", sectionData);
    return res.data;
  },
  deleteSection: async (id) => {
    const res = await api.delete(`/teacher/sections/${id}`);
    return res.data;
  },
  createLesson: async (lessonData) => {
    const res = await api.post("/teacher/lessons", lessonData);
    return res.data;
  },
  updateLesson: async (id, lessonData) => {
    const res = await api.put(`/teacher/lessons/${id}`, lessonData);
    return res.data;
  },
  deleteLesson: async (id) => {
    const res = await api.delete(`/teacher/lessons/${id}`);
    return res.data;
  },

  // Students
  getStudents: async () => {
    const res = await api.get("/teacher/students");
    return res.data;
  },
  notifyStudent: async (notifyData) => {
    const res = await api.post("/teacher/students/notify", notifyData);
    return res.data;
  },

  // Q&A / Interaction
  getQA: async () => {
    const res = await api.get("/teacher/qa");
    return res.data;
  },
  answerQA: async (id, answer) => {
    const res = await api.put(`/teacher/qa/${id}/answer`, { answer });
    return res.data;
  },

  // Submissions
  getSubmissions: async () => {
    const res = await api.get("/teacher/submissions");
    return res.data;
  },
  gradeSubmission: async (id, score) => {
    const res = await api.put(`/teacher/submissions/${id}/grade`, { score });
    return res.data;
  },

  // Announcements
  getAnnouncements: async () => {
    const res = await api.get("/teacher/announcements");
    return res.data;
  },
  createAnnouncement: async (annData) => {
    const res = await api.post("/teacher/announcements", annData);
    return res.data;
  },
  deleteAnnouncement: async (id) => {
    const res = await api.delete(`/teacher/announcements/${id}`);
    return res.data;
  },
  // Categories
  getCategories: async () => {
    const res = await api.get("/teacher/categories");
    return res.data;
  },

  // File Upload
  uploadFile: async (file, fileType) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("fileType", fileType);
    const res = await api.post("/teacher/upload", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      timeout: 1800000, // 30 minutes timeout for large files (videos)
    });
    return res.data;
  },
};

export default teacherAPI;
