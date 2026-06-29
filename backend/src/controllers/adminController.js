const db = require("../models");
const Order = db.Order;
const Course = db.Course;
const User = db.User;
const Review = db.Review;
const Enrollment = db.Enrollment;
const Coupon = db.Coupon;
const Notification = db.Notification;
const Category = require("../models/category");
const couponService = require("../services/couponService");

// =======================================
// HELPER
// =======================================
function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}
function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}
function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}
function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}
function mapErrorToResponse(res, err) {
  const msg = err.message || "Đã xảy ra lỗi hệ thống";
  if (msg.includes("Không tìm thấy")) {
    return res.status(404).json({ success: false, message: msg });
  }
  if (msg.includes("không có quyền")) {
    return res.status(403).json({ success: false, message: msg });
  }
  if (msg.includes("đã tồn tại")) {
    return res.status(409).json({ success: false, message: msg });
  }
  if (msg.includes("không được") || msg.includes("phải") || msg.includes("bắt buộc") || msg.includes("không hợp lệ")) {
    return res.status(400).json({ success: false, message: msg });
  }
  return res.status(500).json({ success: false, message: msg });
}

// =======================================
// 1. KPI STATS CARD
// =======================================
const getStats = async (req, res) => {
  try {
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    // Doanh thu hôm nay (completed orders)
    const todayOrders = await Order.find({
      status: "completed",
      updatedAt: { $gte: todayStart, $lte: todayEnd }
    }).lean();
    const revenueToday = todayOrders.reduce((s, o) => s + (o.amount || 0), 0);

    // Doanh thu tháng này
    const monthOrders = await Order.find({
      status: "completed",
      updatedAt: { $gte: monthStart, $lte: monthEnd }
    }).lean();
    const revenueMonth = monthOrders.reduce((s, o) => s + (o.amount || 0), 0);

    // Đã nhận vào ví (completed)
    const allCompleted = await Order.find({ status: "completed" }).lean();
    const totalReceived = allCompleted.reduce((s, o) => s + (o.amount || 0), 0);

    // Đang giao - chờ thu (shipping)
    const shippingOrders = await Order.find({ status: "shipping" }).lean();
    const totalShipping = shippingOrders.reduce((s, o) => s + (o.amount || 0), 0);

    // Tổng khách hàng mới trong tháng
    const newCustomers = await User.countDocuments({
      createdAt: { $gte: monthStart, $lte: monthEnd }
    });

    return res.json({
      success: true,
      data: {
        revenueToday,
        ordersToday: todayOrders.length,
        revenueMonth,
        ordersMonth: monthOrders.length,
        totalReceived,
        totalShipping,
        shippingOrdersCount: shippingOrders.length,
        newCustomers
      }
    });
  } catch (err) {
    console.error("getStats error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// =======================================
// 2. REVENUE CHART
// =======================================
const getRevenueChart = async (req, res) => {
  try {
    const { range = "month", from, to } = req.query;
    let start, end, groupFormat, labelFormat;
    const now = new Date();

    if (from && to) {
      start = new Date(from);
      end = new Date(to);
      end.setHours(23, 59, 59, 999);
      groupFormat = { $dateToString: { format: "%Y-%m-%d", date: "$updatedAt" } };
    } else if (range === "day") {
      start = startOfDay(now);
      end = endOfDay(now);
      groupFormat = { $dateToString: { format: "%H:00", date: "$updatedAt" } };
    } else if (range === "week") {
      start = new Date(now);
      start.setDate(now.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      end = endOfDay(now);
      groupFormat = { $dateToString: { format: "%Y-%m-%d", date: "$updatedAt" } };
    } else if (range === "year") {
      start = new Date(now.getFullYear(), 0, 1);
      end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
      groupFormat = { $dateToString: { format: "%Y-%m", date: "$updatedAt" } };
    } else {
      // month
      start = startOfMonth(now);
      end = endOfMonth(now);
      groupFormat = { $dateToString: { format: "%Y-%m-%d", date: "$updatedAt" } };
    }

    const data = await Order.aggregate([
      { $match: { status: "completed", updatedAt: { $gte: start, $lte: end } } },
      { $group: { _id: groupFormat, revenue: { $sum: "$amount" }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// =======================================
// 3. CASHFLOW PIE
// =======================================
const getCashflow = async (req, res) => {
  try {
    const statuses = ["completed", "shipping", "confirmed", "preparing", "pending", "cancelled", "cancel_requested"];
    const results = await Promise.all(statuses.map(async (s) => {
      const orders = await Order.find({ status: s }).lean();
      return {
        status: s,
        total: orders.reduce((sum, o) => sum + (o.amount || 0), 0),
        count: orders.length
      };
    }));
    return res.json({ success: true, data: results });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// =======================================
// 4. NEW CUSTOMERS CHART
// =======================================
const getNewCustomersChart = async (req, res) => {
  try {
    const { range = "month" } = req.query;
    const now = new Date();
    let start, end, groupFormat;

    if (range === "week") {
      start = new Date(now); start.setDate(now.getDate() - 6); start.setHours(0, 0, 0, 0);
      end = endOfDay(now);
      groupFormat = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } };
    } else if (range === "year") {
      start = new Date(now.getFullYear(), 0, 1);
      end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
      groupFormat = { $dateToString: { format: "%Y-%m", date: "$createdAt" } };
    } else {
      start = startOfMonth(now);
      end = endOfMonth(now);
      groupFormat = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } };
    }

    const data = await User.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: groupFormat, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// =======================================
// 5. TOP PRODUCTS
// =======================================
const getTopProducts = async (req, res) => {
  try {
    // Đếm số lần mỗi courseId xuất hiện trong đơn completed
    const completedOrders = await Order.find({ status: "completed" }, "courseIds").lean();
    const countMap = {};
    for (const order of completedOrders) {
      for (const cid of order.courseIds) {
        const key = cid.toString();
        countMap[key] = (countMap[key] || 0) + 1;
      }
    }
    const sortedIds = Object.entries(countMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([id]) => id);

    const courses = await Course.find({ _id: { $in: sortedIds } }, "title originalPrice discountPercent thumbnail").lean();

    const result = sortedIds.map(id => {
      const c = courses.find(x => x._id.toString() === id);
      if (!c) return null;
      const price = Math.round((c.originalPrice || 0) * (1 - (c.discountPercent || 0) / 100));
      return {
        id,
        title: c.title,
        thumbnail: c.thumbnail,
        sold: countMap[id] || 0,
        revenue: price * (countMap[id] || 0)
      };
    }).filter(Boolean);

    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// =======================================
// 6. ADMIN NOTIFICATIONS SUMMARY
// =======================================
const getNotificationsSummary = async (req, res) => {
  try {
    const newOrders = await Order.countDocuments({ status: "confirmed" });
    const cancelRequests = await Order.countDocuments({ status: "cancel_requested" });
    const newReviews = await Review.countDocuments({
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    });
    const pendingCourses = await Course.countDocuments({ approvalStatus: "pending" });

    // Recent notifications list
    const recentOrders = await Order.find({ status: { $in: ["confirmed", "cancel_requested"] } })
      .sort({ updatedAt: -1 }).limit(5)
      .populate("userId", "fullName email")
      .lean();
    const recentReviews = await Review.find()
      .sort({ createdAt: -1 }).limit(3)
      .populate("userId", "fullName")
      .lean();
    const recentPendingCourses = await Course.find({ approvalStatus: "pending" })
      .sort({ updatedAt: -1 }).limit(5)
      .populate("teacherId", "fullName")
      .lean();

    const notifications = [
      ...recentOrders.map(o => ({
        id: o._id,
        type: o.status === "cancel_requested" ? "cancel" : "order",
        message: o.status === "cancel_requested"
          ? `Yêu cầu hủy đơn từ ${o.userId?.fullName || "Khách hàng"}`
          : `Đơn hàng mới từ ${o.userId?.fullName || "Khách hàng"}`,
        time: o.updatedAt
      })),
      ...recentReviews.map(r => ({
        id: r._id,
        type: "review",
        message: `Đánh giá mới từ ${r.userId?.fullName || "Người dùng"}`,
        time: r.createdAt
      })),
      ...recentPendingCourses.map(c => ({
        id: c._id,
        type: "pending_course",
        message: `Khóa học cần duyệt: "${c.title}" từ ${c.teacherId?.fullName || "Giảng viên"}`,
        time: c.updatedAt || c.createdAt
      }))
    ].sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 8);

    return res.json({
      success: true,
      data: { newOrders, cancelRequests, newReviews, pendingCourses, notifications }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// =======================================
// 7. COURSES MANAGEMENT
// =======================================
const getCourses = async (req, res) => {
  try {
    const { search = "" } = req.query;
    const query = search ? { title: { $regex: search.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&"), $options: "i" } } : {};

    const completedOrders = await Order.find({ status: "completed" }, "courseIds").lean();
    const countMap = {};
    for (const o of completedOrders) {
      for (const cid of o.courseIds) {
        const k = cid.toString();
        countMap[k] = (countMap[k] || 0) + 1;
      }
    }

    const courses = await Course.find(query)
      .populate("categoryId", "name")
      .populate("teacherId", "fullName email")
      .sort({ createdAt: -1 })
      .lean();

    const result = courses.map(c => ({
      ...c,
      id: c._id.toString(),
      soldCount: countMap[c._id.toString()] || 0,
      categoryName: c.categoryId?.name || "—",
      teacherName: c.teacherId?.fullName || "—"
    }));

    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const createCourse = async (req, res) => {
  try {
    const { title, description, originalPrice, discountPercent, categoryId, thumbnail, images, isNew, isBestSeller, status, approvalStatus, teacherId } = req.body;
    const mongoose = require("mongoose");
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/gi, "-") + "-" + Date.now();
    let course = await Course.create({
      title, description, originalPrice: originalPrice || 0,
      discountPercent: discountPercent || 0,
      categoryId, thumbnail: thumbnail || (images && images[0]),
      slug, status: status || "published",
      approvalStatus: approvalStatus || "approved",
      isNew: !!isNew, isBestSeller: !!isBestSeller,
      teacherId: teacherId || null
    });
    // Populate teacherId and categoryId for consistent response
    course = await Course.findById(course._id)
      .populate("categoryId", "name")
      .populate("teacherId", "fullName email")
      .lean();
    return res.status(201).json({ success: true, data: { ...course, id: course._id.toString() } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const updateCourse = async (req, res) => {
  try {
    const { id } = req.params;
    const oldCourse = await Course.findById(id);
    if (!oldCourse) return res.status(404).json({ success: false, message: "Không tìm thấy khóa học" });

    const updates = { ...req.body, updatedAt: Date.now() };
    if (updates.teacherId === "") {
      updates.teacherId = null;
    }
    let course = await Course.findByIdAndUpdate(id, updates, { new: true })
      .populate("categoryId", "name")
      .populate("teacherId", "fullName email");

    // Send notification to teacher if approvalStatus changes
    if (req.body.approvalStatus && req.body.approvalStatus !== oldCourse.approvalStatus && course.teacherId) {
      let title = "";
      let message = "";
      
      if (req.body.approvalStatus === "approved") {
        title = "Khóa học đã được duyệt 🎉";
        message = `Khóa học "${course.title}" của bạn đã được admin phê duyệt và xuất bản thành công!`;
      } else if (req.body.approvalStatus === "rejected") {
        title = "Khóa học bị từ chối phê duyệt ❌";
        message = `Khóa học "${course.title}" của bạn không được phê duyệt. Vui lòng kiểm tra lại nội dung hoặc liên hệ admin.`;
      } else if (req.body.approvalStatus === "pending") {
        title = "Khóa học đang chờ duyệt ⏳";
        message = `Khóa học "${course.title}" của bạn đã được gửi và đang chờ duyệt.`;
      }
      
      if (title) {
        await db.Notification.create({
          userId: course.teacherId._id || course.teacherId,
          title,
          message,
          type: "course"
        });
      }
    }

    const courseObj = course.toObject ? course.toObject() : course;
    return res.json({ success: true, data: { ...courseObj, id: courseObj._id.toString() } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const deleteCourse = async (req, res) => {
  try {
    const { id } = req.params;
    const course = await Course.findByIdAndDelete(id);
    if (course && course.thumbnail) {
      const uploadService = require("../services/uploadService");
      await uploadService.deleteFromR2(course.thumbnail);
    }
    return res.json({ success: true, message: "Đã xóa khóa học" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// =======================================
// 8. COUPONS MANAGEMENT
// =======================================
const getCoupons = async (req, res) => {
  try {
    const coupons = await couponService.getCoupons();
    return res.json({ success: true, data: coupons });
  } catch (err) {
    return mapErrorToResponse(res, err);
  }
};

const createCoupon = async (req, res) => {
  try {
    const coupon = await couponService.createCoupon(req.body, req.user.id);
    return res.status(201).json({ success: true, data: coupon });
  } catch (err) {
    return mapErrorToResponse(res, err);
  }
};

const updateCoupon = async (req, res) => {
  try {
    const { id } = req.params;
    const coupon = await couponService.updateCoupon(id, req.body, null); // admin can update any
    return res.json({ success: true, data: coupon });
  } catch (err) {
    return mapErrorToResponse(res, err);
  }
};

const deleteCoupon = async (req, res) => {
  try {
    await couponService.deleteCoupon(req.params.id, null); // admin can delete any
    return res.json({ success: true, message: "Đã xóa mã giảm giá" });
  } catch (err) {
    return mapErrorToResponse(res, err);
  }
};

// =======================================
// 9. ORDERS MANAGEMENT
// =======================================
const getOrders = async (req, res) => {
  try {
    const { status } = req.query;
    const query = status && status !== "all" ? { status } : {};
    const orders = await Order.find(query)
      .populate("userId", "fullName email")
      .populate("courseIds", "title thumbnail")
      .sort({ createdAt: -1 })
      .lean();
    const result = orders.map(o => ({ ...o, id: o._id.toString() }));
    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const order = await Order.findByIdAndUpdate(id, { status, updatedAt: Date.now() }, { new: true });
    if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });

    // If status changed to completed, create enrollments for all courses
    if (status === "completed") {
      for (const courseId of order.courseIds) {
        const existing = await Enrollment.findOne({ userId: order.userId, courseId });
        if (!existing) {
          await Enrollment.create({
            userId: order.userId,
            courseId,
            progress: 0,
            completedLessons: 0
          });
        }
      }
    }

    return res.json({ success: true, data: order });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const approveCancelOrder = async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: "cancelled", updatedAt: Date.now() },
      { new: true }
    ).populate('userId');
    if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });
    
    // Remove enrollment (hủy bỏ quyền truy cập khóa học)
    await Enrollment.deleteMany({
      userId: order.userId._id,
      courseId: { $in: order.courseIds }
    });
    
    // Create notification for user
    await Notification.create({
      userId: order.userId._id,
      title: "Yêu cầu hủy đơn hàng được phê duyệt",
      message: `Yêu cầu hủy đơn hàng #${order._id.toString().slice(-8).toUpperCase()} của bạn đã được phê duyệt. Số tiền ${order.amount.toLocaleString("vi-VN")}đ sẽ được hoàn trả trong 3-5 ngày làm việc.`,
      type: "order",
      isRead: false
    });
    
    return res.json({ success: true, data: order });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const rejectCancelOrder = async (req, res) => {
  try {
    const { reason } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: "confirmed", cancelRejectReason: reason, updatedAt: Date.now() },
      { new: true }
    ).populate('userId');
    if (!order) return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });
    
    // Create notification for user
    await Notification.create({
      userId: order.userId._id,
      title: "Yêu cầu hủy đơn hàng bị từ chối",
      message: `Yêu cầu hủy đơn hàng #${order._id.toString().slice(-8).toUpperCase()} của bạn đã bị từ chối. Lý do: ${reason}`,
      type: "order",
      isRead: false
    });
    
    return res.json({ success: true, data: order });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// =======================================
// 10. USERS LIST + BAN/UNBAN
// =======================================
const getUsers = async (req, res) => {
  try {
    const { search = "" } = req.query;
    const query = search
      ? {
          $or: [
            { fullName: { $regex: search.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&"), $options: "i" } },
            { email: { $regex: search.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&"), $options: "i" } }
          ]
        }
      : {};
    const users = await User.find(query, "-password").populate("roleId").sort({ createdAt: -1 }).lean();
    
    // Map to include role name and ban status on each user
    const result = users.map(u => ({
      ...u,
      id: u._id.toString(),
      role: u.roleId?.name || "User",
      isBanned: u.isBanned || false
    }));

    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const banUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).populate("roleId");
    if (!user) return res.status(404).json({ success: false, message: "Không tìm thấy người dùng" });
    if (user.isBanned) return res.status(400).json({ success: false, message: "Tài khoản đã bị khóa" });

    user.isBanned = true;
    user.updatedAt = new Date();
    await user.save();

    // Gửi thông báo cho user
    await Notification.create({
      userId: user._id,
      title: "🔒 Tài khoản bị khóa",
      message: "Tài khoản của bạn đã bị khóa vui lòng liên hệ quản trị viên để hỗ trợ",
      type: "warning",
      isRead: false
    });

    return res.json({ success: true, message: "Đã khóa tài khoản người dùng", data: { id, isBanned: true } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const unbanUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).populate("roleId");
    if (!user) return res.status(404).json({ success: false, message: "Không tìm thấy người dùng" });
    if (!user.isBanned) return res.status(400).json({ success: false, message: "Tài khoản chưa bị khóa" });

    user.isBanned = false;
    user.updatedAt = new Date();
    await user.save();

    // Gửi thông báo mở khóa cho user
    await Notification.create({
      userId: user._id,
      title: "✅ Tài khoản đã được mở khóa",
      message: "Tài khoản của bạn đã được mở khóa. Bạn có thể tiếp tục sử dụng các tính năng của hệ thống.",
      type: "info",
      isRead: false
    });

    return res.json({ success: true, message: "Đã mở khóa tài khoản người dùng", data: { id, isBanned: false } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// =======================================
// 11. CHAT MESSAGES
// =======================================
const getChatMessages = async (req, res) => {
  try {
    // Simple in-memory store — in production use a Message model
    return res.json({ success: true, data: [] });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// =======================================
// 12. CATEGORIES MANAGEMENT
// =======================================
const getCategories = async (req, res) => {
  try {
    const categories = await Category.find().lean();
    return res.json({ success: true, data: categories });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const createCategory = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ success: false, message: "Tên danh mục là bắt buộc" });
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/gi, "-") + "-" + Date.now();
    const category = await Category.create({ name, slug });
    return res.status(201).json({ success: true, data: category });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    if (!name) return res.status(400).json({ success: false, message: "Tên danh mục là bắt buộc" });
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/gi, "-") + "-" + Date.now();
    const category = await Category.findByIdAndUpdate(id, { name, slug }, { new: true });
    return res.json({ success: true, data: category });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const deleteCategory = async (req, res) => {
  try {
    await Category.findByIdAndDelete(req.params.id);
    return res.json({ success: true, message: "Đã xóa danh mục" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// =======================================
// ADMIN REVIEW MANAGEMENT
// =======================================

/**
 * GET /api/admin/reviews
 * Lấy tất cả đánh giá với phân trang và tìm kiếm
 */
const getAdminReviews = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = "", courseId, rating } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const filter = {};
    if (courseId) filter.courseId = courseId;
    if (rating) filter.rating = Number(rating);
    if (search) {
      filter.comment = { $regex: search, $options: "i" };
    }

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate("userId", "fullName email image")
        .populate("courseId", "title")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Review.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: reviews,
      pagination: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * DELETE /api/admin/reviews/:id
 * Xóa một đánh giá
 */
const deleteAdminReview = async (req, res) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: "Không tìm thấy đánh giá" });
    return res.json({ success: true, message: "Đã xóa đánh giá" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * POST /api/admin/reviews/:id/warn
 * Xóa đánh giá và gửi thông báo cảnh báo tới người dùng
 */
const warnReviewUser = async (req, res) => {
  try {
    const { reason } = req.body;
    const review = await Review.findById(req.params.id).populate("courseId", "title");
    if (!review) return res.status(404).json({ success: false, message: "Không tìm thấy đánh giá" });

    const warningMessage = reason ||
      `Đánh giá của bạn trong khóa học "${review.courseId?.title || "không xác định"}" đã bị xóa vì vi phạm quy định cộng đồng. Vui lòng đánh giá trung thực và tôn trọng khi tham gia.`;

    // Gửi thông báo cảnh báo tới người dùng
    await Notification.create({
      userId: review.userId,
      title: "⚠️ Cảnh báo vi phạm nội quy",
      message: warningMessage,
      type: "warning",
    });

    // Xóa đánh giá
    await Review.findByIdAndDelete(req.params.id);

    return res.json({ success: true, message: "Đã gửi cảnh báo và xóa đánh giá" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getStats, getRevenueChart, getCashflow, getNewCustomersChart, getTopProducts,
  getNotificationsSummary,
  getCourses, createCourse, updateCourse, deleteCourse,
  getCoupons, createCoupon, updateCoupon, deleteCoupon,
  getOrders, updateOrderStatus, approveCancelOrder, rejectCancelOrder,
  getUsers, banUser, unbanUser, getChatMessages,
  getCategories, createCategory, updateCategory, deleteCategory,
  getAdminReviews, deleteAdminReview, warnReviewUser,
};
