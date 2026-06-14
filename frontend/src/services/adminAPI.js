import api from "./api";

// =======================================
// STATS
// =======================================
export const fetchAdminStats = () => api.get("/admin/stats");
export const fetchRevenueChart = (params) => api.get("/admin/stats/revenue", { params });
export const fetchCashflow = () => api.get("/admin/stats/cashflow");
export const fetchNewCustomersChart = (params) => api.get("/admin/stats/new-customers", { params });
export const fetchTopProducts = () => api.get("/admin/stats/top-products");
export const fetchNotificationsSummary = () => api.get("/admin/notifications-summary");

// =======================================
// COURSES
// =======================================
export const fetchAdminCourses = (params) => api.get("/admin/courses", { params });
export const createAdminCourse = (data) => api.post("/admin/courses", data);
export const updateAdminCourse = (id, data) => api.put(`/admin/courses/${id}`, data);
export const deleteAdminCourse = (id) => api.delete(`/admin/courses/${id}`);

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

// =======================================
// CATEGORIES
// =======================================
export const fetchAdminCategories = () => api.get("/admin/categories");
export const createAdminCategory = (data) => api.post("/admin/categories", data);
export const updateAdminCategory = (id, data) => api.put(`/admin/categories/${id}`, data);
export const deleteAdminCategory = (id) => api.delete(`/admin/categories/${id}`);

export default {
  fetchAdminStats, fetchRevenueChart, fetchCashflow, fetchNewCustomersChart,
  fetchTopProducts, fetchNotificationsSummary,
  fetchAdminCourses, createAdminCourse, updateAdminCourse, deleteAdminCourse,
  fetchCoupons, createCoupon, updateCoupon, deleteCoupon,
  fetchAdminOrders, updateOrderStatus, approveCancelOrder, rejectCancelOrder,
  fetchAdminUsers,
  fetchAdminCategories, createAdminCategory, updateAdminCategory, deleteAdminCategory
};
