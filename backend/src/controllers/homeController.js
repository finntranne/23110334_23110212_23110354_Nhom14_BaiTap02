const db = {
  Course: require("../models/course"),
  Review: require("../models/review"),
  User: require("../models/user")
};
const CategoryModel = require("../models/category");
const redisService = require("../services/redisService");

const getHomePageData = async (req, res) => {
  try {
    // Check Redis cache first
    const cachedData = await redisService.getHomepageData();
    if (cachedData) {
      return res.status(200).json({
        success: true,
        data: cachedData
      });
    }

    const rawCourses = await db.Course.aggregate([
      { $match: { approvalStatus: { $nin: ['pending', 'rejected'] }, status: { $ne: 'hidden' } } },
      { $limit: 8 },
      {
        $lookup: {
          from: "reviews",
          localField: "_id",
          foreignField: "courseId",
          as: "reviewsData"
        }
      },
      {
        $lookup: {
          from: "sections",
          localField: "_id",
          foreignField: "courseId",
          as: "sectionsData"
        }
      },
      {
        $lookup: {
          from: "lessons",
          localField: "sectionsData._id",
          foreignField: "sectionId",
          as: "lessonsData"
        }
      },
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "categoryData"
        }
      },
      {
        $addFields: {
          reviewCount: { $size: "$reviewsData" },
          rating: { 
            $round: [
              { $ifNull: [ { $avg: "$reviewsData.rating" }, 0 ] },
              1
            ]
          },
          lessonCount: { $size: "$lessonsData" },
          category: { $ifNull: [ { $arrayElemAt: ["$categoryData.name", 0] }, null ] },
          price: {
            $round: [
              {
                $multiply: [
                  "$originalPrice",
                  {
                    $subtract: [
                      1,
                      { $divide: [ { $ifNull: ["$discountPercent", 0] }, 100 ] }
                    ]
                  }
                ]
              },
              0
            ]
          }
        }
      },
      {
        $project: {
          reviewsData: 0,
          sectionsData: 0,
          lessonsData: 0,
          categoryData: 0
        }
      }
    ]);

    const courses = rawCourses.map(c => ({
      ...c,
      id: c._id.toString()
    }));

    const reviews = await db.Review.find().limit(6).lean();
    const userIds = [...new Set(reviews.map((r) => r.userId).filter(Boolean))];
    const users = await db.User.find({ _id: { $in: userIds } }, "-password").lean();
    const userMap = new Map(users.map((u) => [u._id.toString(), u]));

    reviews.forEach((r) => {
      const u = userMap.get(r.userId ? r.userId.toString() : "");
      r.id = r._id.toString();
      r.User = u ? {
        id: u._id.toString(),
        full_name: u.fullName,
        profile_image: u.image
      } : null;
    });

    const resultData = {
      courses,
      reviews
    };

    // Cache homepage data in Redis
    await redisService.setHomepageData(resultData);

    return res.status(200).json({
      success: true,
      data: resultData
    });
  } catch (error) {
    console.error("Error getting homepage data:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

const getCourses = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 4;
    const category = req.query.category || "Tất cả";
    
    let whereClause = { approvalStatus: { $nin: ['pending', 'rejected'] }, status: { $ne: 'hidden' } };
    
    if (category !== "Tất cả") {
      if (category === "Zoom Live") {
        whereClause.type = "zoom";
      } else if (category === "Video") {
        whereClause.type = "video";
      } else {
        const escapedCategory = category.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
        const catDoc = await CategoryModel.findOne({ name: { $regex: new RegExp("^" + escapedCategory + "$", "i") } }).lean();
        if (catDoc) {
          whereClause.categoryId = catDoc._id;
        } else {
          // If category not found, return empty result using an invalid ObjectId
          const mongoose = require("mongoose");
          whereClause.categoryId = new mongoose.Types.ObjectId();
        }
      }
    }
    
    const offset = (page - 1) * limit;
    
    const count = await db.Course.countDocuments(whereClause);

    const rows = await db.Course.aggregate([
      { $match: whereClause },
      {
        $lookup: {
          from: "reviews",
          localField: "_id",
          foreignField: "courseId",
          as: "reviewsData"
        }
      },
      {
        $lookup: {
          from: "sections",
          localField: "_id",
          foreignField: "courseId",
          as: "sectionsData"
        }
      },
      {
        $lookup: {
          from: "lessons",
          localField: "sectionsData._id",
          foreignField: "sectionId",
          as: "lessonsData"
        }
      },
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "categoryData"
        }
      },
      {
        $addFields: {
          reviewCount: { $size: "$reviewsData" },
          rating: { 
            $round: [
              { $ifNull: [ { $avg: "$reviewsData.rating" }, 0 ] },
              1
            ]
          },
          lessonCount: { $size: "$lessonsData" },
          category: { $ifNull: [ { $arrayElemAt: ["$categoryData.name", 0] }, null ] },
          price: {
            $round: [
              {
                $multiply: [
                  "$originalPrice",
                  {
                    $subtract: [
                      1,
                      { $divide: [ { $ifNull: ["$discountPercent", 0] }, 100 ] }
                    ]
                  }
                ]
              },
              0
            ]
          }
        }
      },
      {
        $project: {
          reviewsData: 0,
          sectionsData: 0,
          lessonsData: 0,
          categoryData: 0
        }
      },
      { $sort: { _id: 1 } },
      { $skip: offset },
      { $limit: limit }
    ]);

    const mappedRows = rows.map(r => ({
      ...r,
      id: r._id.toString()
    }));
    
    return res.status(200).json({
      success: true,
      data: {
        courses: mappedRows,
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error("Error getting courses:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

const getFeaturedCourses = async (req, res) => {
  try {
    const allCourses = await db.Course.aggregate([
      { $match: { approvalStatus: { $nin: ['pending', 'rejected'] }, status: { $ne: 'hidden' } } },
      {
        $lookup: {
          from: "reviews",
          localField: "_id",
          foreignField: "courseId",
          as: "reviewsData"
        }
      },
      {
        $lookup: {
          from: "sections",
          localField: "_id",
          foreignField: "courseId",
          as: "sectionsData"
        }
      },
      {
        $lookup: {
          from: "lessons",
          localField: "sectionsData._id",
          foreignField: "sectionId",
          as: "lessonsData"
        }
      },
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "categoryData"
        }
      },
      {
        $addFields: {
          reviewCount: { $size: "$reviewsData" },
          rating: { 
            $round: [
              { $ifNull: [ { $avg: "$reviewsData.rating" }, 0 ] },
              1
            ]
          },
          lessonCount: { $size: "$lessonsData" },
          category: { $ifNull: [ { $arrayElemAt: ["$categoryData.name", 0] }, null ] },
          price: {
            $round: [
              {
                $multiply: [
                  "$originalPrice",
                  {
                    $subtract: [
                      1,
                      { $divide: [ { $ifNull: ["$discountPercent", 0] }, 100 ] }
                    ]
                  }
                ]
              },
              0
            ]
          }
        }
      },
      {
        $project: {
          reviewsData: 0,
          sectionsData: 0,
          lessonsData: 0,
          categoryData: 0
        }
      }
    ]);

    // Map database values with a deterministic fallback
    const mapped = allCourses.map(course => {
      const idStr = course._id.toString();
      const mockSeed = parseInt(idStr.substring(idStr.length - 6), 16) || 1;

      const sales = course.sales !== undefined && course.sales !== null ? course.sales : 0;
      const views = course.views !== undefined && course.views !== null ? course.views : 0;

      return {
        ...course,
        id: idStr,
        sales,
        views
      };
    });

    // Sort by sales descending for best selling
    const bestSelling = [...mapped].sort((a, b) => b.sales - a.sales).slice(0, 10);

    // Sort by views descending for most viewed
    const mostViewed = [...mapped].sort((a, b) => b.views - a.views).slice(0, 10);

    return res.status(200).json({
      success: true,
      data: {
        bestSelling,
        mostViewed
      }
    });
  } catch (error) {
    console.error("Error getting featured courses:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

module.exports = {
  getHomePageData,
  getCourses,
  getFeaturedCourses
};
