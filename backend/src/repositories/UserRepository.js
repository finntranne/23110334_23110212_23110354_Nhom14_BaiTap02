const db = require('../models');
const User = db.User;
const OTP = db.OTP;

class UserRepository {
  /**
   * Lấy người dùng theo email
   */
  async getUserByEmail(email) {
    const user = await User.findOne({ email }).populate("roleId");
    if (!user) return null;

    // Map properties for compatibility
    const uObj = user.toObject();
    return {
      ...uObj,
      id: uObj._id.toString(),
      full_name: uObj.fullName,
      phone: uObj.phoneNumber,
      profile_image: uObj.image,
      role: uObj.roleId?.name || "User",
      studyTime: uObj.studyTime || 0,
      created_at: uObj.createdAt,
      updated_at: uObj.updatedAt
    };
  }

  /**
   * Lấy người dùng theo ID
   */
  async getUserById(id) {
    const user = await User.findById(id).populate("roleId");
    if (!user) return null;

    // Map properties for Sequelize compatibility
    const uObj = user.toObject();
    return {
      ...uObj,
      id: uObj._id.toString(),
      full_name: uObj.fullName,
      phone: uObj.phoneNumber,
      profile_image: uObj.image,
      role: uObj.roleId?.name || "User",
      studyTime: uObj.studyTime || 0,
      created_at: uObj.createdAt,
      updated_at: uObj.updatedAt
    };
  }

  /**
   * Tạo người dùng mới
   */
  async createUser(userData) {
    const Role = require("../models/Role");
    const userRole = await Role.findOne({ name: "User" });

    const newUser = new User({
      email: userData.email,
      password: userData.password,
      fullName: userData.full_name,
      roleId: userRole ? userRole._id : null,
      isVerified: false
    });
    const saved = await newUser.save();
    return saved._id.toString();
  }

  /**
   * Cập nhật mật khẩu
   */
  async updatePassword(userId, newPassword) {
    const res = await User.updateOne(
      { _id: userId },
      { $set: { password: newPassword, updatedAt: new Date() } }
    );
    return res.modifiedCount > 0;
  }

  /**
   * Cập nhật thông tin profile
   */
  async updateProfile(userId, profileData) {
    const updates = {};
    if (profileData.full_name !== undefined) updates.fullName = profileData.full_name;
    if (profileData.phone !== undefined) updates.phoneNumber = profileData.phone;
    if (profileData.address !== undefined) updates.address = profileData.address;
    if (profileData.profile_image !== undefined) updates.image = profileData.profile_image;
    if (profileData.password !== undefined) updates.password = profileData.password;

    updates.updatedAt = new Date();

    const res = await User.updateOne(
      { _id: userId },
      { $set: updates }
    );
    return res.modifiedCount > 0;
  }

  /**
   * Tăng thời gian học tích lũy
   */
  async addStudyTime(userId, duration) {
    const res = await User.updateOne(
      { _id: userId },
      { $inc: { studyTime: duration }, $set: { updatedAt: new Date() } }
    );
    return res.modifiedCount > 0;
  }

  /**
   * Lưu OTP
   */
  async saveOTP(userId, otp) {
    const expiresAt = new Date(Date.now() + parseInt(process.env.OTP_EXPIRE || 10) * 60000);
    await OTP.findOneAndUpdate(
      { userId: userId, type: 'forgot_password' },
      {
        $set: {
          code: otp,
          expiresAt: expiresAt,
          isUsed: false,
          createdAt: new Date()
        }
      },
      { upsert: true, returnDocument: 'after' }
    );
    return expiresAt;
  }

  /**
   * Xác minh OTP
   */
  async verifyOTP(userId, otp) {
    const otpRecord = await OTP.findOne({
      userId: userId,
      code: otp,
      expiresAt: { $gt: new Date() },
      type: 'forgot_password'
    });
    return otpRecord ? otpRecord.toObject() : null;
  }

  /**
   * Xóa OTP đã sử dụng
   */
  async deleteOTP(userId) {
    await OTP.deleteMany({
      userId: userId,
      type: 'forgot_password'
    });
  }
}

module.exports = new UserRepository();
