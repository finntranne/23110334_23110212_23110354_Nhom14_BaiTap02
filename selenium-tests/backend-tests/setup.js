/**
 * @file tests/setup.js
 * @description File khởi tạo môi trường kiểm thử (Jest Global Setup).
 * Kết nối đến MongoDB test, tạo dữ liệu mẫu (seed) và dọn dẹp sau khi test xong.
 */

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config({ path: require("path").join(__dirname, "../../backend/.env") });

const db = require("../../backend/src/models");
const redisService = require("../../backend/src/services/redisService");

// Mock connectRedis to prevent infinite reconnection logs and open handles during tests
redisService.connectRedis = async () => {
  const dummyClient = {
    isOpen: true,
    connect: async () => {},
    get: async () => null,
    set: async () => {},
    del: async () => {},
    exists: async () => 0,
    expire: async () => {},
    disconnect: async () => {},
    quit: async () => {},
    on: () => dummyClient,
  };
  return dummyClient;
};

// ================================================================
//  CẤU HÌNH
// ================================================================
// Sử dụng database test riêng biệt để tránh ảnh hưởng dữ liệu thật
const TEST_DB_URI =
  process.env.MONGO_URI_TEST ||
  "mongodb://localhost:27017/learning_website_test";

const JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_key";

// ================================================================
//  KẾT NỐI DATABASE
// ================================================================
const connectTestDB = async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(TEST_DB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`\n✅ Test DB connected: ${TEST_DB_URI}`);
  }
};

// ================================================================
//  SEED DỮ LIỆU KIỂM THỬ
// ================================================================
/**
 * Tạo các documents mẫu trong database test.
 * Trả về object chứa các IDs và tokens để các test case sử dụng.
 */
// Lấy Category model (không nằm trong db object, require trực tiếp)
const Category = mongoose.models.Category || require("../../backend/src/models/category");

const seedTestData = async () => {
  // Xóa sạch dữ liệu cũ
  await Promise.all([
    db.User.deleteMany({}),
    db.Course.deleteMany({}),
    db.Order.deleteMany({}),
    db.Coupon.deleteMany({}),
    db.Review.deleteMany({}),
    db.Cart.deleteMany({}),
    db.CartItem.deleteMany({}),
    db.Enrollment.deleteMany({}),
    db.QA.deleteMany({}),
    db.Section.deleteMany({}),
    db.Lesson.deleteMany({}),
    Category.deleteMany({}),
  ]);
  // Xóa Role (không deleteMany trong Promise.all cùng với rest để tránh session conflict)
  await db.Role.deleteMany({});

  const passwordHash = await bcrypt.hash("Password@123", 10);

  // Tạo Roles
  const roleStudent = await db.Role.create({ name: "user" });
  const roleAdmin   = await db.Role.create({ name: "admin" });
  const roleTeacher = await db.Role.create({ name: "teacher" });

  // Tạo Category bắt buộc cho Course
  const category = await Category.create({ name: "Lập trình Web", slug: "lap-trinh-web" });

  // Tạo người dùng
  const student = await db.User.create({
    fullName: "Học Viên Test",
    email: "student_test@example.com",
    password: passwordHash,
    roleId: roleStudent._id,
    isBanned: false,
  });

  const admin = await db.User.create({
    fullName: "Quản Trị Viên Test",
    email: "admin_test@example.com",
    password: passwordHash,
    roleId: roleAdmin._id,
    isBanned: false,
  });

  const teacher = await db.User.create({
    fullName: "Giảng Viên Test",
    email: "teacher_test@example.com",
    password: passwordHash,
    roleId: roleTeacher._id,
    isBanned: false,
  });

  // Tạo khóa học mẫu
  const approvedCourse = await db.Course.create({
    title: "Khóa học Lập trình Web cơ bản",
    slug: "khoa-hoc-lap-trinh-web-co-ban",
    description: "Học lập trình web từ A đến Z",
    categoryId: category._id,
    originalPrice: 500000,
    teacherId: teacher._id,
    approvalStatus: "approved",
  });

  const pendingCourse = await db.Course.create({
    title: "Khóa học Pending",
    slug: "khoa-hoc-pending",
    description: "Khóa học chờ phê duyệt",
    categoryId: category._id,
    originalPrice: 300000,
    teacherId: teacher._id,
    approvalStatus: "pending",
  });

  // Tạo section và lesson
  const section = await db.Section.create({
    title: "Phần 1: Giới thiệu",
    courseId: approvedCourse._id,
  });

  const lesson = await db.Lesson.create({
    title: "Bài 1: Làm quen với HTML",
    sectionId: section._id,
    courseId: approvedCourse._id,
  });

  // Tạo mã giảm giá
  const coupon = await db.Coupon.create({
    code: "TESTCODE10",
    type: "percent",   // enum trong model: "percent" | "fixed"
    value: 10,
    minOrderAmount: 100000,
    maxUsage: 100,
    isActive: true,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  // Tạo enrollment
  const enrollment = await db.Enrollment.create({
    userId: student._id,
    courseId: approvedCourse._id,
    completedLessons: 0,
  });

  // Tạo đơn hàng
  const order = await db.Order.create({
    userId: student._id,
    courseIds: [approvedCourse._id],
    amount: approvedCourse.originalPrice,
    txnRef: "TXN123456",
    status: "completed",
  });

  // Tạo đánh giá
  const review = await db.Review.create({
    userId: student._id,
    courseId: approvedCourse._id,
    rating: 5,
    comment: "Khóa học rất hay và bổ ích!",
  });

  const studentToken = jwt.sign(
    { id: student._id.toString(), role: "user" },
    JWT_SECRET,
    { expiresIn: "1d" }
  );
  const adminToken = jwt.sign(
    { id: admin._id.toString(), role: "admin" },
    JWT_SECRET,
    { expiresIn: "1d" }
  );
  const teacherToken = jwt.sign(
    { id: teacher._id.toString(), role: "teacher" },
    JWT_SECRET,
    { expiresIn: "1d" }
  );

  return {
    student,
    admin,
    teacher,
    studentToken,
    adminToken,
    teacherToken,
    approvedCourse,
    pendingCourse,
    section,
    lesson,
    coupon,
    enrollment,
    order,
    review,
  };
};

// ================================================================
//  DỌN DẸP DATABASE
// ================================================================
const cleanupTestDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log("\n🧹 Test DB connection closed.");
  }
};

module.exports = {
  connectTestDB,
  seedTestData,
  cleanupTestDB,
};
