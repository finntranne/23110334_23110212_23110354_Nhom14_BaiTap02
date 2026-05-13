// controllers/authController.js

import authService from "../services/authService";
import { generateToken } from "../utils/jwt";

// ================= REGISTER =================
let handleRegister = async (req, res) => {
  try {
    let result = await authService.handleRegister(req.body);

    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({
      errCode: -1,
      message: "Lỗi hệ thống (Internal Server Error)",
    });
  }
};

// ================= VERIFY OTP =================
let verifyOTPController = async (req, res) => {
  try {
    const { email, code } = req.body;

    const result = await authService.verifyOTP(email, code);

    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({
      errCode: -1,
      message: error.message || "Lỗi xác thực OTP",
    });
  }
};

// ================= LOGIN =================
let login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: "Vui lòng nhập đầy đủ email và mật khẩu",
    });
  }

  try {
    const userData = await authService.handleUserLogin(
      email,
      password
    );

    if (userData.errCode !== 0) {
      return res.status(401).json({
        message: userData.message,
      });
    }

    // Tạo JWT Token
    const token = generateToken(userData.user);

    // Điều hướng theo role
    let redirectUrl =
      userData.user.role === "admin"
        ? "/admin/profile"
        : "/user/profile";

    return res.status(200).json({
      message: "Đăng nhập thành công",
      token,
      user: userData.user,
      redirectUrl,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Lỗi máy chủ nội bộ",
    });
  }
};

// ================= USER PROFILE =================
let userProfile = (req, res) => {
  return res.json({
    message: "Welcome User",
    user: req.user,
  });
};

// ================= ADMIN PROFILE =================
let adminProfile = (req, res) => {
  return res.json({
    message: "Welcome Admin",
    user: req.user,
  });
};

export default {
  handleRegister,
  verifyOTPController,
  login,
  userProfile,
  adminProfile,
};