const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema({

  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User", required: false
  },
  title: { type: String, required: true },
  message: { type: String, default: "" },
  type: { type: String, default: "info" },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});


module.exports = mongoose.models.Notification || mongoose.model("Notification", NotificationSchema);
