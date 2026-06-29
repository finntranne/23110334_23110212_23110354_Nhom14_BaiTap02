const { verifyToken } = require(
  "../utils/jwtService"
);

// ======================
// AUTHENTICATE MIDDLEWARE
// ======================

const authenticate = async (
  req,
  res,
  next
) => {
  try {
    const authHeader =
      req.headers.authorization;

    if (
      !authHeader ||
      !authHeader.startsWith("Bearer ")
    ) {
      return res.status(401).json({
        success: false,
        message: "No token provided",
      });
    }

    const token =
      authHeader.split(" ")[1];

    const decoded =
      verifyToken(token);

    // Verify user still exists in database
    const db = require("../models");
    const user = await db.User.findById(decoded.id).select("isBanned").lean();
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User no longer exists",
      });
    }
    if (user.isBanned) {
      // Ngoại lệ cho API notifications để người dùng bị khóa vẫn có thể nhận và xem thông báo bị khóa ở chuông thông báo trang chủ
      const isNotificationApi = req.originalUrl.includes("/api/notifications");
      if (!isNotificationApi) {
        return res.status(403).json({
          success: false,
          code: "ACCOUNT_BANNED",
          message: "Tài khoản của bạn đã bị khóa vui lòng liên hệ quản trị viên để hỗ trợ",
        });
      }
    }

    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message:
        error.message ||
        "Invalid token",
    });
  }
};

// ======================
// GLOBAL ERROR HANDLER
// ======================

const errorHandler = (
  err,
  req,
  res,
  next
) => {
  console.error(err);

  return res.status(
    err.status || 500
  ).json({
    success: false,

    message:
      err.message ||
      "Internal server error",

    ...(process.env.NODE_ENV ===
      "development" && {
      stack: err.stack,
    }),
  });
};

module.exports = {
  authenticate,
  errorHandler,
};