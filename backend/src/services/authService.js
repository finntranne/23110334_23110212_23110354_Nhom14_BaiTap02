// services/authService.js
const db = require("../models"); // Đường dẫn đến file index.js trong thư mục models

const UserRepository = require("../repositories/UserRepository");
const {
  generateOTP,
  hashPassword,
  comparePassword,
  validatePasswordStrength,
} = require("../utils/passwordService");
const { generateToken, generateRefreshToken } = require("../utils/jwtService");
const {
  sendOTPEmail,
  sendProfileUpdateEmail,
  sendOTPEmail_SignUp,
} = require("./emailService");

const handleRegister = async (data) => {
  try {
    if (!data.email || !data.email.includes("@")) {
      return {
        errCode: 1,
        message: "Email không đúng định dạng!",
      };
    }

    let userExists = await db.User.findOne({
      email: data.email,
    });

    if (userExists) {
      return {
        errCode: 2,
        message: "Email này đã được sử dụng. Hãy dùng email khác!",
      };
    }

    let hashedPassword = await hashPassword(data.password);

    const userRole = await db.Role.findOne({ name: "User" });
    const newUser = await db.User.create({
      email: data.email,
      password: hashedPassword,
      fullName: data.fullName,
      address: data.address,
      phoneNumber: data.phoneNumber,
      gender: data.gender === "1" ? true : false,
      roleId: userRole ? userRole._id : null,
      isVerified: false,
    });

    const otp = generateOTP();

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await db.OTP.create({
      userId: newUser._id,
      code: otp,
      expiresAt: expiresAt,
    });

    // Gửi email xác thực trong nền để tăng tốc phản hồi đăng ký, tránh lỗi timeout
    sendOTPEmail_SignUp(data.email, otp).catch((mailError) => {
      console.error("  🔴 [Nodemailer] Không thể gửi email đăng ký:", mailError.message);
    });

    return {
      errCode: 0,
      message: "Mã OTP đã được gửi đến email của bạn!",
    };
  } catch (error) {
    console.error("Lỗi tại authService:", error);
    throw error;
  }
};

const verifyOTP = async (email, code) => {
  try {
    if (!email || !email.includes("@")) {
      return {
        errCode: 1,
        message: "Email không đúng định dạng!",
      };
    }

    if (!code) {
      return {
        errCode: 2,
        message: "Vui lòng nhập mã OTP!",
      };
    }

    const user = await db.User.findOne({
      email,
    });

    if (!user) {
      return {
        errCode: 3,
        message: "Email không tồn tại!",
      };
    }

    const otpRecord = await db.OTP.findOne({
      userId: user.id,
      code,
    });

    if (!otpRecord) {
      return {
        errCode: 4,
        message: "Mã OTP không chính xác!",
      };
    }

    if (otpRecord.isUsed) {
      return {
        errCode: 5,
        message: "Mã OTP đã được sử dụng!",
      };
    }

    if (new Date() > otpRecord.expiresAt) {
      return {
        errCode: 6,
        message: "Mã OTP đã hết hạn!",
      };
    }

    await db.User.updateOne(
      { _id: user._id },
      { $set: { isVerified: true } }
    );

    await db.OTP.updateOne(
      { _id: otpRecord._id },
      { $set: { isUsed: true } }
    );

    return {
      errCode: 0,
      message: "Xác thực tài khoản thành công!",
    };
  } catch (error) {
    console.error("Lỗi tại verifyOTP:", error);
    throw error;
  }
};

const checkUserEmail = async (userEmail) => {
  try {
    const user = await db.User.findOne({ email: userEmail }).lean();
    if (user) {
      const role = await db.Role.findById(user.roleId).lean();
      user.Role = role;
    }
    return user;
  } catch (error) {
    console.error("checkUserEmail error:", error);
    throw error;
  }
};

const handleUserLogin = async (email, password) => {
  try {
    const user = await checkUserEmail(email);

    if (!user) {
      return {
        errCode: 1,
        message: "Email không tồn tại trong hệ thống",
      };
    }

    if (!user.password) {
      return {
        errCode: 3,
        message: "Dữ liệu người dùng không hợp lệ",
      };
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return {
        errCode: 2,
        message: "Mật khẩu không chính xác",
      };
    }
    let roleName;

    if (user.Role) {
      roleName = user.Role.name;
    } else {
      roleName = "user";
    }

    if (!user.isVerified) {
      return {
        errCode: 7,
        message: "Tài khoản chưa được xác thực",
      };
    }

    return {
      errCode: 0,
      message: "OK",
      user: {
        id: user._id.toString(),
        email: user.email,
        role: roleName,
        fullName: user.fullName,
      },
    };
  } catch (error) {
    console.error("handleUserLogin error:", error);
    throw new Error("Lỗi xác thực: " + (error.message || "Không xác định được lỗi"));
  }
};

const sendPasswordResetOTP = async (email) => {
  // Kiểm tra người dùng có tồn tại không
  const user = await UserRepository.getUserByEmail(email);
  if (!user) {
    throw new Error("Email không tồn tại trong hệ thống");
  }

  // Tạo và lưu OTP
  const otp = generateOTP();
  await UserRepository.saveOTP(user.id, otp);

  // Gửi OTP qua email trong nền để tăng tốc phản hồi, tránh lỗi timeout
  sendOTPEmail(email, otp).catch((error) => {
    console.error("🔴 Lỗi gửi email đặt lại mật khẩu:", error);
  });

  return {
    success: true,
    message: "OTP đã được gửi vào email của bạn",
    userId: user.id,
  };
};

/**
 * Xác minh OTP
 */
const verifyPasswordResetOTP = async (userId, otp) => {
  const otpRecord = await UserRepository.verifyOTP(userId, otp);

  if (!otpRecord) {
    throw new Error("OTP không hợp lệ hoặc hết hạn");
  }

  return {
    success: true,
    message: "OTP hợp lệ",
  };
};

/**
 * Đặt lại mật khẩu với OTP
 */
const resetPasswordWithOTP = async (userId, otp, newPassword) => {
  // Xác minh OTP
  const otpRecord = await UserRepository.verifyOTP(userId, otp);
  if (!otpRecord) {
    throw new Error("OTP không hợp lệ hoặc hết hạn");
  }

  // Kiểm tra độ mạnh mật khẩu
  const strengthCheck = validatePasswordStrength(newPassword);
  if (!strengthCheck.isStrong) {
    throw new Error(
      `Mật khẩu không đủ mạnh: ${strengthCheck.errors.join(", ")}`,
    );
  }

  // Mã hóa mật khẩu mới
  const hashedPassword = await hashPassword(newPassword);

  // Cập nhật mật khẩu
  await UserRepository.updatePassword(userId, hashedPassword);

  // Xóa OTP đã sử dụng
  await UserRepository.deleteOTP(userId);

  return {
    success: true,
    message: "Mật khẩu đã được đặt lại thành công",
  };
};

module.exports = {
  handleUserLogin,
  handleRegister,
  verifyOTP,
  sendPasswordResetOTP,
  verifyPasswordResetOTP,
  resetPasswordWithOTP,
};
