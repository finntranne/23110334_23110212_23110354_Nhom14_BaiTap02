const express = require("express");
const router = express.Router();
const { authenticate } = require("../middlewares/authMiddleware");
const authorize = require("../middlewares/roleMiddleware");
const ctrl = require("../controllers/adminController");

const adminGuard = [authenticate, authorize("admin")];

// Admin endpoints
router.post("/", ...adminGuard, ctrl.createCategory);
router.put("/:id", ...adminGuard, ctrl.updateCategory);
router.delete("/:id", ...adminGuard, ctrl.deleteCategory);

// Public/Teacher endpoints
const teacherController = require("../controllers/teacherController");
router.get("/", teacherController.getCategories);

module.exports = router;
