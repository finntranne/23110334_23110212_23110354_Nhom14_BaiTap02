// services/authService.js
const { OAuth2Client } = require("google-auth-library");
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
        message: "Invalid email address format!",
      };
    }

    let userExists = await db.User.findOne({
      email: data.email,
    });

    if (userExists) {
      return {
        errCode: 2,
        message: "This email is already in use. Please use another email!",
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
      message: "OTP code has been sent to your email!",
      expiresAt: expiresAt,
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
        message: "Invalid email address format!",
      };
    }

    if (!code) {
      return {
        errCode: 2,
        message: "Please enter the OTP code!",
      };
    }

    const user = await db.User.findOne({
      email,
    });

    if (!user) {
      return {
        errCode: 3,
        message: "Email does not exist!",
      };
    }

    const otpRecord = await db.OTP.findOne({
      userId: user.id,
      code,
    });

    if (!otpRecord) {
      return {
        errCode: 4,
        message: "Incorrect OTP code!",
      };
    }

    if (otpRecord.isUsed) {
      return {
        errCode: 5,
        message: "OTP code has been used!",
      };
    }

    if (new Date() > otpRecord.expiresAt) {
      return {
        errCode: 6,
        message: "OTP code has expired!",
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
      message: "Account verified successfully!",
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
        message: "Email does not exist in the system",
      };
    }

    if (user.isBanned) {
      return {
        errCode: 8,
        message: "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.",
      };
    }

    if (!user.password) {
      return {
        errCode: 3,
        message: "Invalid user data",
      };
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return {
        errCode: 2,
        message: "Incorrect password",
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
        message: "Account has not been verified",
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
        image: user.image || null,
      },
    };
  } catch (error) {
    console.error("handleUserLogin error:", error);
    throw new Error("Authentication error: " + (error.message || "Unknown error"));
  }
};

const sendPasswordResetOTP = async (email) => {
  // Kiểm tra người dùng có tồn tại không
  const user = await UserRepository.getUserByEmail(email);
  if (!user) {
    throw new Error("Email does not exist in the system");
  }

  // Tạo và lưu OTP
  const otp = generateOTP();
  const expiresAt = await UserRepository.saveOTP(user.id, otp);

  // Gửi OTP qua email trong nền để tăng tốc phản hồi, tránh lỗi timeout
  sendOTPEmail(email, otp).catch((error) => {
    console.error("🔴 Lỗi gửi email đặt lại mật khẩu:", error);
  });

  return {
    success: true,
    message: "OTP has been sent to your email",
    userId: user.id,
    expiresAt: expiresAt,
  };
};

/**
 * Xác minh OTP
 */
const verifyPasswordResetOTP = async (userId, otp) => {
  const otpRecord = await UserRepository.verifyOTP(userId, otp);

  if (!otpRecord) {
    throw new Error("Invalid or expired OTP");
  }

  return {
    success: true,
    message: "Valid OTP",
  };
};

/**
 * Đặt lại mật khẩu với OTP
 */
const resetPasswordWithOTP = async (userId, otp, newPassword) => {
  // Xác minh OTP
  const otpRecord = await UserRepository.verifyOTP(userId, otp);
  if (!otpRecord) {
    throw new Error("Invalid or expired OTP");
  }

  // Kiểm tra độ mạnh mật khẩu
  const strengthCheck = validatePasswordStrength(newPassword);
  if (!strengthCheck.isStrong) {
    throw new Error(
      `Password is not strong enough: ${strengthCheck.errors.join(", ")}`,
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
    message: "Password has been reset successfully",
  };
};

const handleResendSignUpOTP = async (email) => {
  try {
    if (!email || !email.includes("@")) {
      return {
        errCode: 1,
        message: "Invalid email address format!",
      };
    }

    const user = await db.User.findOne({ email });
    if (!user) {
      return {
        errCode: 2,
        message: "Email does not exist in the system!",
      };
    }

    if (user.isVerified) {
      return {
        errCode: 3,
        message: "Account has been verified!",
      };
    }

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    // Delete old registration OTP for this user
    await db.OTP.deleteMany({ userId: user._id, type: "register" });

    await db.OTP.create({
      userId: user._id,
      code: otp,
      expiresAt: expiresAt,
      type: "register",
    });

    sendOTPEmail_SignUp(email, otp).catch((mailError) => {
      console.error("  🔴 [Nodemailer] Không thể gửi email đăng ký:", mailError.message);
    });

    return {
      errCode: 0,
      message: "New OTP code has been sent to your email!",
      expiresAt: expiresAt,
    };
  } catch (error) {
    console.error("Lỗi tại handleResendSignUpOTP:", error);
    throw error;
  }
};

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const handleGoogleLogin = async (idToken) => {
  try {
    if (!idToken) {
      return {
        errCode: 1,
        message: "ID Token is required",
      };
    }

    const ticket = await client.verifyIdToken({
      idToken: idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;

    if (!email) {
      return {
        errCode: 2,
        message: "Email not provided by Google",
      };
    }

    // 1. Check if user already exists by googleId
    let user = await db.User.findOne({ googleId });

    if (!user) {
      // 2. Check if user already exists by email
      user = await db.User.findOne({ email });

      if (user) {
        // Link googleId to existing user
        user.googleId = googleId;
        if (!user.image) {
          user.image = picture;
        }
        user.isVerified = true;
        await user.save();
      } else {
        // 3. Create a new user
        const userRole = await db.Role.findOne({ name: "User" });
        user = await db.User.create({
          email: email,
          fullName: name,
          image: picture || null,
          googleId: googleId,
          isVerified: true,
          roleId: userRole ? userRole._id : null,
        });
      }
    }

    if (user.isBanned) {
      return {
        errCode: 8,
        message: "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.",
      };
    }

    // Find user's role name to return
    let roleName = "user";
    if (user.roleId) {
      const role = await db.Role.findById(user.roleId).lean();
      if (role) {
        roleName = role.name;
      }
    }

    return {
      errCode: 0,
      message: "OK",
      user: {
        id: user._id.toString(),
        email: user.email,
        role: roleName,
        fullName: user.fullName,
        image: user.image || null,
      },
    };
  } catch (error) {
    console.error("handleGoogleLogin error:", error);
    return {
      errCode: -1,
      message: "Google authentication failed: " + (error.message || "Unknown error"),
    };
  }
};

module.exports = {
  handleUserLogin,
  handleRegister,
  verifyOTP,
  sendPasswordResetOTP,
  verifyPasswordResetOTP,
  resetPasswordWithOTP,
  handleResendSignUpOTP,
  handleGoogleLogin,
};
