// controllers/authController.js
const authService = require("../services/authService");
const { generateToken } = require("../utils/jwt");

let handleRegister = async (req, res) => {
  try {
    // Đợi Service xử lý logic và trả về kết quả
    let result = await authService.handleRegister(req.body);

    // Trả kết quả về cho client (Postman/Trình duyệt)
    return res.status(200).json(result);
  } catch (error) {
    // Nếu Service ném lỗi (throw error), nó sẽ nhảy vào đây
    return res.status(500).json({
      errCode: -1,
      message: "Lỗi hệ thống (Internal Server Error)",
    });
  }
};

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

const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: "Vui lòng nhập đầy đủ email và mật khẩu",
    });
  }

  try {
    const userData = await authService.handleUserLogin(email, password);

    if (userData.errCode !== 0) {
      return res.status(401).json({
        message: userData.message,
      });
    }

    // Tạo token dựa trên dữ liệu thật từ DB
    const token = generateToken(userData.user);

    // Logic điều hướng dựa trên Role trong DB
    let redirectUrl =
      userData.user.role === "admin" ? "/admin/profile" : "/user/profile";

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

const userProfile = (req, res) => {
  res.json({
    message: "Welcome User",
    user: req.user,
  });
};

const adminProfile = (req, res) => {
  res.json({
    message: "Welcome Admin",
    user: req.user,
  });
};

module.exports = {
  handleRegister,
  verifyOTPController,
  login,
  userProfile,
  adminProfile,
};
