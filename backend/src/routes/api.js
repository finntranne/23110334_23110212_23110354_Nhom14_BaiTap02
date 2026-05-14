const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");

const authenticate = require("../middlewares/authMiddleware");

const authorize = require("../middlewares/roleMiddleware");

const validate = require("../middlewares/validationMiddleware");

const {
    loginValidation
} = require("../validations/authValidation");

const {
    loginLimiter
} = require("../middlewares/rateLimitMiddleware");

router.post(
    "/login",
    loginLimiter,
    loginValidation,
    validate,
    authController.login
);

router.get(
    "/user/profile",
    authenticate,
    authorize("user"),
    authController.userProfile
);

router.get(
    "/admin/profile",
    authenticate,
    authorize("admin"),
    authController.adminProfile
);

module.exports = router;