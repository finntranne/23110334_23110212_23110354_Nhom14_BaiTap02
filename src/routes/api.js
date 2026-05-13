import express from "express";

import authController from "../controllers/authController.js";

import validate from "../middlewares/validationMiddleware.js";

import authenticate from "../middlewares/authMiddleware.js";
import authorize from "../middlewares/roleMiddleware.js";

import {
  registerValidation,
  loginValidation,
} from "../validations/authValidation.js";

import {
  authLimiter,
  loginLimiter,
} from "../middlewares/rateLimitMiddleware.js";

const router = express.Router();

const initApiRoute = (app) => {
  // ================= AUTH =================

  // Register
  router.post(
    "/register",
    authLimiter,
    registerValidation,
    validate,
    authController.handleRegister
  );

  // Verify OTP
  router.post(
    "/verify-otp",
    authController.verifyOTPController
  );

  // Login
  router.post(
    "/login",
    loginLimiter,
    loginValidation,
    validate,
    authController.login
  );

  // ================= USER PROFILE =================

  router.get(
    "/user/profile",
    authenticate,
    authorize("user"),
    authController.userProfile
  );

  // ================= ADMIN PROFILE =================

  router.get(
    "/admin/profile",
    authenticate,
    authorize("admin"),
    authController.adminProfile
  );

  // Prefix API
  return app.use("/api/auth", router);
};

export default initApiRoute;