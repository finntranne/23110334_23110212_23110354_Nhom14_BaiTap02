const courseService = require("../services/courseService");

const getCourses = async (req, res) => {
  try {
    const result = await courseService.searchCourses(req.query);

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
};
