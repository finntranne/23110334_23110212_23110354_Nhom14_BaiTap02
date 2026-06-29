const express = require("express");
const router = express.Router();
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const ctrl = require("../controllers/adminController");

const adminGuard = [authenticate, authorize("admin")];

// Get users for coupon scope selector
router.get("/", ...adminGuard, ctrl.getUsers);

// Ban / Unban user
router.put("/:id/ban", ...adminGuard, ctrl.banUser);
router.put("/:id/unban", ...adminGuard, ctrl.unbanUser);

module.exports = router;
