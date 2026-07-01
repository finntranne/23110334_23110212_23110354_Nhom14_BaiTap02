const db = require("../models");

/**
 * Tạo thông báo trong DB và đồng thời gửi real-time qua Socket.io
 */
const createAndSendNotification = async ({ userId, title, message, type = "info" }) => {
  try {
    // 1. Lưu vào Database
    const notification = await db.Notification.create({
      userId,
      title,
      message,
      type,
      isRead: false
    });

    // 2. Phát qua Socket.io nếu client đang kết nối
    if (global.io) {
      const userIdStr = userId.toString();
      global.io.to(`user_${userIdStr}`).emit("receive_notification", {
        id: notification._id.toString(),
        title,
        message,
        type,
        createdAt: notification.createdAt
      });
    } else {
      console.warn("⚠️ global.io không khả dụng để gửi real-time notification.");
    }

    return notification;
  } catch (error) {
    console.error("Lỗi khi tạo và gửi thông báo:", error);
    throw error;
  }
};

module.exports = {
  createAndSendNotification
};
