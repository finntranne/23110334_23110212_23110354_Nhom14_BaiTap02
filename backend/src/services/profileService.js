const UserRepository = require("../repositories/UserRepository");
const { sendProfileUpdateEmail } = require("../services/emailService");
const { hashPassword, comparePassword, validatePasswordStrength } = require("../utils/passwordService");
const Joi = require("joi");

class ProfileService {
  /**
   * Lấy thông tin profile
   */
  async getProfile(userId) {
    const user = await UserRepository.getUserById(userId);
    if (!user) {
      throw new Error("Người dùng không tồn tại");
    }

    return {
      success: true,
      data: user,
    };
  }

  /**
   * Cập nhật profile
   */
  async updateProfile(userId, profileData) {
    // Xác thực dữ liệu
    const schema = Joi.object({
      full_name: Joi.string().min(2).max(255),
      phone: Joi.string()
        .regex(/^[0-9]{10,11}$/)
        .messages({
          "string.pattern.base": "Số điện thoại không hợp lệ (10-11 chữ số)",
        }),
      address: Joi.string().max(500),
      profile_image: Joi.string().allow(null, ''),
    });

    const { error, value } = schema.validate(profileData, {
      abortEarly: false,
    });
    if (error) {
      const messages = error.details.map((d) => d.message).join("; ");
      throw new Error(`Dữ liệu không hợp lệ: ${messages}`);
    }

    // Lấy thông tin người dùng hiện tại
    const user = await UserRepository.getUserById(userId);
    if (!user) {
      throw new Error("Người dùng không tồn tại");
    }

    // Cập nhật profile
    const updateData = Object.keys(value).length > 0 ? value : profileData;
    const updated = await UserRepository.updateProfile(userId, updateData);

    if (!updated) {
      throw new Error("Cập nhật profile thất bại");
    }

    // Gửi email xác nhận trong nền để tăng tốc phản hồi, tránh lỗi timeout
    sendProfileUpdateEmail(user.email, value.full_name || user.full_name).catch((mailError) => {
      console.error("  🔴 [Nodemailer] Không thể gửi email thông báo cập nhật profile:", mailError.message);
    });

    // Lấy thông tin người dùng sau khi cập nhật
    const updatedUser = await UserRepository.getUserById(userId);

    return {
      success: true,
      message: "Profile đã được cập nhật thành công",
      data: updatedUser,
    };
  }

  /**
   * Xác thực dữ liệu profile trước khi cập nhật
   */
  validateProfileData(profileData) {
    const schema = Joi.object({
      full_name: Joi.string().min(2).max(255),
      phone: Joi.string()
        .regex(/^[0-9]{10,11}$/)
        .messages({
          "string.pattern.base": "Số điện thoại không hợp lệ (10-11 chữ số)",
        }),
      address: Joi.string().max(500),
      profile_image: Joi.string().allow(null, ''),
    }).min(1);

    const { error, value } = schema.validate(profileData, {
      abortEarly: false,
    });
    if (error) {
      const messages = error.details.map((d) => d.message).join("; ");
      throw new Error(`Dữ liệu không hợp lệ: ${messages}`);
    }

    return value;
  }

  /**
   * Đổi mật khẩu
   */
  async changePassword(userId, oldPassword, newPassword) {
    // Xác thực dữ liệu đầu vào
    if (!oldPassword || !newPassword) {
      throw new Error("Mật khẩu cũ và mật khẩu mới không được để trống");
    }

    // Kiểm tra mật khẩu mới không được trùng với mật khẩu cũ
    if (oldPassword === newPassword) {
      throw new Error("Mật khẩu mới không được trùng với mật khẩu hiện tại");
    }

    // Xác thực độ mạnh của mật khẩu mới
    const strengthValidation = validatePasswordStrength(newPassword);
    if (!strengthValidation.isStrong) {
      const errorMessages = strengthValidation.errors.join("; ");
      throw new Error(`Mật khẩu không đủ mạnh: ${errorMessages}`);
    }

    // Lấy thông tin người dùng
    const user = await UserRepository.getUserById(userId);
    if (!user) {
      throw new Error("Người dùng không tồn tại");
    }

    // Kiểm tra mật khẩu cũ
    const isPasswordValid = await comparePassword(oldPassword, user.password);
    if (!isPasswordValid) {
      throw new Error("Mật khẩu hiện tại không chính xác");
    }

    // Mã hóa mật khẩu mới
    const hashedNewPassword = await hashPassword(newPassword);

    // Cập nhật mật khẩu
    const updated = await UserRepository.updateProfile(userId, {
      password: hashedNewPassword,
    });

    if (!updated) {
      throw new Error("Đổi mật khẩu thất bại");
    }

    return {
      success: true,
      message: "Mật khẩu đã được thay đổi thành công",
    };
  }

  /**
   * Tăng thời gian học tích lũy
   */
  async addStudyTime(userId, duration) {
    if (duration === undefined || duration <= 0) {
      throw new Error("Thời gian học không hợp lệ");
    }
    const success = await UserRepository.addStudyTime(userId, duration);
    if (!success) {
      throw new Error("Cập nhật thời gian học thất bại");
    }
    const user = await UserRepository.getUserById(userId);
    return {
      success: true,
      message: "Cập nhật thời gian học thành công",
      data: user
    };
  }
}

module.exports = new ProfileService();
