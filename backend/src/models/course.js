const mongoose = require("mongoose");

const CourseSchema = new mongoose.Schema({

  title: { type: String, required: true },
  description: { type: String },
  overview: { type: String },
  originalPrice: { type: Number, default: 0 },
  discountPercent: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
  },
  slug: { type: String, unique: true },
  thumbnail: { type: String },
  status: { type: String, enum: ["draft", "published", "archived", "hidden"], default: "published" },
  approvalStatus: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  type: { type: String, enum: ["zoom", "video"], default: "video" },
  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category", required: true
  },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  tags: [String],
  startDate: Date,

  endDate: Date,

  schedule: String,
  meetLink: { type: String, default: "" },
  isFeatured: { type: Boolean, default: false },
  isNew: { type: Boolean, default: false },
  isBestSeller: { type: Boolean, default: false },
  views: { type: Number, default: 0 },
  sales: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
}, { suppressReservedKeysWarning: true });


module.exports = mongoose.models.Course || mongoose.model("Course", CourseSchema);
