const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  fullName: { type: String },
  phoneNumber: { type: String },
  address: { type: String },
  image: { type: String, default: null },
  roleId: { type: mongoose.Schema.Types.ObjectId, ref: "Role" },
  isVerified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});


module.exports = mongoose.models.User || mongoose.model("User", UserSchema);
