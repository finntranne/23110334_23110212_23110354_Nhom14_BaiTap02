const mongoose = require("mongoose");

const OTPSchema = new mongoose.Schema({

  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User", required: true
  },
  code: { type: String, required: true },
  type: { type: String, enum: ["register", "forgot_password"], default: "register" },
  isUsed: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.models.OTP || mongoose.model("OTP", OTPSchema);
