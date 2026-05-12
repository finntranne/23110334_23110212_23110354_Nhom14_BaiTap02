import api from './api';

// Forgot Password APIs
export const authAPI = {
  /**
   * Gửi OTP để reset mật khẩu
   */
  sendPasswordResetOTP: (email) => {
    return api.post('/auth/forgot-password', { email });
  },

  /**
   * Xác minh OTP
   */
  verifyPasswordResetOTP: (userId, otp) => {
    return api.post('/auth/verify-otp', { userId, otp });
  },

  /**
   * Reset mật khẩu với OTP
   */
  resetPasswordWithOTP: (userId, otp, newPassword, confirmPassword) => {
    return api.post('/auth/reset-password', {
      userId,
      otp,
      newPassword,
      confirmPassword
    });
  },

  /**
   * Đăng nhập
   */
  login: (email, password) => {
    return api.post('/auth/login', { email, password });
  },

  /**
   * Đăng ký
   */
  register: (email, password, confirmPassword, fullName) => {
    return api.post('/auth/register', {
      email,
      password,
      confirmPassword,
      fullName
    });
  }
};

export default authAPI;
