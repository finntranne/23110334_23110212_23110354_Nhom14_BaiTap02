import api from "./api";

// =======================================
// STATS
// =======================================
export const fetchAdminStats = () => api.get("/stats/admin/dashboard");
export const fetchRevenueChart = (params) => api.get("/stats/admin/revenue", { params });
export const fetchCashflow = () => api.get("/stats/admin/cashflow");
export const fetchNewCustomersChart = (params) => api.get("/stats/admin/new-customers", { params });
export const fetchTopProducts = () => api.get("/stats/admin/top-products");
export const fetchNotificationsSummary = () => api.get("/stats/admin/notifications-summary");

// =======================================
// COURSES
// =======================================
export const fetchAdminCourses = (params) => api.get("/course/admin/all", { params });
export const createAdminCourse = (data) => api.post("/course", data);
export const updateAdminCourse = (id, data) => api.put(`/course/admin/${id}`, data);
export const deleteAdminCourse = (id) => api.delete(`/course/${id}`);

// =======================================
// COUPONS
// =======================================
export const fetchCoupons = () => api.get("/admin/coupons");
export const createCoupon = (data) => api.post("/admin/coupons", data);
export const updateCoupon = (id, data) => api.put(`/admin/coupons/${id}`, data);
export const deleteCoupon = (id) => api.delete(`/admin/coupons/${id}`);

// =======================================
// ORDERS
// =======================================
export const fetchAdminOrders = (params) => api.get("/admin/orders", { params });
export const updateOrderStatus = (id, status) => api.put(`/admin/orders/${id}/status`, { status });
export const approveCancelOrder = (id) => api.put(`/admin/orders/${id}/cancel-approve`);
export const rejectCancelOrder = (id, reason) => api.put(`/admin/orders/${id}/cancel-reject`, { reason });

// =======================================
// USERS
// =======================================
export const fetchAdminUsers = (params) => api.get("/admin/users", { params });
export const banUser = (id) => api.put(`/admin/users/${id}/ban`);
export const unbanUser = (id) => api.put(`/admin/users/${id}/unban`);

// =======================================
// CATEGORIES
// =======================================
export const fetchAdminCategories = () => api.get("/categories");
export const createAdminCategory = (data) => api.post("/categories", data);
export const updateAdminCategory = (id, data) => api.put(`/categories/${id}`, data);
export const deleteAdminCategory = (id) => api.delete(`/categories/${id}`);

// =======================================
// REVIEWS (Đánh giá học viên)
// =======================================
export const fetchAdminReviews = (params) => api.get("/review/admin/all", { params });
export const deleteAdminReview = (id) => api.delete(`/review/admin/${id}`);
export const warnAdminReviewUser = (id, reason) => api.post(`/review/admin/${id}/warn`, { reason });

export default {
  fetchAdminStats, fetchRevenueChart, fetchCashflow, fetchNewCustomersChart,
  fetchTopProducts, fetchNotificationsSummary,
  fetchAdminCourses, createAdminCourse, updateAdminCourse, deleteAdminCourse,
  fetchCoupons, createCoupon, updateCoupon, deleteCoupon,
  fetchAdminOrders, updateOrderStatus, approveCancelOrder, rejectCancelOrder,
  fetchAdminUsers, banUser, unbanUser,
  fetchAdminCategories, createAdminCategory, updateAdminCategory, deleteAdminCategory,
  fetchAdminReviews, deleteAdminReview, warnAdminReviewUser,
};
