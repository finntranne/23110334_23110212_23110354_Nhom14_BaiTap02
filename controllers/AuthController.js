const AuthService = require('../services/AuthService');

class AuthController {
  /**
   * Gửi OTP cho đặt lại mật khẩu
   * POST /api/auth/forgot-password
   */
  async sendPasswordResetOTP(req, res, next) {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({
          success: false,
          message: 'Email là bắt buộc'
        });
      }

      const result = await AuthService.sendPasswordResetOTP(email);
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Xác minh OTP
   * POST /api/auth/verify-otp
   */
  async verifyPasswordResetOTP(req, res, next) {
    try {
      const { userId, otp } = req.body;

      if (!userId || !otp) {
        return res.status(400).json({
          success: false,
          message: 'userId và otp là bắt buộc'
        });
      }

      const result = await AuthService.verifyPasswordResetOTP(userId, otp);
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Đặt lại mật khẩu với OTP
   * POST /api/auth/reset-password
   */
  async resetPasswordWithOTP(req, res, next) {
    try {
      const { userId, otp, newPassword, confirmPassword } = req.body;

      // Xác thực dữ liệu
      if (!userId || !otp || !newPassword || !confirmPassword) {
        return res.status(400).json({
          success: false,
          message: 'userId, otp, newPassword và confirmPassword là bắt buộc'
        });
      }

      if (newPassword !== confirmPassword) {
        return res.status(400).json({
          success: false,
          message: 'Mật khẩu không khớp'
        });
      }

      const result = await AuthService.resetPasswordWithOTP(userId, otp, newPassword);
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Đăng nhập
   * POST /api/auth/login
   */
  async login(req, res, next) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email và mật khẩu là bắt buộc'
        });
      }

      const result = await AuthService.login(email, password);
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Đăng ký tài khoản mới
   * POST /api/auth/register
   */
  async register(req, res, next) {
    try {
      const { email, password, confirmPassword, fullName } = req.body;

      // Xác thực dữ liệu
      if (!email || !password || !confirmPassword || !fullName) {
        return res.status(400).json({
          success: false,
          message: 'Email, mật khẩu, xác nhận mật khẩu và tên là bắt buộc'
        });
      }

      const result = await AuthService.register(email, password, confirmPassword, fullName);
      return res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AuthController();
