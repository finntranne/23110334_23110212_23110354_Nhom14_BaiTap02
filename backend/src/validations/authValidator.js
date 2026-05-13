const { validatePasswordStrength } = require('../utils/passwordService');
const ERROR_MESSAGES = require('../constants/errorMessages');

/**
 * Auth Validators
 */
class AuthValidator {
  /**
   * Validate login data
   */
  static validateLogin(data) {
    const errors = [];

    if (!data.email || data.email.trim() === '') {
      errors.push(ERROR_MESSAGES.EMAIL_REQUIRED);
    } else if (!this.isValidEmail(data.email)) {
      errors.push('Email không hợp lệ');
    }

    if (!data.password || data.password.trim() === '') {
      errors.push(ERROR_MESSAGES.PASSWORD_REQUIRED);
    }

    return {
      isValid: errors.length === 0,
      errors: errors
    };
  }

  /**
   * Validate register data
   */
  static validateRegister(data) {
    const errors = [];

    if (!data.email || data.email.trim() === '') {
      errors.push(ERROR_MESSAGES.EMAIL_REQUIRED);
    } else if (!this.isValidEmail(data.email)) {
      errors.push('Email không hợp lệ');
    }

    if (!data.password || data.password.trim() === '') {
      errors.push(ERROR_MESSAGES.PASSWORD_REQUIRED);
    } else {
      const strengthCheck = validatePasswordStrength(data.password);
      if (!strengthCheck.isStrong) {
        errors.push(...strengthCheck.errors);
      }
    }

    if (!data.confirmPassword || data.confirmPassword.trim() === '') {
      errors.push('Xác nhận mật khẩu là bắt buộc');
    } else if (data.password !== data.confirmPassword) {
      errors.push(ERROR_MESSAGES.PASSWORD_MISMATCH);
    }

    if (!data.full_name || data.full_name.trim().length < 2) {
      errors.push(ERROR_MESSAGES.NAME_MIN_LENGTH);
    }

    return {
      isValid: errors.length === 0,
      errors: errors
    };
  }

  /**
   * Validate email format
   */
  static isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

module.exports = AuthValidator;
