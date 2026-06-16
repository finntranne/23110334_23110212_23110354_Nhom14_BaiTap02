const express = require("express");
const router = express.Router();
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const ctrl = require("../controllers/adminController");

const guard = [authenticate, authorize("admin")];

// Stats
router.get("/stats", ...guard, ctrl.getStats);
router.get("/stats/revenue", ...guard, ctrl.getRevenueChart);
router.get("/stats/cashflow", ...guard, ctrl.getCashflow);
router.get("/stats/new-customers", ...guard, ctrl.getNewCustomersChart);
router.get("/stats/top-products", ...guard, ctrl.getTopProducts);
router.get("/notifications-summary", ...guard, ctrl.getNotificationsSummary);

// Courses
router.get("/courses", ...guard, ctrl.getCourses);
router.post("/courses", ...guard, ctrl.createCourse);
router.put("/courses/:id", ...guard, ctrl.updateCourse);
router.delete("/courses/:id", ...guard, ctrl.deleteCourse);

// Coupons
router.get("/coupons", ...guard, ctrl.getCoupons);
router.post("/coupons", ...guard, ctrl.createCoupon);
router.put("/coupons/:id", ...guard, ctrl.updateCoupon);
router.delete("/coupons/:id", ...guard, ctrl.deleteCoupon);

// Orders
router.get("/orders", ...guard, ctrl.getOrders);
router.put("/orders/:id/status", ...guard, ctrl.updateOrderStatus);
router.put("/orders/:id/cancel-approve", ...guard, ctrl.approveCancelOrder);
router.put("/orders/:id/cancel-reject", ...guard, ctrl.rejectCancelOrder);

// Users (for coupon scope selector)
router.get("/users", ...guard, ctrl.getUsers);

// Chat
router.get("/chat/messages", ...guard, ctrl.getChatMessages);

// Categories
router.get("/categories", ...guard, ctrl.getCategories);
router.post("/categories", ...guard, ctrl.createCategory);
router.put("/categories/:id", ...guard, ctrl.updateCategory);
router.delete("/categories/:id", ...guard, ctrl.deleteCategory);

module.exports = router;
