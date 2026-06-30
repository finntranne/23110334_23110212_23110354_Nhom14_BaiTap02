const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  email: { type: String, unique: true, required: true },
  password: { type: String },
  fullName: { type: String },
  phoneNumber: { type: String },
  address: { type: String },
  image: { type: String, default: null },
  googleId: { type: String, unique: true, sparse: true },
  roleId: { type: mongoose.Schema.Types.ObjectId, ref: "Role" },
  isVerified: { type: Boolean, default: false },
  isBanned: { type: Boolean, default: false },
  studyTime: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});


module.exports = mongoose.models.User || mongoose.model("User", UserSchema);
