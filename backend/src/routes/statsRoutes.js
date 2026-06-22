const express = require("express");
const router = express.Router();
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");

// Admin stats
const adminController = require("../controllers/adminController");
const adminGuard = [authenticate, authorize("admin")];

router.get("/admin/dashboard", ...adminGuard, adminController.getStats);
router.get("/admin/revenue", ...adminGuard, adminController.getRevenueChart);
router.get("/admin/cashflow", ...adminGuard, adminController.getCashflow);
router.get("/admin/new-customers", ...adminGuard, adminController.getNewCustomersChart);
router.get("/admin/top-products", ...adminGuard, adminController.getTopProducts);
router.get("/admin/notifications-summary", ...adminGuard, adminController.getNotificationsSummary);

// Teacher stats
const teacherController = require("../controllers/teacherController");
const teacherGuard = [authenticate, authorize("teacher", "admin")];

router.get("/teacher", ...teacherGuard, teacherController.getStats);

module.exports = router;
