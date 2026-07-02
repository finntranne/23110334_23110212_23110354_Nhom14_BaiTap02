const mongoose = require("mongoose");
const db = require("../models");
const slugify = require("slugify");

const courseRepository = require("../repositories/CourseRepository");
const categoryRepository = require("../repositories/CategoryRepository");
const CategoryModel = require("../models/category");

const courseObjectiveRepository = require("../repositories/CourseObjectiveRepository");
const courseOutcomeRepository = require("../repositories/CourseOutcomeRepository");
const courseTargetRepository = require("../repositories/CourseTargetRepository");
const courseReasonRepository = require("../repositories/CourseReasonRepository");

/**
 * Xây dựng điều kiện query MongoDB từ query params (các cột có sẵn trong Course)
 */
const buildWhereClause = async ({ search, type, category, isAdmin = false }) => {
  const where = {};

  // Admin xem TẤT CẢ khóa học (kể cả pending, rejected, hidden), public chỉ xem approved & published
  if (!isAdmin) {
    where.approvalStatus = { $nin: ["pending", "rejected"] };
    where.status = { $ne: "hidden" };
  }
  // Admin: xem tất cả (không filter approvalStatus hay status)

  // Tìm theo tên khoá học
  if (search && search.trim()) {
    const escapedSearch = search.trim().replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
    where.title = { $regex: escapedSearch, $options: "i" };
  }

  // Lọc theo loại: zoom | video
  if (type && type !== "Tất cả") {
    where.type = type.toLowerCase();
  }

  // Lọc theo danh mục: C++, Python, Web, ... thông qua categoryId (ObjectId)
  if (category && category !== "Tất cả") {
    if (category === "Zoom Live") {
      where.type = "zoom";
    } else if (category === "Video") {
      where.type = "video";
    } else {
      // Truy vấn Category thực tế từ db
      const escapedCategory = category.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
      const catDoc = await CategoryModel.findOne({ name: { $regex: new RegExp("^" + escapedCategory + "$", "i") } }).lean();
      if (catDoc) {
        where.categoryId = catDoc._id; // Mongoose native ObjectId
      } else {
        where.categoryId = new mongoose.Types.ObjectId(); // Không tìm thấy category tương ứng, ép kết quả rỗng
      }
    }
  }

  return where;
};

/**
 * Xây dựng ORDER từ query param sort cho MongoDB Aggregation
 */
const buildOrderClause = (sort) => {
  const orderMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    rating_desc: { rating: -1 },
    popular: { reviewCount: -1 },
  };
  return orderMap[sort] || { _id: 1 };
};


class CourseService {
  /**
   * Lấy danh sách danh mục (category) duy nhất từ bảng Category
   */
  async getCategories() {
    const categories = await CategoryModel.find().lean();
    return categories;
  }

  /**
   * Lấy chi tiết khoá học
   */
  async getCourseDetail(courseId) {
    if (!courseId) {
      throw new Error("Course id is required");
    }

    const course = await courseRepository.getCourseById(courseId);

    if (!course) {
      const error = new Error("Course not found");
      error.status = 404;
      throw error;
    }



    const [objectives, outcomes, targets, reasons] = await Promise.all([
      courseObjectiveRepository.getObjectivesByCourseId(course.id),
      courseOutcomeRepository.getOutcomesByCourseId(course.id),
      courseTargetRepository.getTargetsByCourseId(course.id),
      courseReasonRepository.getReasonsByCourseId(course.id),
    ]);

    return {
      ...course,
      objectives,
      outcomes,
      targets,
      reasons,
    };
  }

  /**
   * Tìm kiếm + lọc + phân trang khoá học và tính toán động rating, reviewCount, lessonCount, price
   */
  async searchCourses(query) {
    const {
      search = "",
      type = "Tất cả",
      category = "Tất cả",
      sort = "newest",
      page = 1,
      limit = 8,
      minPrice,
      maxPrice,
      minRating,
      isAdmin = false,
    } = query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(1000, Math.max(1, parseInt(limit)));
    const offset = (pageNum - 1) * limitNum;

    // Xây dựng where clause async - truyền isAdmin flag
    const where = await buildWhereClause({ search, type, category, isAdmin });
    const order = buildOrderClause(sort);

    // Xây dựng Pipeline Aggregation để tính toán động
    const pipeline = [];

    // 1. Lọc theo các trường cơ bản của Course
    pipeline.push({ $match: where });

    // 2. Lookup Reviews để tính rating và reviewCount
    pipeline.push({
      $lookup: {
        from: "reviews",
        localField: "_id",
        foreignField: "courseId",
        as: "reviewsData"
      }
    });

    // 3. Lookup Sections & Lessons để tính lessonCount
    pipeline.push({
      $lookup: {
        from: "sections",
        localField: "_id",
        foreignField: "courseId",
        as: "sectionsData"
      }
    });

    pipeline.push({
      $lookup: {
        from: "lessons",
        localField: "sectionsData._id",
        foreignField: "sectionId",
        as: "lessonsData"
      }
    });

    // 4. Lookup Categories để lấy tên Category
    pipeline.push({
      $lookup: {
        from: "categories",
        localField: "categoryId",
        foreignField: "_id",
        as: "categoryData"
      }
    });

    // 5. Thêm các thuộc tính tính toán động vào kết quả (rating, reviewCount, lessonCount, price, category)
    pipeline.push({
      $addFields: {
        reviewCount: { $size: "$reviewsData" },
        rating: {
          $round: [
            { $ifNull: [{ $avg: "$reviewsData.rating" }, 0] },
            1
          ]
        },
        lessonCount: { $size: "$lessonsData" },
        category: { $ifNull: [{ $arrayElemAt: ["$categoryData.name", 0] }, null] },
        price: {
          $round: [
            {
              $multiply: [
                "$originalPrice",
                {
                  $subtract: [
                    1,
                    { $divide: [{ $ifNull: ["$discountPercent", 0] }, 100] }
                  ]
                }
              ]
            },
            0
          ]
        }
      }
    });

    // 6. Loại bỏ dữ liệu phụ trợ trung gian để kết quả gọn nhẹ
    pipeline.push({
      $project: {
        reviewsData: 0,
        sectionsData: 0,
        lessonsData: 0,
        categoryData: 0
      }
    });

    // 7. Lọc theo thuộc tính tính toán động price (minPrice / maxPrice) sau khi đã thêm trường price
    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceFilter = {};
      if (minPrice !== undefined) priceFilter.$gte = Number(minPrice);
      if (maxPrice !== undefined) priceFilter.$lte = Number(maxPrice);
      pipeline.push({ $match: { price: priceFilter } });
    }

    // 8. Lọc theo thuộc tính tính toán động minRating (nếu có)
    if (minRating !== undefined) {
      pipeline.push({
        $match: { rating: { $gte: Number(minRating) } }
      });
    }

    // 9. Sắp xếp theo order
    pipeline.push({ $sort: order });

    // 10. Sử dụng $facet để tính toán tổng số dòng thỏa mãn (phục vụ phân trang) và lấy dữ liệu phân trang trong 1 query duy nhất
    pipeline.push({
      $facet: {
        metadata: [{ $count: "total" }],
        data: [{ $skip: offset }, { $limit: limitNum }]
      }
    });

    const aggregateResult = await db.Course.aggregate(pipeline);

    const total = (aggregateResult[0] && aggregateResult[0].metadata[0]) ? aggregateResult[0].metadata[0].total : 0;
    const rows = (aggregateResult[0] && aggregateResult[0].data) ? aggregateResult[0].data : [];

    const mappedRows = rows.map(r => ({
      ...r,
      id: r._id.toString()
    }));

    return {
      courses: mappedRows,
      total: total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
      hasNext: pageNum < Math.ceil(total / limitNum),
      hasPrev: pageNum > 1,
    };
  }
  async createCourse(courseData, teacherId) {
    const {
      title,
      description,
      overview,
      originalPrice,
      discountPercent,
      categoryId,
      newCategoryName,
      thumbnail,
      slug,
      status,
      type,
      startDate,
      endDate,
      schedule,
      meetLink,
      courseObjectives,
      courseOutcomes,
      courseTargets,
      courseReasons
    } = courseData;

    let resolvedCategoryId = categoryId;

    if (newCategoryName?.trim()) {
      const normalizedName = newCategoryName.trim();

      let category = await categoryRepository.findByName(
        normalizedName
      );

      if (!category) {
        const categorySlug = slugify(
          normalizedName
            .replace(/\+\+/g, "pp")
            .replace(/#/g, "sharp"),
          {
            lower: true,
            strict: true,
            locale: "vi"
          }
        );

        category = await categoryRepository.createCategory({
          name: normalizedName,
          slug: categorySlug
        });
      }

      resolvedCategoryId = category._id;
    }

    if (!resolvedCategoryId) {
      throw new Error("Vui lòng chọn danh mục");
    }

    if (type === "zoom") {
      if (!startDate || !endDate || !schedule) {
        throw new Error(
          "Khóa học Google Meet phải có ngày bắt đầu, ngày kết thúc và lịch học"
        );
      }
    }

    if (originalPrice < 0) {
      throw new Error("Giá khóa học không hợp lệ");
    }

    if (discountPercent < 0 || discountPercent > 100) {
      throw new Error("Phần trăm giảm giá không hợp lệ");
    }

    const courseSlug =
      slug ||
      slugify(
        title
          .replace(/\+\+/g, "pp")
          .replace(/#/g, "sharp"),
        {
          lower: true,
          strict: true,
          locale: "vi"
        }
      );

    const course = await courseRepository.createCourse({
      title,
      description,
      overview,
      originalPrice: originalPrice || 0,
      discountPercent: discountPercent || 0,
      categoryId: resolvedCategoryId,
      thumbnail: thumbnail || null,
      slug: courseSlug,
      status: status || "published",
      type: type || "video",
      startDate: startDate || null,
      endDate: endDate || null,
      schedule: schedule || null,
      meetLink: meetLink || "",
      approvalStatus: "pending",
      teacherId: new mongoose.Types.ObjectId(teacherId)
    });

    if (global.io) {
      global.io.to("admin_room").emit("admin_notification_update");
    }

    const courseId = course._id;

    await Promise.all([
      ...(courseOutcomes || []).map((content, index) =>
        courseOutcomeRepository.create({
          courseId,
          content,
          orderIndex: index + 1
        })
      ),


      ...(courseObjectives || []).map((content, index) =>
        courseObjectiveRepository.create({
          courseId,
          content,
          orderIndex: index + 1
        })
      ),



      ...(courseTargets || []).map((content, index) =>
        courseTargetRepository.create({
          courseId,
          content,
          orderIndex: index + 1
        })
      ),

      ...(courseReasons || []).map((content, index) =>
        courseReasonRepository.create({
          courseId,
          content,
          orderIndex: index + 1
        })
      )
    ]);

    return course;
  }
}

module.exports = new CourseService();