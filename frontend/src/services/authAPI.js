import api from "./api";

export const authAPI = {
  // LOGIN
  login: (email, password) => {
    return api.post("/login", {
      email,
      password,
    });
  },

  // REGISTER
  register: (
    email,
    password,
    confirmPassword,
    fullName
  ) => {
    return api.post("/register", {
      email,
      password,
      confirmPassword,
      fullName,
    });
  },

  // FORGOT PASSWORD
  sendPasswordResetOTP: (email) => {
    return api.post("/forgot-password", {
      email,
    });
  },

  verifyPasswordResetOTP: (
    userId,
    otp
  ) => {
    return api.post("/verify-otp", {
      userId,
      otp,
    });
  },

  resetPasswordWithOTP: (
    userId,
    otp,
    newPassword,
    confirmPassword
  ) => {
    return api.post("/reset-password", {
      userId,
      otp,
      newPassword,
      confirmPassword,
    });
  },
};

export default authAPI;