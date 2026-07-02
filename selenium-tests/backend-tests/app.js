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
require("dotenv").config({ path: path.join(__dirname, "../../backend/.env") });

const api = require("../../backend/src/routes/api");
const profileRoutes = require("../../backend/src/routes/profileRoutes");
const courseRoutes = require("../../backend/src/routes/courseRoutes");
const sectionRoutes = require("../../backend/src/routes/sectionRoutes");
const statsRoutes = require("../../backend/src/routes/statsRoutes");
const couponRoutes = require("../../backend/src/routes/couponRoutes");
const orderRoutes = require("../../backend/src/routes/orderRoutes");
const chatRoutes = require("../../backend/src/routes/chatRoutes");
const categoriesRoutes = require("../../backend/src/routes/categoriesRoutes");
const lessonRoutes = require("../../backend/src/routes/lessonRoutes");
const submissionRoutes = require("../../backend/src/routes/submissionRoutes");
const qaRoutes = require("../../backend/src/routes/qaRoutes");
const announcementRoutes = require("../../backend/src/routes/announcementRoutes");
const notificationRoutes = require("../../backend/src/routes/notificationRoutes");
const usersRoutes = require("../../backend/src/routes/usersRoutes");
const studentRoutes = require("../../backend/src/routes/studentRoutes");
const uploadRoutes = require("../../backend/src/routes/uploadRoutes");
const homeController = require("../../backend/src/controllers/homeController");
const errorHandler = require("../../backend/src/middlewares/errorHandler");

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
