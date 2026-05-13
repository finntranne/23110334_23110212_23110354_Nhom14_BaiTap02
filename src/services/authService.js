// services/authService.js

import db from "../models/index";
import bcrypt from "bcryptjs";
import generateOTP from "../utils/generateOTP.js";
import { sendOTPEmail } from "./mailService.js";

const salt = bcrypt.genSaltSync(10);

// ================= HASH PASSWORD =================
const hashUserPassword = async (password) => {
  try {
    return await bcrypt.hash(password, salt);
  } catch (e) {
    throw e;
  }
};

// ================= CHECK EMAIL =================
const checkUserEmail = async (userEmail) => {
  return await db.User.findOne({
    where: { email: userEmail },
    include: [{ model: db.Role }],
  });
};

// ================= REGISTER =================
const handleRegister = async (data) => {
  try {
    if (!data.email || !data.email.includes("@")) {
      return {
        errCode: 1,
        message: "Email không đúng định dạng!",
      };
    }

    let userExists = await db.User.findOne({
      where: { email: data.email },
    });

    if (userExists) {
      return {
        errCode: 2,
        message: "Email này đã được sử dụng. Hãy dùng email khác!",
      };
    }

    let hashedPassword = await hashUserPassword(data.password);

    const newUser = await db.User.create({
      email: data.email,
      password: hashedPassword,
      firstName: data.firstName,
      lastName: data.lastName,
      address: data.address,
      phoneNumber: data.phoneNumber,
      gender: data.gender === "1" ? true : false,
      roleId: 2, // User mặc định
      isVerified: false,
    });

    // Tạo OTP
    const otp = generateOTP();

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await db.OTP.create({
      userId: newUser.id,
      code: otp,
      expiresAt,
    });

    // Gửi mail OTP
    await sendOTPEmail(data.email, otp);

    return {
      errCode: 0,
      message: "Mã OTP đã được gửi đến email của bạn!",
    };
  } catch (error) {
    console.error("Lỗi tại authService:", error);
    throw error;
  }
};

// ================= VERIFY OTP =================
const verifyOTP = async (email, code) => {
  try {
    const user = await db.User.findOne({
      where: { email },
    });

    if (!user) {
      throw new Error("User not found");
    }

    const otpRecord = await db.OTP.findOne({
      where: {
        userId: user.id,
        code,
        isUsed: false,
      },
    });

    if (!otpRecord) {
      throw new Error("Invalid OTP");
    }

    if (new Date() > otpRecord.expiresAt) {
      throw new Error("OTP expired");
    }

    // Verify user
    await db.User.update(
      {
        isVerified: true,
      },
      {
        where: { id: user.id },
      }
    );

    // Đánh dấu OTP đã dùng
    await db.OTP.update(
      {
        isUsed: true,
      },
      {
        where: { id: otpRecord.id },
      }
    );

    return {
      errCode: 0,
      message: "Verify account successfully",
    };
  } catch (error) {
    throw error;
  }
};

// ================= LOGIN =================
const handleUserLogin = async (email, password) => {
  try {
    const user = await checkUserEmail(email);

    if (!user) {
      return {
        errCode: 1,
        message: "Email không tồn tại trong hệ thống",
      };
    }

    // Kiểm tra verify
    if (!user.isVerified) {
      return {
        errCode: 2,
        message: "Tài khoản chưa xác thực OTP",
      };
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return {
        errCode: 3,
        message: "Mật khẩu không chính xác",
      };
    }

    // Lấy role
    const roleName = user.Role
      ? user.Role.name
      : "user";

    return {
      errCode: 0,
      message: "OK",
      user: {
        id: user.id,
        email: user.email,
        role: roleName,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  } catch (error) {
    throw error;
  }
};

export default {
  handleRegister,
  verifyOTP,
  handleUserLogin,
};