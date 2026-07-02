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
const notificationRoutes = require("./routes/notificationRoutes");
const usersRoutes = require("./routes/usersRoutes");
const studentRoutes = require("./routes/studentRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const aiService = require("./services/aiService");

const app = express();
const httpServer = http.createServer(app);

// ========== DATABASE CONNECT ==========
const redisService = require("./services/redisService");

db.connectDB()
  .then(() => {
    console.log("Database connected successfully");
    // Connect to Redis
    redisService.connectRedis().catch((err) => {
      console.error("Redis startup connection failed:", err.message);
    });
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
    } else if (fileKey.toLowerCase().endsWith(".m3u8")) {
      contentType = "application/x-mpegURL";
      res.set("Content-Disposition", "inline");
    } else if (fileKey.toLowerCase().endsWith(".ts")) {
      contentType = "video/MP2T";
      res.set("Content-Disposition", "inline");
    } else if (/\.(png|jpg|jpeg|gif|webp|svg)$/i.test(fileKey)) {
      res.set("Content-Disposition", "inline");
    } else {
      res.set("Content-Disposition", `attachment; filename="${encodeURIComponent(fileKey.split("/").pop())}"`);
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
app.use("/api/notifications", notificationRoutes);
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

// Make io globally accessible for controllers
global.io = io;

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
  socket.on("admin_send_message", async ({ toUserId, message, adminName }) => {
    try {
      const adminId = socket.userId || null;
      const dbMsg = await db.Message.create({
        userId: toUserId,
        from: "admin",
        fromId: adminId,
        fromName: adminName || "Admin",
        text: message
      });

      const msgPayload = {
        id: dbMsg._id,
        from: dbMsg.from,
        fromId: dbMsg.fromId,
        fromName: dbMsg.fromName,
        text: dbMsg.text,
        time: dbMsg.createdAt
      };

      io.to(`user_${toUserId}`).emit("receive_message", msgPayload);
      io.to("admin_room").emit("message_sent", { toUserId, msg: msgPayload });
    } catch (error) {
      console.error("Error in admin_send_message:", error);
    }
  });

  // User sends message to admin
  socket.on("user_send_message", async ({ userId, message, userName }) => {
    try {
      const student = await db.User.findById(userId).select("fullName").lean();
      const resolvedStudentName = student?.fullName || userName || "Khách hàng";

      const dbMsg = await db.Message.create({
        userId,
        from: "user",
        fromId: userId,
        fromName: resolvedStudentName,
        text: message
      });

      const msgPayload = {
        id: dbMsg._id,
        from: dbMsg.from,
        fromId: dbMsg.fromId,
        fromName: dbMsg.fromName,
        text: dbMsg.text,
        time: dbMsg.createdAt
      };

      io.to("admin_room").emit("receive_user_message", { userId, userName: resolvedStudentName, msg: msgPayload });
      // Echo back to sender
      socket.emit("message_sent_confirm", msgPayload);

      // Check if any admin is online in admin_room
      const adminRoom = io.sockets.adapter.rooms.get("admin_room");
      const isAdminOnline = adminRoom && adminRoom.size > 0;

      if (!isAdminOnline) {
        // Tell student that the bot is thinking/typing
        socket.emit("bot_typing", { isTyping: true });

        try {
          // Retrieve last 10 messages from DB for Gemini context
          const dbHistory = await db.Message.find({ userId })
            .sort({ createdAt: 1 })
            .limit(10);

          // Filter out the latest message we just saved to avoid duplication
          const historyWithoutLatest = dbHistory
            .filter((m) => m._id.toString() !== dbMsg._id.toString())
            .map((m) => ({
              from: m.from,
              text: m.text
            }));

          const aiResponseText = await aiService.generateSupportResponse(historyWithoutLatest, message);
          
          const botDbMsg = await db.Message.create({
            userId,
            from: "admin",
            fromName: "Trợ lý AI",
            text: aiResponseText
          });

          const botPayload = {
            id: botDbMsg._id,
            from: botDbMsg.from,
            fromName: botDbMsg.fromName,
            text: botDbMsg.text,
            time: botDbMsg.createdAt
          };

          // Hide typing indicator
          socket.emit("bot_typing", { isTyping: false });
          // Push response to student
          socket.emit("receive_message", botPayload);
          // Sync response to admin dashboard
          io.to("admin_room").emit("receive_user_message", { userId, userName: resolvedStudentName, msg: botPayload });
        } catch (error) {
          console.error("AI support assistant failed:", error);
          socket.emit("bot_typing", { isTyping: false });
        }
      }
    } catch (error) {
      console.error("Error in user_send_message:", error);
    }
  });

  // Get chat history for a user
  socket.on("get_chat_history", async (userId) => {
    try {
      const messages = await db.Message.find({ userId }).sort({ createdAt: 1 });
      const formattedHistory = messages.map((msg) => ({
        id: msg._id,
        from: msg.from,
        fromId: msg.fromId,
        fromName: msg.fromName,
        text: msg.text,
        time: msg.createdAt
      }));
      socket.emit("chat_history", formattedHistory);
    } catch (error) {
      console.error("Error in get_chat_history:", error);
      socket.emit("chat_history", []);
    }
  });

  // Get list of users who have sent messages (for admin sidebar)
  socket.on("get_chat_users", async () => {
    try {
      // Find the latest message grouped by userId
      const latestMessages = await db.Message.aggregate([
        { $sort: { createdAt: 1 } },
        {
          $group: {
            _id: "$userId",
            lastMessageText: { $last: "$text" },
            lastMessageFrom: { $last: "$from" },
            lastMessageFromName: { $last: "$fromName" },
            lastMessageTime: { $last: "$createdAt" },
            lastMessageId: { $last: "$_id" }
          }
        }
      ]);

      const chatUsers = await Promise.all(latestMessages.map(async (item) => {
        const student = await db.User.findById(item._id).select("fullName").lean();
        return {
          userId: item._id.toString(),
          userName: student?.fullName || item.lastMessageFromName || "Khách hàng",
          lastMessage: {
            id: item.lastMessageId,
            from: item.lastMessageFrom,
            fromName: item.lastMessageFromName,
            text: item.lastMessageText,
            time: item.lastMessageTime
          },
          messageCount: 0
        };
      }));

      socket.emit("chat_users_list", chatUsers);
    } catch (error) {
      console.error("Error in get_chat_users:", error);
      socket.emit("chat_users_list", []);
    }
  });

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
    if (socket.userId) {
      io.to("admin_room").emit("user_disconnected", { userId: socket.userId });
    }
  });
});

// ========== ERROR HANDLING ==========
const errorHandler = require("./middlewares/errorHandler");
app.use(errorHandler);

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

// ========== TỰ ĐỘNG XÓA ĐƠN HÀNG "PENDING" QUÁ 1 NGÀY ==========
const cleanPendingOrdersJob = () => {
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  db.Order.deleteMany({
    status: "pending",
    createdAt: { $lt: oneDayAgo }
  })
  .then((result) => {
    if (result.deletedCount > 0) {
      console.log(`[Job] Đã xóa ${result.deletedCount} đơn hàng "pending" quá hạn 1 ngày.`);
    }
  })
  .catch((err) => {
    console.error("[Job] Lỗi khi xóa đơn hàng pending quá hạn:", err);
  });
};

if (process.env.NODE_ENV !== "test") {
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

    // Chạy dọn dẹp ngay khi khởi động server
    cleanPendingOrdersJob();
    // Chạy định kỳ mỗi 1 giờ
    setInterval(cleanPendingOrdersJob, 60 * 60 * 1000);
  });
}

module.exports = { app, io };
