/**
 * @file tests/app.js
 * @description Export Express app để dùng trong Supertest mà KHÔNG khởi động server
 * (tránh lỗi EADDRINUSE khi server.js tự động gọi httpServer.listen()).
 *
 * Cách hoạt động: require file này thay vì require("../src/server") trong các file test.
 */

// Đặt NODE_ENV=test để ngăn server.js gọi listen()
process.env.NODE_ENV = "test";

const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const api = require("../src/routes/api");
const profileRoutes = require("../src/routes/profileRoutes");
const courseRoutes = require("../src/routes/courseRoutes");
const sectionRoutes = require("../src/routes/sectionRoutes");
const statsRoutes = require("../src/routes/statsRoutes");
const couponRoutes = require("../src/routes/couponRoutes");
const orderRoutes = require("../src/routes/orderRoutes");
const chatRoutes = require("../src/routes/chatRoutes");
const categoriesRoutes = require("../src/routes/categoriesRoutes");
const lessonRoutes = require("../src/routes/lessonRoutes");
const submissionRoutes = require("../src/routes/submissionRoutes");
const qaRoutes = require("../src/routes/qaRoutes");
const announcementRoutes = require("../src/routes/announcementRoutes");
const notificationRoutes = require("../src/routes/notificationRoutes");
const usersRoutes = require("../src/routes/usersRoutes");
const studentRoutes = require("../src/routes/studentRoutes");
const uploadRoutes = require("../src/routes/uploadRoutes");
const homeController = require("../src/controllers/homeController");
const errorHandler = require("../src/middlewares/errorHandler");

const app = express();

// ========== MIDDLEWARE ==========
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(cors({ origin: "*", credentials: true }));

// ========== ROUTES ==========
app.get("/api/home-data", homeController.getHomePageData);

app.use("/api", api);
app.use("/api/profile", profileRoutes);
app.use("/api/course", courseRoutes);
app.use("/api/section", sectionRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/admin/coupons", couponRoutes);
app.use("/api/admin/orders", orderRoutes);
app.use("/api/admin/chat", chatRoutes);
app.use("/api/admin/users", usersRoutes);
app.use("/api/categories", categoriesRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/submissions", submissionRoutes);
app.use("/api/qa", qaRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/upload", uploadRoutes);

// ========== ERROR HANDLING ==========
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint không tồn tại",
  });
});

module.exports = app;
