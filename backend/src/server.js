const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const authRoutes = require("./routes/authRoutes");
const api = require("./routes/api");
const profileRoutes = require("./routes/profileRoutes");

const db = require("./models");

const courseRoutes = require("./routes/courseRoutes");
const sectionRoutes = require("./routes/sectionRoutes");


const app = express();

// ========== DATABASE CONNECT ==========
db.connectDB()
  .then(() => {
    console.log("Database connected successfully");
  })
  .catch((error) => {
    console.error("Database connection failed:", error);
  });

// ========== MIDDLEWARE ==========
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS - Cho phép các request từ client
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:8080",
  "http://localhost",
  "http://localhost:3000"
];
if (process.env.CORS_ORIGIN) {
  allowedOrigins.push(...process.env.CORS_ORIGIN.split(",").map(item => item.trim()));
}

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// ========== ROUTES ==========
const homeController = require("./controllers/homeController");
app.get("/api/home-data", homeController.getHomePageData);

app.use("/api", api);
app.use("/api/profile", profileRoutes);
app.use("/api/course", courseRoutes);
app.use("/api/section", sectionRoutes);
// Route kiểm tra server
app.get("/", (req, res) => {
  res.json({
    message: "HELLO_FROM_ANTIGRAVITY",
    version: "1.0.0",
    status: "running",
  });
});

// ========== ERROR HANDLING ==========
app.use((err, req, res, next) => {
  console.error("Error:", err);

  const status = err.status || 500;
  const message = err.message || "Lỗi server nội bộ";

  res.status(status).json({
    success: false,
    message: message,
    ...(process.env.NODE_ENV === "development" && { error: err.message }),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint không tồn tại",
  });
});

// ========== START SERVER ==========
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════╗
  ║   API Server đang chạy trên cổng ${PORT}    ║
  ║   URL: http://localhost:${PORT}          ║
  ╚══════════════════════════════════════════╝
  `);
  console.log("✓ CORS được bật");
  console.log("✓ JSON parser được kích hoạt");
  console.log(`✓ Chế độ: ${process.env.NODE_ENV || "development"}`);
});

module.exports = app;
