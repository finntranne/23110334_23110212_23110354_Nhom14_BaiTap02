const courseService = require("../services/courseService");
const db = require("../models");
const mongoose = require("mongoose");

const getCourses = async (req, res) => {
  try {
    // Check if user is admin (from auth middleware)
    const isAdmin = req.user?.role?.toLowerCase() === "admin";
    
    // Pass isAdmin flag to service via query
    const query = { ...req.query, isAdmin };
    const result = await courseService.searchCourses(query);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Error in getCourses:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Admin update course (approval, status, etc.)
const updateCourse = async (req, res) => {
  try {
    const { io } = require("../server");
    const { id } = req.params;
    const { approvalStatus, status } = req.body;

    const course = await db.Course.findById(id).populate("teacherId", "fullName email");
    if (!course) {
      return res.status(404).json({ success: false, message: "Khóa học không tồn tại" });
    }

    const oldApprovalStatus = course.approvalStatus;

    if (approvalStatus !== undefined) {
      course.approvalStatus = approvalStatus;
    }
    if (status !== undefined) {
      course.status = status;
    }

    await course.save();

    // Send notification to teacher if approvalStatus changes (only for approved/rejected, not pending)
    if (approvalStatus !== undefined && approvalStatus !== oldApprovalStatus && course.teacherId && approvalStatus !== "pending") {
      let title = "";
      let message = "";
      
      if (approvalStatus === "approved") {
        title = "Khóa học đã được duyệt 🎉";
        message = `Khóa học "${course.title}" của bạn đã được admin phê duyệt và xuất bản thành công!`;
      } else if (approvalStatus === "rejected") {
        title = "Khóa học bị từ chối phê duyệt ❌";
        message = `Khóa học "${course.title}" của bạn không được phê duyệt. Vui lòng kiểm tra lại nội dung hoặc liên hệ admin.`;
      }
      
      if (title) {
        // Create notification in database
        const notification = await db.Notification.create({
          userId: course.teacherId._id || course.teacherId,
          title,
          message,
          type: "course"
        });
        
        // Send real-time notification via socket.io
        const teacherId = course.teacherId._id?.toString() || course.teacherId.toString();
        io.to(`user_${teacherId}`).emit("receive_notification", {
          id: notification._id.toString(),
          title,
          message,
          type: "course",
          createdAt: notification.createdAt
        });
      }
    }

    return res.json({ success: true, data: course });
  } catch (err) {
    console.error("Error updating course:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

const getCategories = async (req, res) => {
  try {
    const categories = await courseService.getCategories();
    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    console.error("Error in getCategories:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const getCourseDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await courseService.getCourseDetail(id);
    
    let isEnrolled = false;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      try {
        const { verifyToken } = require("../utils/jwtService");
        const token = authHeader.split(" ")[1];
        const decoded = verifyToken(token);
        const userId = decoded.id;
        
        const db = require("../models");
        const mongoose = require("mongoose");
        let resolvedId = result.id || result._id;
        if (mongoose.Types.ObjectId.isValid(resolvedId)) {
          const uId = new mongoose.Types.ObjectId(userId);
          const cId = new mongoose.Types.ObjectId(resolvedId);
          isEnrolled = !!(await db.Enrollment.exists({ userId: uId, courseId: cId }));
        }
      } catch (err) {
        console.error("Optional enrollment check error:", err.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Lấy chi tiết khóa học thành công",
      data: {
        ...result,
        isEnrolled
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCourseDetail,
  getCourses,
  getCategories,
  updateCourse,
};
