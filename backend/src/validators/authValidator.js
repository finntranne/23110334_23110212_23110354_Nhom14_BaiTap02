const { body } = require("express-validator");

const { validatePasswordStrength } = require("../utils/passwordService");

// ======================
// LOGIN VALIDATION
// ======================

exports.loginValidation = [
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email address"),

  body("password").notEmpty().withMessage("Password is required"),
];

// ======================
// REGISTER VALIDATION
// ======================

exports.registerValidation = [
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email"),

  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
];

// ======================
// FORGOT PASSWORD
// ======================

exports.forgotPasswordValidation = [
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email address"),
];

// ======================
// VERIFY OTP
// ======================

exports.verifyOTPValidation = [
  body("userId").notEmpty().withMessage("userId is required"),

  body("otp")
    .notEmpty()
    .withMessage("OTP is required")

    .isLength({ min: 6, max: 6 })
    .withMessage("OTP must be 6 digits"),
];

// ======================
// RESET PASSWORD
// ======================

exports.resetPasswordValidation = [
  body("userId").notEmpty().withMessage("userId is required"),

  body("otp").notEmpty().withMessage("OTP is required"),

  body("newPassword")
    .notEmpty()
    .withMessage("New password is required")

    .custom((value) => {
      const result = validatePasswordStrength(value);

      if (!result.isStrong) {
        throw new Error(result.errors.join(", "));
      }

      return true;
    }),

  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.newPassword) {
      throw new Error("Confirm password does not match");
    }

    return true;
  }),
];
