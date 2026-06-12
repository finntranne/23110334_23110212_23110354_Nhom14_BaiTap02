const db = require("../models");
const Notification = db.Notification;

// Get notifications for the last 7 days
const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const notifications = await Notification.find({
      userId,
      createdAt: {
        $gte: sevenDaysAgo,
      },
    }).sort({ createdAt: -1 }).lean();

    const mapped = notifications.map(n => ({
      ...n,
      id: n._id.toString()
    }));

    return res.status(200).json({
      success: true,
      data: mapped,
    });
  } catch (error) {
    console.error("Error in getNotifications:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Mark a single notification as read
const markAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const notification = await Notification.findOne({
      _id: id,
      userId,
    });

    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }

    notification.isRead = true;
    await notification.save();

    return res.status(200).json({ success: true, message: "Marked as read" });
  } catch (error) {
    console.error("Error in markAsRead:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// Mark all notifications as read
const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;

    await Notification.updateMany(
      { userId, isRead: false },
      { $set: { isRead: true } }
    );

    return res.status(200).json({ success: true, message: "All marked as read" });
  } catch (error) {
    console.error("Error in markAllAsRead:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};
