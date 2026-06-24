const express = require("express");
const router = express.Router();
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const ctrl = require("../controllers/adminController");

const couponController = require("../controllers/couponController");

const adminGuard = [authenticate, authorize("admin")];

router.get("/", ...adminGuard, ctrl.getCoupons);
router.post("/", ...adminGuard, ctrl.createCoupon);
router.put("/:id", ...adminGuard, ctrl.updateCoupon);
router.delete("/:id", ...adminGuard, ctrl.deleteCoupon);

router.post("/apply-coupon", authenticate, couponController.applyCoupon);

module.exports = router;
