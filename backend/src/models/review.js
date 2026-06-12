const mongoose = require("mongoose");

const ReviewSchema = new mongoose.Schema({

  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course", required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User", required: true
  },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.models.Review || mongoose.model("Review", ReviewSchema);
