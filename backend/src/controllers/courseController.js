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
    return res.status(200).json({
      success: true,
      message: "Lấy chi tiết khóa học thành công",
      data: result,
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
