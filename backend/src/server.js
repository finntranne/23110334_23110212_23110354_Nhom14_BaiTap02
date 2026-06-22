const express = require("express");
const cors = require("cors");
const path = require("path");
const http = require("http");
const { Server } = require("socket.io");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const authRoutes = require("./routes/authRoutes");
const api = require("./routes/api");
const profileRoutes = require("./routes/profileRoutes");

const db = require("./models");

const courseRoutes = require("./routes/courseRoutes");
const sectionRoutes = require("./routes/sectionRoutes");
const statsRoutes = require("./routes/statsRoutes");
const couponRoutes = require("./routes/couponRoutes");
const orderRoutes = require("./routes/orderRoutes");
const chatRoutes = require("./routes/chatRoutes");
const categoriesRoutes = require("./routes/categoriesRoutes");
const lessonRoutes = require("./routes/lessonRoutes");
const submissionRoutes = require("./routes/submissionRoutes");
const qaRoutes = require("./routes/qaRoutes");
const announcementRoutes = require("./routes/announcementRoutes");
const usersRoutes = require("./routes/usersRoutes");
const studentRoutes = require("./routes/studentRoutes");
const uploadRoutes = require("./routes/uploadRoutes");

const app = express();
const httpServer = http.createServer(app);

// ========== DATABASE CONNECT ==========
db.connectDB()
  .then(() => {
    console.log("Database connected successfully");
  })
  .catch((error) => {
    console.error("Database connection failed:", error);
  });

// ========== MIDDLEWARE ==========
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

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
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    optionsSuccessStatus: 200
  }),
);

// ========== ROUTES ==========
const homeController = require("./controllers/homeController");
app.get("/api/home-data", homeController.getHomePageData);

// Proxy endpoint for R2 files (supports streaming, seeking via Range requests, and sub-folder keys)
// Use regex route to support keys with slashes (e.g. avatars/file.png)
app.get(/^\/api\/r2-file\/(.+)$/, async (req, res) => {
  try {
    const { GetObjectCommand } = require("@aws-sdk/client-s3");
    const s3 = require("./config/r2");
    
    // Lấy toàn bộ path sau /api/r2-file/ (bao gồm cả sub-folder, vd: avatars/file.png)
    const fileKey = req.params[0];
    
    const rangeHeader = req.headers.range;
    
    const params = {
      Bucket: process.env.R2_BUCKET,
      Key: fileKey,
    };

    if (rangeHeader) {
      params.Range = rangeHeader;
    }
    
    const command = new GetObjectCommand(params);
    const data = await s3.send(command);
    
    // Set proper headers for browser caching and CORS
    res.set("Access-Control-Allow-Origin", "*");
    res.set("Cache-Control", "public, max-age=31536000"); // 1 year cache
    
    let contentType = data.ContentType || "application/octet-stream";
    if (fileKey.toLowerCase().endsWith(".pdf")) {
      contentType = "application/pdf";
      res.set("Content-Disposition", "inline");
    }
    
    res.set("Content-Type", contentType);
    res.set("Accept-Ranges", "bytes");

    if (rangeHeader && data.ContentRange) {
      res.status(206);
      res.set("Content-Range", data.ContentRange);
      if (data.ContentLength !== undefined) {
        res.set("Content-Length", data.ContentLength.toString());
      }
    } else if (data.ContentLength !== undefined) {
      res.set("Content-Length", data.ContentLength.toString());
    }
    
    // Pipe the data to response
    data.Body.pipe(res);
  } catch (error) {
    const fileKey = req.params[0];
    if (error.name === "NoSuchKey") {
      console.warn(`File not found in R2: ${fileKey}`);
    } else {
      console.error("R2 Proxy Error:", error);
    }
    res.status(404).json({ error: "File not found" });
  }
});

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
app.use("/api/students", studentRoutes);
app.use("/api/upload", uploadRoutes);

// Route kiểm tra server
app.get("/", (req, res) => {
  res.json({
    message: "HELLO_FROM_ANTIGRAVITY",
    version: "1.0.0",
    status: "running",
  });
});

// ========== SOCKET.IO ==========
const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST"]
  }
});

// In-memory message store per user room (use DB in production)
const messageStore = {};

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  // User joins their personal room
  socket.on("join_user_room", (userId) => {
    socket.join(`user_${userId}`);
    socket.userId = userId;
    console.log(`User ${userId} joined room user_${userId}`);
    // Notify admin
    io.to("admin_room").emit("user_connected", { userId });
  });

  // Admin joins admin room
  socket.on("join_admin_room", () => {
    socket.join("admin_room");
    socket.isAdmin = true;
    console.log("Admin joined admin_room");
  });

  // Admin sends message to user
  socket.on("admin_send_message", ({ toUserId, message, adminName }) => {
    const msg = {
      id: Date.now(),
      from: "admin",
      fromName: adminName || "Admin",
      text: message,
      time: new Date().toISOString()
    };
    if (!messageStore[toUserId]) messageStore[toUserId] = [];
    messageStore[toUserId].push(msg);

    io.to(`user_${toUserId}`).emit("receive_message", msg);
    io.to("admin_room").emit("message_sent", { toUserId, msg });
  });

  // User sends message to admin
  socket.on("user_send_message", ({ userId, message, userName }) => {
    const msg = {
      id: Date.now(),
      from: "user",
      fromId: userId,
      fromName: userName || "Khách hàng",
      text: message,
      time: new Date().toISOString()
    };
    if (!messageStore[userId]) messageStore[userId] = [];
    messageStore[userId].push(msg);

    io.to("admin_room").emit("receive_user_message", { userId, msg });
    // Echo back to sender
    socket.emit("message_sent_confirm", msg);
  });

  // Get chat history for a user
  socket.on("get_chat_history", (userId) => {
    socket.emit("chat_history", messageStore[userId] || []);
  });

  // Get list of users who have sent messages (for admin sidebar)
  socket.on("get_chat_users", () => {
    const users = Object.keys(messageStore).map(userId => ({
      userId,
      lastMessage: messageStore[userId].slice(-1)[0] || null,
      messageCount: messageStore[userId].length
    }));
    socket.emit("chat_users_list", users);
  });

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
    if (socket.userId) {
      io.to("admin_room").emit("user_disconnected", { userId: socket.userId });
    }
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

// Cấu hình timeout cho server để tránh đóng kết nối khi upload các file dung lượng lớn (video)
httpServer.timeout = 1800000; // 30 phút
httpServer.keepAliveTimeout = 65000; // 65 giây

httpServer.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════╗
  ║   API Server đang chạy trên cổng ${PORT}    ║
  ║   URL: http://localhost:${PORT}          ║
  ╚══════════════════════════════════════════╝
  `);
  console.log("✓ CORS được bật");
  console.log("✓ JSON parser được kích hoạt");
  console.log("✓ Socket.io được tích hợp");
  console.log(`✓ Chế độ: ${process.env.NODE_ENV || "development"}`);
});

module.exports = { app, io };
