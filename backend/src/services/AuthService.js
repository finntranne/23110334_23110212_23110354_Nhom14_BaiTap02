const UserRepository = require('../repositories/UserRepository');
const { generateOTP, hashPassword, comparePassword, validatePasswordStrength } = require('../utils/passwordService');
const { generateToken, generateRefreshToken } = require('../utils/jwtService');
const { sendOTPEmail, sendProfileUpdateEmail } = require('../utils/emailService');

class AuthService {
  /**
   * Gửi OTP để đặt lại mật khẩu
   */
  async sendPasswordResetOTP(email) {
    // Kiểm tra người dùng có tồn tại không
    const user = await UserRepository.getUserByEmail(email);
    if (!user) {
      throw new Error('Email không tồn tại trong hệ thống');
    }

    // Tạo và lưu OTP
    const otp = generateOTP();
    await UserRepository.saveOTP(user.id, otp);

    // Gửi OTP qua email
    await sendOTPEmail(email, otp);

    return {
      success: true,
      message: 'OTP đã được gửi vào email của bạn',
      userId: user.id
    };
  }

  /**
   * Xác minh OTP
   */
  async verifyPasswordResetOTP(userId, otp) {
    const otpRecord = await UserRepository.verifyOTP(userId, otp);
    
    if (!otpRecord) {
      throw new Error('OTP không hợp lệ hoặc hết hạn');
    }

    return {
      success: true,
      message: 'OTP hợp lệ'
    };
  }

  /**
   * Đặt lại mật khẩu với OTP
   */
  async resetPasswordWithOTP(userId, otp, newPassword) {
    // Xác minh OTP
    const otpRecord = await UserRepository.verifyOTP(userId, otp);
    if (!otpRecord) {
      throw new Error('OTP không hợp lệ hoặc hết hạn');
    }

    // Kiểm tra độ mạnh mật khẩu
    const strengthCheck = validatePasswordStrength(newPassword);
    if (!strengthCheck.isStrong) {
      throw new Error(`Mật khẩu không đủ mạnh: ${strengthCheck.errors.join(', ')}`);
    }

    // Mã hóa mật khẩu mới
    const hashedPassword = await hashPassword(newPassword);

    // Cập nhật mật khẩu
    await UserRepository.updatePassword(userId, hashedPassword);

    // Xóa OTP đã sử dụng
    await UserRepository.deleteOTP(userId);

    return {
      success: true,
      message: 'Mật khẩu đã được đặt lại thành công'
    };
  }

  /**
   * Đăng nhập
   */
  async login(email, password) {
    // Kiểm tra người dùng
    const user = await UserRepository.getUserByEmail(email);
    if (!user) {
      throw new Error('Email hoặc mật khẩu không chính xác');
    }

    // Kiểm tra mật khẩu
    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      throw new Error('Email hoặc mật khẩu không chính xác');
    }

    // Tạo token
    const token = generateToken({ id: user.id, email: user.email });
    const refreshToken = generateRefreshToken({ id: user.id });

    return {
      success: true,
      message: 'Đăng nhập thành công',
      token,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name
      }
    };
  }

  /**
   * Đăng ký tài khoản mới
   */
  async register(email, password, confirmPassword, fullName) {
    // Kiểm tra mật khẩu khớp
    if (password !== confirmPassword) {
      throw new Error('Mật khẩu không khớp');
    }

    // Kiểm tra độ mạnh mật khẩu
    const strengthCheck = validatePasswordStrength(password);
    if (!strengthCheck.isStrong) {
      throw new Error(`Mật khẩu không đủ mạnh: ${strengthCheck.errors.join(', ')}`);
    }

    // Kiểm tra email đã tồn tại
    const existingUser = await UserRepository.getUserByEmail(email);
    if (existingUser) {
      throw new Error('Email đã được đăng ký');
    }

    // Kiểm tra tên người dùng
    if (!fullName || fullName.trim().length < 2) {
      throw new Error('Tên phải có ít nhất 2 ký tự');
    }

    // Mã hóa mật khẩu
    const hashedPassword = await hashPassword(password);

    // Tạo người dùng mới
    const userId = await UserRepository.createUser({
      email,
      password: hashedPassword,
      full_name: fullName.trim()
    });

    // Tạo token
    const token = generateToken({ id: userId, email });
    const refreshToken = generateRefreshToken({ id: userId });

    return {
      success: true,
      message: 'Đăng ký thành công',
      token,
      refreshToken,
      user: {
        id: userId,
        email,
        full_name: fullName
      }
    };
  }
}

module.exports = new AuthService();
