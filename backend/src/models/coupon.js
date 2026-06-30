const mongoose = require("mongoose");

const CouponSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },
  type: {
    type: String,
    enum: ["percent", "fixed"],
    required: true
  },
  value: {
    type: Number,
    required: true,
    min: 0
  },
  minOrderAmount: {
    type: Number,
    default: 0
  },
  maxUsage: {
    type: Number,
    default: null // null = unlimited
  },
  usedCount: {
    type: Number,
    default: 0
  },
  expiresAt: {
    type: Date,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  },
  scope: {
    type: String,
    enum: ["all", "specific"],
    default: "all"
  },
  userIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }],
  applicableType: {
    type: String,
    enum: ["all", "course", "category", "teacher"],
    default: "all"
  },
  courseIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course"
  }],
  categoryIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category"
  }],
  teacherIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.models.Coupon || mongoose.model("Coupon", CouponSchema);
