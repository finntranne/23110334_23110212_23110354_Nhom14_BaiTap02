const db = require("../models");
const slugify = require("slugify");
const mongoose = require("mongoose");
const courseService = require("../services/courseService");
const Category = require("../models/category");
const Course = db.Course;
const Section = db.Section;
const Lesson = db.Lesson;
const Enrollment = db.Enrollment;
const Review = db.Review;
const Order = db.Order;
const User = db.User;
const QA = db.QA;
const Announcement = db.Announcement;
const Submission = db.Submission;
const Notification = db.Notification;
const couponService = require("../services/couponService");
const { uploadToR2, deleteFromR2, extractFileNameFromUrl } = require("../services/uploadService");
const { transcodeAndUploadHLS } = require("../services/videoService");

// Helper to calculate course sale price
function getCourseSalePrice(course) {
  const original = course.originalPrice || 0;
  const discount = course.discountPercent || 0;
  return Math.round(original * (1 - discount / 100));
}

// 1. STATS
const getStats = async (req, res) => {
  try {
    const teacherId = new mongoose.Types.ObjectId(req.user.id);

    // Get all teacher courses
    const teacherCourses = await Course.find({ teacherId }).lean();
    const courseIds = teacherCourses.map(c => c._id);

    // 1. Total enrolled students (unique users enrolled in teacher's courses, filtering out deleted accounts)
    const enrollments = await Enrollment.find({ courseId: { $in: courseIds } })
      .populate("userId", "fullName email image")
      .lean();

    const validEnrollments = enrollments.filter(e => e.userId);
    const uniqueStudents = [...new Set(validEnrollments.map(e => e.userId._id.toString()))];
    const totalStudents = uniqueStudents.length;

    // 2. Avg course progress
    let avgProgress = 0;
    if (validEnrollments.length > 0) {
      const totalProgress = validEnrollments.reduce((sum, e) => sum + (e.progress || 0), 0);
      avgProgress = Math.round((totalProgress / validEnrollments.length) * 10) / 10;
    }

    // 3. Avg rating from Reviews
    const reviews = await Review.find({ courseId: { $in: courseIds } }).lean();
    let avgRating = 0;
    if (reviews.length > 0) {
      const totalRating = reviews.reduce((sum, r) => sum + (r.rating || 0), 0);
      avgRating = Math.round((totalRating / reviews.length) * 10) / 10;
    }

    // 4. Revenue from completed orders containing teacher's courses
    const completedOrders = await Order.find({
      status: "completed",
      courseIds: { $in: courseIds }
    }).lean();

    let revenue = 0;
    for (const order of completedOrders) {
      // Find course IDs in this order that belong to this teacher
      const matchingCourseIds = order.courseIds.filter(cid =>
        courseIds.some(tcid => tcid.toString() === cid.toString())
      );
      for (const cid of matchingCourseIds) {
        const course = teacherCourses.find(c => c._id.toString() === cid.toString());
        if (course) {
          revenue += getCourseSalePrice(course);
        }
      }
    }

    // 5. Course Stats (performance per course)
    const courseStatsList = await Promise.all(teacherCourses.map(async (course) => {
      const cEnrollments = validEnrollments.filter(e => e.courseId.toString() === course._id.toString());
      const cReviews = reviews.filter(r => r.courseId.toString() === course._id.toString());

      const cStudents = cEnrollments.length;
      const cRating = cReviews.length > 0
        ? Math.round((cReviews.reduce((sum, r) => sum + r.rating, 0) / cReviews.length) * 10) / 10
        : 0;
      const cCompletion = cEnrollments.length > 0
        ? Math.round(cEnrollments.reduce((sum, e) => sum + (e.progress || 0), 0) / cEnrollments.length)
        : 0;

      // Calculate revenue for this specific course
      let cRevenue = 0;
      for (const order of completedOrders) {
        const matches = order.courseIds.filter(cid => cid.toString() === course._id.toString());
        cRevenue += matches.length * getCourseSalePrice(course);
      }

      return {
        name: course.title,
        students: cStudents,
        rating: cRating,
        completion: cCompletion,
        revenue: cRevenue
      };
    }));

    // 6. Rating Distribution
    const ratingDist = [
      { name: "5 sao", value: reviews.filter(r => r.rating === 5).length },
      { name: "4 sao", value: reviews.filter(r => r.rating === 4).length },
      { name: "3 sao", value: reviews.filter(r => r.rating === 3).length },
      { name: "2 sao", value: reviews.filter(r => r.rating === 2).length },
      { name: "1 sao", value: reviews.filter(r => r.rating === 1).length },
    ];

    // 7. Dynamic Stats for Chart depending on range (week, month, year)
    const { range = "month" } = req.query;
    const monthlyStats = [];
    const now = new Date();

    if (range === "week") {
      // Last 7 days
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const dayLabel = `${d.getDate()}/${d.getMonth() + 1}`;

        const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
        const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

        const mOrders = completedOrders.filter(o => {
          const date = new Date(o.updatedAt || o.createdAt);
          return date >= start && date <= end;
        });

        const mEnrollments = validEnrollments.filter(e => {
          const date = new Date(e.createdAt);
          return date >= start && date <= end;
        });

        const periodUniqueStudents = [...new Set(mEnrollments.map(e => e.userId._id.toString()))].length;

        let mRevenue = 0;
        for (const order of mOrders) {
          const matchingCourseIds = order.courseIds.filter(cid =>
            courseIds.some(tcid => tcid.toString() === cid.toString())
          );
          for (const cid of matchingCourseIds) {
            const course = teacherCourses.find(c => c._id.toString() === cid.toString());
            if (course) {
              mRevenue += getCourseSalePrice(course);
            }
          }
        }

        monthlyStats.push({
          month: dayLabel,
          revenue: mRevenue,
          students: periodUniqueStudents
        });
      }
    } else if (range === "year") {
      // Last 12 months
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthLabel = `T${d.getMonth() + 1}/${d.getFullYear().toString().slice(-2)}`;

        const start = new Date(d.getFullYear(), d.getMonth(), 1);
        const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);

        const mOrders = completedOrders.filter(o => {
          const date = new Date(o.updatedAt || o.createdAt);
          return date >= start && date <= end;
        });

        const mEnrollments = validEnrollments.filter(e => {
          const date = new Date(e.createdAt);
          return date >= start && date <= end;
        });

        const periodUniqueStudents = [...new Set(mEnrollments.map(e => e.userId._id.toString()))].length;

        let mRevenue = 0;
        for (const order of mOrders) {
          const matchingCourseIds = order.courseIds.filter(cid =>
            courseIds.some(tcid => tcid.toString() === cid.toString())
          );
          for (const cid of matchingCourseIds) {
            const course = teacherCourses.find(c => c._id.toString() === cid.toString());
            if (course) {
              mRevenue += getCourseSalePrice(course);
            }
          }
        }

        monthlyStats.push({
          month: monthLabel,
          revenue: mRevenue,
          students: periodUniqueStudents
        });
      }
    } else {
      // Default: month (last 6 months)
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthLabel = `T${d.getMonth() + 1}`;

        const start = new Date(d.getFullYear(), d.getMonth(), 1);
        const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);

        const mOrders = completedOrders.filter(o => {
          const date = new Date(o.updatedAt || o.createdAt);
          return date >= start && date <= end;
        });

        const mEnrollments = validEnrollments.filter(e => {
          const date = new Date(e.createdAt);
          return date >= start && date <= end;
        });

        const periodUniqueStudents = [...new Set(mEnrollments.map(e => e.userId._id.toString()))].length;

        let mRevenue = 0;
        for (const order of mOrders) {
          const matchingCourseIds = order.courseIds.filter(cid =>
            courseIds.some(tcid => tcid.toString() === cid.toString())
          );
          for (const cid of matchingCourseIds) {
            const course = teacherCourses.find(c => c._id.toString() === cid.toString());
            if (course) {
              mRevenue += getCourseSalePrice(course);
            }
          }
        }

        monthlyStats.push({
          month: monthLabel,
          revenue: mRevenue,
          students: periodUniqueStudents
        });
      }
    }

    return res.json({
      success: true,
      data: {
        totalStudents,
        avgProgress,
        avgRating,
        revenue,
        coursesCount: teacherCourses.length,
        courseStats: courseStatsList,
        ratingDist,
        monthlyStats
      }
    });
  } catch (err) {
    console.error("getStats error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 2. COURSES
const getCourses = async (req, res) => {
  try {
    const teacherId = new mongoose.Types.ObjectId(req.user.id);
    const courses = await Course.find({ teacherId })
      .populate("categoryId", "name")
      .lean();

    // Map counts dynamically (students, lessons, reviews)
    const result = await Promise.all(courses.map(async (course) => {
      const studentCount = await Enrollment.countDocuments({ courseId: course._id });
      const sections = await Section.find({ courseId: course._id }).lean();
      const sectionIds = sections.map(s => s._id);
      const lessonCount = await Lesson.countDocuments({ sectionId: { $in: sectionIds } });
      const reviews = await Review.find({ courseId: course._id }).lean();
      const avgRating = reviews.length > 0
        ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
        : 0;

      return {
        ...course,
        _id: course._id.toString(),
        id: course._id.toString(),
        students: studentCount,
        lessons: lessonCount,
        rating: avgRating,
        categoryName: course.categoryId?.name || "—"
      };
    }));

    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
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

const updateCourse = async (req, res) => {
  try {
    const teacherId = new mongoose.Types.ObjectId(req.user.id);
    const { id } = req.params;
    const {
      title,
      description,
      overview,
      originalPrice,
      discountPercent,
      status,
      categoryId,
      newCategoryName,
      thumbnail,
      type,
      startDate,
      endDate,
      schedule,
      meetLink,
      courseObjectives,
      courseOutcomes,
      courseTargets,
      courseReasons,
      slug
    } = req.body;

    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id, teacherId } : { slug: id, teacherId };
    const course = await Course.findOne(query);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found or unauthorized" });
    }

    let resolvedCategoryId = categoryId;
    if (newCategoryName && newCategoryName.trim()) {
      const normalizedNewCatName = newCategoryName.trim();
      let existingCat = await Category.findOne({
        name: { $regex: new RegExp("^" + normalizedNewCatName.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + "$", "i") }
      });

      if (existingCat) {
        resolvedCategoryId = existingCat._id;
      } else {
        const catSlug = normalizedNewCatName.toLowerCase().replace(/[^a-z0-9]+/gi, "-") + "-" + Date.now();
        const newCat = await Category.create({
          name: normalizedNewCatName,
          slug: catSlug
        });
        resolvedCategoryId = newCat._id;
      }
    }

    if (title) course.title = title;
    if (description !== undefined) course.description = description;
    if (overview !== undefined) course.overview = overview;
    if (originalPrice !== undefined) course.originalPrice = originalPrice;
    if (discountPercent !== undefined) course.discountPercent = discountPercent;
    if (status) course.status = status;
    if (resolvedCategoryId) course.categoryId = resolvedCategoryId;
    if (thumbnail !== undefined && thumbnail !== course.thumbnail) {
      const oldThumbnail = course.thumbnail;
      course.thumbnail = thumbnail;
      if (oldThumbnail) {
        const uploadService = require("../services/uploadService");
        await uploadService.deleteFromR2(oldThumbnail);
      }
    }
    if (type) course.type = type;
    if (startDate !== undefined) course.startDate = startDate;
    if (endDate !== undefined) course.endDate = endDate;
    if (schedule !== undefined) course.schedule = schedule;
    if (meetLink !== undefined) course.meetLink = meetLink;

    if (slug !== undefined) {
      course.slug = slugify(slug.replace(/\+\+/g, "pp").replace(/#/g, "sharp"), {
        lower: true,
        strict: true,
        locale: "vi"
      });
    }

    course.updatedAt = Date.now();

    await course.save();

    const courseObjectId = course._id;

    // Update outcomes, objectives, targets, reasons
    if (courseObjectives !== undefined) {
      await db.CourseObjective.deleteMany({ courseId: courseObjectId });
      await Promise.all(
        (courseObjectives || []).map((content, index) =>
          db.CourseObjective.create({
            courseId: courseObjectId,
            content,
            orderIndex: index + 1
          })
        )
      );
    }
    if (courseOutcomes !== undefined) {
      await db.CourseOutcome.deleteMany({ courseId: courseObjectId });
      await Promise.all(
        (courseOutcomes || []).map((content, index) =>
          db.CourseOutcome.create({
            courseId: courseObjectId,
            content,
            orderIndex: index + 1
          })
        )
      );
    }
    if (courseTargets !== undefined) {
      await db.CourseTarget.deleteMany({ courseId: courseObjectId });
      await Promise.all(
        (courseTargets || []).map((content, index) =>
          db.CourseTarget.create({
            courseId: courseObjectId,
            content,
            orderIndex: index + 1
          })
        )
      );
    }
    if (courseReasons !== undefined) {
      await db.CourseReason.deleteMany({ courseId: courseObjectId });
      await Promise.all(
        (courseReasons || []).map((content, index) =>
          db.CourseReason.create({
            courseId: courseObjectId,
            content,
            orderIndex: index + 1
          })
        )
      );
    }

    return res.json({ success: true, data: course });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const deleteCourse = async (req, res) => {
  try {
    const isAdmin = req.user.role?.toLowerCase() === "admin";
    const teacherId = new mongoose.Types.ObjectId(req.user.id);
    const { id } = req.params;

    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id };
    if (!isAdmin) {
      query.teacherId = teacherId;
    }
    const course = await Course.findOneAndDelete(query);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found or unauthorized" });
    }

    if (course.thumbnail) {
      const uploadService = require("../services/uploadService");
      await uploadService.deleteFromR2(course.thumbnail);
    }

    return res.json({ success: true, message: "Deleted successfully" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 3. SECTIONS & LESSONS (Course Content)
const getCourseSections = async (req, res) => {
  try {
    const isAdmin = req.user.role?.toLowerCase() === "admin";
    const teacherId = new mongoose.Types.ObjectId(req.user.id);
    const { courseId } = req.params;

    // Verify course ownership
    const query = mongoose.Types.ObjectId.isValid(courseId) ? { _id: courseId } : { slug: courseId };
    if (!isAdmin) {
      query.teacherId = teacherId;
    }
    const course = await Course.findOne(query);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found or unauthorized" });
    }

    const sections = await Section.find({ courseId: course._id }).sort({ orderIndex: 1 }).lean();
    const result = await Promise.all(sections.map(async (sec) => {
      const lessons = await Lesson.find({ sectionId: sec._id }).sort({ orderIndex: 1 }).lean();
      return {
        id: sec._id.toString(),
        _id: sec._id.toString(),
        title: sec.title,
        orderIndex: sec.orderIndex,
        lessons: lessons.map(l => ({
          id: l._id.toString(),
          _id: l._id.toString(),
          title: l.title,
          type: l.lessonType,
          videoUrl: l.videoUrl,
          videoQuestions: l.videoQuestions || [],
          content: l.content,
          isPreview: l.isPreview,
          orderIndex: l.orderIndex,
          duration: l.duration || ""
        }))
      };
    }));

    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const createSection = async (req, res) => {
  try {
    const teacherId = new mongoose.Types.ObjectId(req.user.id);
    const { courseId, title, orderIndex } = req.body;

    const course = await Course.findOne({ _id: courseId, teacherId });
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found or unauthorized" });
    }

    const sec = await Section.create({
      courseId,
      title,
      orderIndex: orderIndex || 0
    });

    return res.status(201).json({ success: true, data: sec });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const deleteSection = async (req, res) => {
  try {
    const teacherId = new mongoose.Types.ObjectId(req.user.id);
    const { id } = req.params;

    const section = await Section.findById(id);
    if (!section) {
      return res.status(404).json({ success: false, message: "Section not found" });
    }

    // Verify course ownership
    const course = await Course.findOne({ _id: section.courseId, teacherId });
    if (!course) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    await Lesson.deleteMany({ sectionId: id });
    await Section.findByIdAndDelete(id);

    return res.json({ success: true, message: "Section deleted successfully" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const createLesson = async (req, res) => {
  try {
    const teacherId = new mongoose.Types.ObjectId(req.user.id);
    const { sectionId, title, type, videoUrl, content, orderIndex, videoQuestions, duration } = req.body;

    const section = await Section.findById(sectionId);
    if (!section) {
      return res.status(404).json({ success: false, message: "Section not found" });
    }

    const course = await Course.findOne({ _id: section.courseId, teacherId });
    if (!course) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    const lesson = await Lesson.create({
      sectionId,
      title,
      lessonType: type || "video",
      videoUrl: videoUrl || "",
      videoQuestions: videoQuestions || [],
      content: content || "",
      orderIndex: orderIndex || 0,
      duration: duration || ""
    });

    return res.status(201).json({ success: true, data: lesson });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const updateLesson = async (req, res) => {
  try {
    const teacherId = new mongoose.Types.ObjectId(req.user.id);
    const { id } = req.params;
    const { title, type, videoUrl, content, orderIndex, videoQuestions, duration } = req.body;

    const lesson = await Lesson.findById(id);
    if (!lesson) {
      return res.status(404).json({ success: false, message: "Lesson not found" });
    }

    const section = await Section.findById(lesson.sectionId);
    const course = await Course.findOne({ _id: section.courseId, teacherId });
    if (!course) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    const updates = { updatedAt: Date.now() };
    if (title !== undefined) updates.title = title;
    if (type !== undefined) updates.lessonType = type;
    if (videoUrl !== undefined) updates.videoUrl = videoUrl;
    if (content !== undefined) updates.content = content;
    if (orderIndex !== undefined) updates.orderIndex = orderIndex;
    if (videoQuestions !== undefined) updates.videoQuestions = videoQuestions;
    if (duration !== undefined) updates.duration = duration;

    const updatedLesson = await Lesson.findByIdAndUpdate(id, updates, { new: true });
    return res.json({ success: true, data: updatedLesson });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const deleteLesson = async (req, res) => {
  try {
    const teacherId = new mongoose.Types.ObjectId(req.user.id);
    const { id } = req.params;

    const lesson = await Lesson.findById(id);
    if (!lesson) {
      return res.status(404).json({ success: false, message: "Lesson not found" });
    }

    const section = await Section.findById(lesson.sectionId);
    const course = await Course.findOne({ _id: section.courseId, teacherId });
    if (!course) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    await Lesson.findByIdAndDelete(id);
    return res.json({ success: true, message: "Lesson deleted successfully" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 4. STUDENTS MANAGEMENT
const getStudents = async (req, res) => {
  try {
    const teacherId = new mongoose.Types.ObjectId(req.user.id);

    const teacherCourses = await Course.find({ teacherId }).lean();
    const courseIds = teacherCourses.map(c => c._id);

    const enrollments = await Enrollment.find({ courseId: { $in: courseIds } })
      .populate("userId", "fullName email image")
      .lean();

    // Group by student
    const studentMap = {};
    for (const e of enrollments) {
      if (!e.userId) continue;
      const uid = e.userId._id.toString();
      const course = teacherCourses.find(c => c._id.toString() === e.courseId.toString());
      if (!course) continue;

      if (!studentMap[uid]) {
        studentMap[uid] = {
          _id: uid,
          id: uid,
          fullName: e.userId.fullName || "Học viên",
          email: e.userId.email,
          avatar: e.userId.image,
          courses: [],
          progress: {},
          lastActivity: e.updatedAt || e.createdAt,
          joinedAt: e.createdAt
        };
      }

      studentMap[uid].courses.push(course.title);
      studentMap[uid].progress[course.title] = e.progress || 0;
      if (new Date(e.updatedAt || e.createdAt) > new Date(studentMap[uid].lastActivity)) {
        studentMap[uid].lastActivity = e.updatedAt || e.createdAt;
      }
      if (new Date(e.createdAt) < new Date(studentMap[uid].joinedAt)) {
        studentMap[uid].joinedAt = e.createdAt;
      }
    }

    const studentsList = Object.values(studentMap);
    return res.json({ success: true, data: studentsList });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const notifyStudent = async (req, res) => {
  try {
    const { userId, title, message } = req.body;
    // Create notification
    const notification = await Notification.create({
      userId,
      title: title || "Thông báo từ Giảng viên",
      message,
      type: "info",
      isRead: false
    });
    return res.json({ success: true, data: notification });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 5. INTERACTION & SUPPORT (QA, SUBMISSIONS, ANNOUNCEMENTS)
const getQA = async (req, res) => {
  try {
    const teacherId = new mongoose.Types.ObjectId(req.user.id);
    const teacherCourses = await Course.find({ teacherId }).lean();
    const courseIds = teacherCourses.map(c => c._id);

    const qas = await QA.find({ courseId: { $in: courseIds } })
      .populate("userId", "fullName image")
      .populate("courseId", "title")
      .populate("lessonId", "title")
      .sort({ createdAt: -1 })
      .lean();

    const result = qas.map(q => ({
      _id: q._id.toString(),
      id: q._id.toString(),
      course: q.courseId?.title || "Khóa học",
      lesson: q.lessonId?.title || "Bài học",
      student: q.userId?.fullName || "Học viên",
      avatar: q.userId?.image,
      question: q.question,
      answer: q.answer,
      answered: q.answered,
      time: q.createdAt
    }));

    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const answerQA = async (req, res) => {
  try {
    const { id } = req.params;
    const { answer } = req.body;

    const qa = await QA.findById(id);
    if (!qa) {
      return res.status(404).json({ success: false, message: "Q&A not found" });
    }

    qa.answer = answer;
    qa.answered = true;
    qa.updatedAt = Date.now();
    await qa.save();

    return res.json({ success: true, data: qa });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const createQA = async (req, res) => {
  try {
    const { courseId, lessonId, question } = req.body;
    const userId = req.user.id;

    if (!courseId || !question) {
      return res.status(400).json({ success: false, message: "courseId và question không được để trống" });
    }

    const qa = await QA.create({
      courseId,
      lessonId: lessonId || null,
      userId,
      question,
      answer: "",
      answered: false,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });

    const populatedQA = await QA.findById(qa._id)
      .populate("userId", "fullName image")
      .populate("courseId", "title")
      .populate("lessonId", "title");

    return res.status(201).json({ success: true, data: populatedQA });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const getQAByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { lessonId } = req.query;
    const userId = req.user.id;

    // Build filter: always filter by courseId, optionally filter by lessonId
    const filter = { courseId };
    if (lessonId && lessonId !== 'null') {
      filter.lessonId = lessonId;
    }

    const qas = await QA.find(filter)
      .populate("userId", "fullName image")
      .populate("courseId", "title")
      .populate("lessonId", "title")
      .sort({ createdAt: -1 })
      .lean();

    const result = qas.map(q => ({
      _id: q._id.toString(),
      id: q._id.toString(),
      courseId: q.courseId?._id?.toString(),
      course: q.courseId?.title || "Khóa học",
      lesson: q.lessonId?.title || "Bài học",
      student: q.userId?.fullName || "Học viên",
      avatar: q.userId?.image,
      question: q.question,
      answer: q.answer,
      answered: q.answered,
      time: q.createdAt,
      isOwner: q.userId?.toString() === userId
    }));

    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const getSubmissions = async (req, res) => {
  try {
    const teacherId = new mongoose.Types.ObjectId(req.user.id);
    const teacherCourses = await Course.find({ teacherId }).lean();
    const courseIds = teacherCourses.map(c => c._id);

    const submissions = await Submission.find({ courseId: { $in: courseIds } })
      .populate("userId", "fullName")
      .populate("courseId", "title")
      .sort({ createdAt: -1 })
      .lean();

    const result = submissions.map(s => ({
      _id: s._id.toString(),
      id: s._id.toString(),
      student: s.userId?.fullName || "Học viên",
      course: s.courseId?.title || "Khóa học",
      quiz: s.quizTitle,
      score: s.score,
      answers: s.answers,
      time: s.createdAt
    }));

    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const gradeSubmission = async (req, res) => {
  try {
    const { id } = req.params;
    const { score } = req.body;

    const sub = await Submission.findById(id);
    if (!sub) {
      return res.status(404).json({ success: false, message: "Submission not found" });
    }

    sub.score = Number(score);
    await sub.save();

    return res.json({ success: true, data: sub });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const getAnnouncements = async (req, res) => {
  try {
    const teacherId = new mongoose.Types.ObjectId(req.user.id);
    const teacherCourses = await Course.find({ teacherId }).lean();
    const courseIds = teacherCourses.map(c => c._id);

    const ann = await Announcement.find({ courseId: { $in: courseIds } })
      .populate("courseId", "title")
      .sort({ createdAt: -1 })
      .lean();

    const result = ann.map(a => ({
      _id: a._id.toString(),
      id: a._id.toString(),
      course: a.courseId?.title || "Khóa học",
      title: a.title,
      content: a.content,
      time: a.createdAt
    }));

    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const createAnnouncement = async (req, res) => {
  try {
    const teacherId = new mongoose.Types.ObjectId(req.user.id);
    const { courseId, title, content } = req.body;

    console.log("📢 Creating announcement for course:", courseId);

    const course = await Course.findOne({ _id: courseId, teacherId });
    if (!course) {
      return res.status(403).json({ success: false, message: "Unauthorized or course not found" });
    }

    const ann = await Announcement.create({
      courseId,
      title,
      content
    });

    console.log("✅ Announcement created:", ann._id);

    // Find all students enrolled in this course and send them notifications
    try {
      const enrollments = await Enrollment.find({ courseId }).lean();

      console.log(`📚 Found ${enrollments.length} enrolled students for course ${courseId}`);

      if (enrollments.length > 0) {
        // Create notifications for all enrolled students
        const notificationPromises = enrollments.map(enrollment =>
          Notification.create({
            userId: enrollment.userId,
            title: `📢 Thông báo từ khóa học "${course.title}"`,
            message: `Giáo viên vừa đăng thông báo mới với tiêu đề: "${title}" nội dung là "${content}"`,
            type: "announcement"
          })
        );

        const notifications = await Promise.all(notificationPromises);
        console.log(`✅ Created ${notifications.length} notifications`);

        // Send real-time notifications via socket.io
        if (global.io) {
          console.log("🔌 Sending real-time notifications via Socket.IO");
          enrollments.forEach((enrollment, index) => {
            const studentId = enrollment.userId.toString();
            const notif = notifications[index];
            console.log(`📤 Sending notification to student: ${studentId}`);
            global.io.to(`user_${studentId}`).emit("receive_notification", {
              id: notif._id.toString(),
              title: notif.title,
              message: notif.message,
              type: "announcement",
              createdAt: notif.createdAt
            });
          });
        } else {
          console.warn("⚠️ global.io not available!");
        }
      } else {
        console.warn(`⚠️ No students enrolled in course ${courseId}`);
      }
    } catch (notifError) {
      console.error("❌ Error sending notifications:", notifError);
      // Don't fail the announcement creation if notification sending fails
    }

    return res.status(201).json({ success: true, data: ann });
  } catch (err) {
    console.error("❌ Error creating announcement:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

const deleteAnnouncement = async (req, res) => {
  try {
    const teacherId = new mongoose.Types.ObjectId(req.user.id);
    const { id } = req.params;

    const ann = await Announcement.findById(id);
    if (!ann) {
      return res.status(404).json({ success: false, message: "Announcement not found" });
    }

    const course = await Course.findOne({ _id: ann.courseId, teacherId });
    if (!course) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    await Announcement.findByIdAndDelete(id);
    return res.json({ success: true, message: "Deleted successfully" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "Không có file để tải lên" });
    }

    const { fileType, slug, createdAt } = req.body; // "video" or "thumbnail", and optional slug / createdAt
    const mimeType = req.file.mimetype;

    let fileName;
    let isUnique = false;

    if ((fileType === "thumbnail" || fileType === "blog-thumbnail") && slug) {
      const parts = req.file.originalname.split('.');
      const extension = parts.length > 1 ? parts.pop().toLowerCase() : 'jpg';

      const dateObj = createdAt ? new Date(createdAt) : new Date();
      const finalDate = isNaN(dateObj.getTime()) ? new Date() : dateObj;
      const yyyy = finalDate.getFullYear();
      const mm = String(finalDate.getMonth() + 1).padStart(2, '0');
      const dd = String(finalDate.getDate()).padStart(2, '0');
      const formattedDate = `${yyyy}${mm}${dd}`;

      fileName = `${slug}-${formattedDate}.${extension}`;
      isUnique = true;
    } else {
      fileName = `${fileType}-${Date.now()}-${req.file.originalname}`;
    }

    let result;
    if (fileType === "video") {
      result = await transcodeAndUploadHLS(req.file.buffer, req.file.originalname);
    } else {
      const folder = fileType === "blog-thumbnail" ? "documents" : (fileType === "thumbnail" ? "courses" : "");
      result = await uploadToR2(req.file.buffer, fileName, mimeType, folder, isUnique);
    }

    if (result.success) {
      return res.status(200).json({
        success: true,
        url: result.url,
        fileName: result.fileName,
        message: "Tải lên thành công",
      });
    } else {
      return res.status(500).json({
        success: false,
        message: `Lỗi tải lên: ${result.error}`,
      });
    }
  } catch (err) {
    console.error("Upload error:", err);
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

const getCategories = async (req, res) => {
  try {
    const categories = await Category.find().lean();
    return res.json({ success: true, data: categories });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// =======================================
// COUPONS MANAGEMENT (TEACHER)
// =======================================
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

const getTeacherCoupons = async (req, res) => {
  try {
    const coupons = await couponService.getCoupons(req.user.id);
    return res.json({ success: true, data: coupons });
  } catch (err) {
    return mapErrorToResponse(res, err);
  }
};

const createTeacherCoupon = async (req, res) => {
  try {
    const coupon = await couponService.createCoupon(req.body, req.user.id);
    return res.status(201).json({ success: true, data: coupon });
  } catch (err) {
    return mapErrorToResponse(res, err);
  }
};

const updateTeacherCoupon = async (req, res) => {
  try {
    const { id } = req.params;
    const coupon = await couponService.updateCoupon(id, req.body, req.user.id);
    return res.json({ success: true, data: coupon });
  } catch (err) {
    return mapErrorToResponse(res, err);
  }
};

const deleteTeacherCoupon = async (req, res) => {
  try {
    await couponService.deleteCoupon(req.params.id, req.user.id);
    return res.json({ success: true, message: "Đã xóa mã giảm giá" });
  } catch (err) {
    return mapErrorToResponse(res, err);
  }
};

module.exports = {
  getStats,
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  getCourseSections,
  createSection,
  deleteSection,
  createLesson,
  updateLesson,
  deleteLesson,
  getStudents,
  notifyStudent,
  getQA,
  answerQA,
  createQA,
  getQAByCourse,
  getSubmissions,
  gradeSubmission,
  getAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
  getCategories,
  getTeacherCoupons,
  createTeacherCoupon,
  updateTeacherCoupon,
  deleteTeacherCoupon,
  uploadFile,
};
