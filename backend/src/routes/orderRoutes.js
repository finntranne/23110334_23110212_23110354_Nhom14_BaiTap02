const express = require("express");
const router = express.Router();
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const ctrl = require("../controllers/adminController");

const adminGuard = [authenticate, authorize("admin")];

router.get("/", ...adminGuard, ctrl.getOrders);
router.put("/:id/status", ...adminGuard, ctrl.updateOrderStatus);
router.put("/:id/cancel-approve", ...adminGuard, ctrl.approveCancelOrder);
router.put("/:id/cancel-reject", ...adminGuard, ctrl.rejectCancelOrder);

module.exports = router;
