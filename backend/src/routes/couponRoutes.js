const express = require("express");
const router = express.Router();
const couponController = require("../controllers/couponController");
const { authenticate } = require("../middlewares/authMiddleware");

// All coupon routes require authentication
router.use(authenticate);

router.post("/apply-coupon", couponController.applyCoupon);

module.exports = router;