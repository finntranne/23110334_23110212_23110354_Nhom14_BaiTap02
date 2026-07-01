const mongoose = require("mongoose");

const OrderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  courseIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course",
    required: true
  }],
  amount: {
    type: Number,
    required: true
  },
  paymentMethod: {
    type: String,
    enum: ["vnpay", "momo", "zalopay", "test", "vietqr"],
    default: "vnpay"
  },
  status: {
    type: String,
    enum: ["pending", "confirmed", "completed", "failed", "cancelled"],
    default: "pending"
  },
  cancelReason: { type: String, default: null },
  cancelRejectReason: { type: String, default: null },
  txnRef: {
    type: String,
    required: true,
    unique: true
  },
  orderCode: {
    type: Number,
    unique: true,
    sparse: true
  },
  paymentInfo: {
    type: mongoose.Schema.Types.Mixed
  },
  coupon: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Coupon",
    default: null
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.models.Order || mongoose.model("Order", OrderSchema);
