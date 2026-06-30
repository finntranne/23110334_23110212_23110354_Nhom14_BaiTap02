const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");

const courseController = require("../controllers/courseController");

const { authenticate } = require("../middlewares/authMiddleware");

const authorize = require("../middlewares/roleMiddleware");

const validate = require("../middlewares/validationMiddleware");

const { loginValidation } = require("../validators/authValidator");

const { registerValidation } = require("../validators/authValidator");

const { authLimiter } = require("../middlewares/rateLimitMiddleware");

const couponController = require("../controllers/couponController");

// REGISTER
router.post(
  "/register",
  registerValidation,
  validate,
  authLimiter,
  authController.handleRegister,
);

// VERIFY OTP
router.post(
  "/verify-signup-otp",
  validate,
  authLimiter,
  authController.verifyOTPController,
);

// RESEND OTP
router.post(
  "/resend-signup-otp",
  authLimiter,
  authController.handleResendSignUpOTP,
);

// LOGIN
router.post(
  "/login",
  authLimiter,
  ...loginValidation,
  validate,
  authController.login,
);

// GOOGLE LOGIN
router.post(
  "/google-login",
  authLimiter,
  authController.googleLogin,
);

// USER
router.get(
  "/user/profile",
  authenticate,
  authorize("user"),
  authController.userProfile,
);

// ADMIN
router.get(
  "/admin/profile",
  authenticate,
  authorize("admin"),
  authController.adminProfile,
);

router.post("/forgot-password", authController.sendPasswordResetOTP);

router.post(
  "/verify-reset-password-otp",
  authController.verifyPasswordResetOTP,
);

router.post("/reset-password", authController.resetPasswordWithOTP);

const homeController = require("../controllers/homeController");
// HOME
router.get("/home-data", homeController.getHomePageData);
router.get("/courses", courseController.getCourses);
router.get("/categories", courseController.getCategories);
router.get("/featured-courses", homeController.getFeaturedCourses);

// CART
router.use("/cart", require("./cartRoutes"));

// PAYMENT
router.use("/payment", require("./paymentRoutes"));

// BLOGS
router.use("/blogs", require("./blogRoutes"));

router.get("/my-courses", authenticate, require("../controllers/enrollmentController").getMyEnrollments);
router.put("/my-courses/:courseId/progress", authenticate, require("../controllers/enrollmentController").updateProgress);
router.post("/my-courses/:courseId/lessons/:lessonId/submit-quiz", authenticate, require("../controllers/enrollmentController").submitQuiz);

router.use("/notifications", require("./notificationRoutes"));

// REVIEWS
router.use("/review", require("./reviewRouters"));

// COUPON
router.use("/coupon", require("./couponRoutes"));

// TEACHER
router.use("/teacher", require("./teacherRoutes"));

module.exports = router;
