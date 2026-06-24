import api from "./api";

const teacherAPI = {
  // Stats
  getStats: async (range) => {
    const res = await api.get("/stats/teacher", { params: { range } });
    return res.data;
  },

  // Courses - get only teacher's own courses
  getCourses: async () => {
    const res = await api.get("/course/teacher/my-courses");
    return res.data;
  },
  getCourseDetail: async (id) => {
    const res = await api.get(`/course/${id}`);
    return res.data;
  },
  createCourse: async (courseData) => {
    const res = await api.post("/course", courseData);
    return res.data;
  },
  updateCourse: async (id, courseData) => {
    const res = await api.put(`/course/${id}`, courseData);
    return res.data;
  },
  deleteCourse: async (id) => {
    const res = await api.delete(`/course/${id}`);
    return res.data;
  },

  // Course sections & lessons
  getCourseSections: async (courseId) => {
    const res = await api.get(`/course/${courseId}/sections/manage`);
    return res.data;
  },
  createSection: async (sectionData) => {
    const res = await api.post("/section", sectionData);
    return res.data;
  },
  deleteSection: async (id) => {
    const res = await api.delete(`/section/${id}`);
    return res.data;
  },
  createLesson: async (lessonData) => {
    const res = await api.post("/lessons", lessonData);
    return res.data;
  },
  updateLesson: async (id, lessonData) => {
    const res = await api.put(`/lessons/${id}`, lessonData);
    return res.data;
  },
  deleteLesson: async (id) => {
    const res = await api.delete(`/lessons/${id}`);
    return res.data;
  },

  // Students
  getStudents: async () => {
    const res = await api.get("/students");
    return res.data;
  },
  notifyStudent: async (notifyData) => {
    const res = await api.post("/students/notify", notifyData);
    return res.data;
  },

  // Q&A / Interaction
  getQA: async () => {
    const res = await api.get("/qa");
    return res.data;
  },
  answerQA: async (id, answer) => {
    const res = await api.put(`/qa/${id}/answer`, { answer });
    return res.data;
  },

  // Submissions
  getSubmissions: async () => {
    const res = await api.get("/submissions");
    return res.data;
  },
  gradeSubmission: async (id, score) => {
    const res = await api.put(`/submissions/${id}/grade`, { score });
    return res.data;
  },

  // Announcements
  getAnnouncements: async () => {
    const res = await api.get("/announcements");
    return res.data;
  },
  createAnnouncement: async (annData) => {
    const res = await api.post("/announcements", annData);
    return res.data;
  },
  deleteAnnouncement: async (id) => {
    const res = await api.delete(`/announcements/${id}`);
    return res.data;
  },
  // Categories
  getCategories: async () => {
    const res = await api.get("/categories");
    return res.data;
  },

  // File Upload
  uploadFile: async (file, fileType, slug, createdAt) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("fileType", fileType);
    if (slug) formData.append("slug", slug);
    if (createdAt) formData.append("createdAt", createdAt);
    const res = await api.post("/upload", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      timeout: 1800000, // 30 minutes timeout for large files (videos)
    });
    return res.data;
  },

  // Coupons
  getCoupons: async () => {
    const res = await api.get("/teacher/coupons");
    return res.data;
  },
  createCoupon: async (couponData) => {
    const res = await api.post("/teacher/coupons", couponData);
    return res.data;
  },
  updateCoupon: async (id, couponData) => {
    const res = await api.put(`/teacher/coupons/${id}`, couponData);
    return res.data;
  },
  deleteCoupon: async (id) => {
    const res = await api.delete(`/teacher/coupons/${id}`);
    return res.data;
  },
};

export default teacherAPI;
