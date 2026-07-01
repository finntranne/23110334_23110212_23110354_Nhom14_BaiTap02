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

const createCourse = async (req, res) => {
  try {
    const course = await courseService.createCourse(
      req.body,
      req.user.id
    );

    return res.status(201).json({
      success: true,
      data: course
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Admin update course (approval, status, etc.)
const updateCourse = async (req, res) => {
  try {
    const { io } = require("../server");
    const { id } = req.params;
    const {
      title,
      description,
      overview,
      originalPrice,
      discountPercent,
      categoryId,
      thumbnail,
      isNew,
      isBestSeller,
      type,
      teacherId,
      slug,
      status,
      approvalStatus
    } = req.body;

    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id };
    const course = await db.Course.findOne(query).populate("teacherId", "fullName email");
    if (!course) {
      return res.status(404).json({ success: false, message: "Khóa học không tồn tại" });
    }

    const oldApprovalStatus = course.approvalStatus;

    if (title !== undefined) course.title = title;
    if (description !== undefined) course.description = description;
    if (overview !== undefined) course.overview = overview;
    if (originalPrice !== undefined) course.originalPrice = Number(originalPrice) || 0;
    if (discountPercent !== undefined) course.discountPercent = Number(discountPercent) || 0;
    if (categoryId !== undefined) course.categoryId = categoryId;
    if (thumbnail !== undefined && thumbnail !== course.thumbnail) {
      const oldThumbnail = course.thumbnail;
      course.thumbnail = thumbnail;
      if (oldThumbnail) {
        const uploadService = require("../services/uploadService");
        await uploadService.deleteFromR2(oldThumbnail);
      }
    }
    if (isNew !== undefined) course.isNew = !!isNew;
    if (isBestSeller !== undefined) course.isBestSeller = !!isBestSeller;
    if (type !== undefined) course.type = type;
    if (teacherId !== undefined) course.teacherId = teacherId === "" ? null : teacherId;
    if (status !== undefined) course.status = status;
    if (approvalStatus !== undefined) course.approvalStatus = approvalStatus;

    if (slug !== undefined && slug.trim() !== "") {
      const slugify = require("slugify");
      course.slug = slugify(slug.replace(/\+\+/g, "pp").replace(/#/g, "sharp"), {
        lower: true,
        strict: true,
        locale: "vi"
      });
    }

    course.updatedAt = Date.now();
    await course.save();

    // Send notification to teacher if approvalStatus changes (only for approved/rejected, not pending)
    if (approvalStatus !== undefined && approvalStatus !== oldApprovalStatus && course.teacherId && approvalStatus !== "pending") {
      let titleNotif = "";
      let message = "";

      if (approvalStatus === "approved") {
        titleNotif = "Khóa học đã được duyệt 🎉";
        message = `Khóa học "${course.title}" của bạn đã được admin phê duyệt và xuất bản thành công!`;
      } else if (approvalStatus === "rejected") {
        titleNotif = "Khóa học bị từ chối phê duyệt ❌";
        message = `Khóa học "${course.title}" của bạn không được phê duyệt. Vui lòng kiểm tra lại nội dung hoặc liên hệ admin.`;
      }

      if (titleNotif) {
        // Create notification in database
        const notification = await db.Notification.create({
          userId: course.teacherId._id || course.teacherId,
          title: titleNotif,
          message,
          type: "course"
        });

        // Send real-time notification via socket.io
        const teacherIdStr = course.teacherId._id?.toString() || course.teacherId.toString();
        io.to(`user_${teacherIdStr}`).emit("receive_notification", {
          id: notification._id.toString(),
          title: titleNotif,
          message,
          type: "course",
          createdAt: notification.createdAt
        });
      }
    }

    // Populate references before returning
    const updatedCourse = await db.Course.findById(course._id)
      .populate("categoryId", "name")
      .populate("teacherId", "fullName email")
      .lean();

    if (!updatedCourse) {
      return res.status(404).json({ success: false, message: "Không tìm thấy khóa học sau khi cập nhật" });
    }

    return res.json({ success: true, data: { ...updatedCourse, id: updatedCourse._id.toString() } });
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

const recentViews = new Map();

const getCourseDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await courseService.getCourseDetail(id);

    // Deduplicate views increment within 10 seconds per IP address
    const clientIp = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const resolvedId = (result.id || result._id || id).toString();
    const cacheKey = `${clientIp}_${resolvedId}`;
    const now = Date.now();
    const lastViewed = recentViews.get(cacheKey);

    if (!lastViewed || (now - lastViewed > 10000)) {
      recentViews.set(cacheKey, now);
      
      // Clean up old cache entries
      for (const [key, value] of recentViews.entries()) {
        if (now - value > 10000) {
          recentViews.delete(key);
        }
      }

      // Increment views count in database
      await db.Course.updateOne({ _id: resolvedId }, { $inc: { views: 1 } });
      result.views = (result.views || 0) + 1;
    }

    let isEnrolled = false;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      try {
        const { verifyToken } = require("../utils/jwtService");
        const token = authHeader.split(" ")[1];
        const decoded = verifyToken(token);
        const userId = decoded.id;

        const mongoose = require("mongoose");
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
  createCourse,
  getCategories,
  updateCourse,
};
