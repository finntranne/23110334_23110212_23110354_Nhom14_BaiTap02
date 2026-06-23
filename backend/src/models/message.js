const mongoose = require("mongoose");

const MessageSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true // index for faster queries on specific student's chat history
  },
  from: {
    type: String,
    enum: ["user", "admin"],
    required: true
  },
  fromId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  fromName: {
    type: String,
    required: true
  },
  text: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true // index for faster sorting on history timeline
  }
});

module.exports = mongoose.models.Message || mongoose.model("Message", MessageSchema);
