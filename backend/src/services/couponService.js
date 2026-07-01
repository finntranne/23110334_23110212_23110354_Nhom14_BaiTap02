const Joi = require("joi");
const CouponRepository = require("../repositories/CouponRepository");

const couponValidationSchema = Joi.object({
  code: Joi.string().trim().uppercase().min(3).max(30).required().messages({
    "string.empty": "Mã giảm giá không được để trống",
    "string.min": "Mã giảm giá phải có ít nhất 3 ký tự",
    "string.max": "Mã giảm giá không được quá 30 ký tự",
    "any.required": "Mã giảm giá là bắt buộc"
  }),
  type: Joi.string().valid("percent", "fixed").required().messages({
    "any.only": "Loại giảm giá phải là 'percent' hoặc 'fixed'",
    "any.required": "Loại giảm giá là bắt buộc"
  }),
  value: Joi.number().min(0).required().messages({
    "number.min": "Giá trị giảm giá phải lớn hơn hoặc bằng 0",
    "any.required": "Giá trị giảm giá là bắt buộc"
  }),
  minOrderAmount: Joi.number().min(0).default(0).messages({
    "number.min": "Giá trị đơn hàng tối thiểu phải lớn hơn hoặc bằng 0"
  }),
  maxUsage: Joi.number().integer().min(1).allow(null).default(null).messages({
    "number.min": "Số lần sử dụng tối đa phải lớn hơn hoặc bằng 1"
  }),
  expiresAt: Joi.date().greater("now").allow(null).default(null).messages({
    "date.greater": "Ngày hết hạn phải lớn hơn thời điểm hiện tại"
  }),
  isActive: Joi.boolean().default(true),
  
  // New Admin fields:
  applicableType: Joi.string().valid("all", "course", "category", "teacher").default("all"),
  courseIds: Joi.array().items(Joi.string()).default([]),
  categoryIds: Joi.array().items(Joi.string()).default([]),
  teacherIds: Joi.array().items(Joi.string()).default([]),

  // User scope fields:
  scope: Joi.string().valid("all", "specific").default("all"),
  userIds: Joi.array().items(Joi.string()).default([])
});

class CouponService {
  /**
   * Validate coupon data
   * @param {object} data - Coupon fields
   */
  validateCouponData(data) {
    const { error, value } = couponValidationSchema.validate(data, {
      abortEarly: false,
      allowUnknown: true
    });
    if (error) {
      const messages = error.details.map((d) => d.message).join("; ");
      throw new Error(messages);
    }
    if (value.type === "percent" && value.value > 100) {
      throw new Error("Giá trị phần trăm giảm giá không được vượt quá 100%");
    }
    return value;
  }

  /**
   * Get all coupons, optionally filtered by creator ID (for teachers)
   * @param {string|null} creatorId - Filter by creator if provided
   */
  async getCoupons(creatorId = null) {
    const filter = creatorId ? { createdBy: creatorId } : {};
    return await CouponRepository.getCoupons(filter);
  }

  /**
   * Get a single coupon by ID
   * @param {string} couponId - Coupon ID
   */
  async getCouponById(couponId) {
    const coupon = await CouponRepository.getCouponById(couponId);
    if (!coupon) {
      throw new Error("Không tìm thấy mã giảm giá");
    }
    return coupon;
  }

  /**
   * Create a new coupon
   * @param {object} couponData - Coupon attributes
   * @param {string} creatorId - User ID of creator
   */
  async createCoupon(couponData, creatorId) {
    const cleanIdArray = (arr) => {
      if (!arr) return [];
      return arr.map(x => {
        if (!x) return "";
        if (typeof x === "object") {
          return (x._id || x).toString();
        }
        return x.toString();
      }).filter(Boolean);
    };

    const cleanedData = {
      ...couponData,
      courseIds: cleanIdArray(couponData.courseIds),
      categoryIds: cleanIdArray(couponData.categoryIds),
      teacherIds: cleanIdArray(couponData.teacherIds),
      userIds: cleanIdArray(couponData.userIds)
    };

    const validatedData = this.validateCouponData(cleanedData);
    
    // Check if coupon code already exists
    const existing = await CouponRepository.getCouponByCode(validatedData.code);
    if (existing) {
      throw new Error("Mã giảm giá này đã tồn tại");
    }

    const dataToSave = {
      ...validatedData,
      applicableType: cleanedData.applicableType || "all",
      courseIds: cleanedData.applicableType === "course" ? cleanedData.courseIds : [],
      categoryIds: cleanedData.applicableType === "category" ? cleanedData.categoryIds : [],
      teacherIds: cleanedData.applicableType === "teacher" ? cleanedData.teacherIds : [],
      scope: validatedData.scope || "all",
      userIds: validatedData.scope === "specific" ? cleanedData.userIds : [],
      createdBy: creatorId
    };

    return await CouponRepository.createCoupon(dataToSave);
  }

  /**
   * Update an existing coupon
   * @param {string} couponId - Coupon ID
   * @param {object} couponData - Fields to update
   * @param {string|null} creatorId - Creator ID (if verification required)
   */
  async updateCoupon(couponId, couponData, creatorId = null) {
    const existing = await CouponRepository.getCouponById(couponId);
    if (!existing) {
      throw new Error("Không tìm thấy mã giảm giá");
    }

    // Authorization check
    if (creatorId) {
      const ownerId = existing.createdBy?._id ? existing.createdBy._id.toString() : existing.createdBy?.toString();
      if (ownerId !== creatorId.toString()) {
        throw new Error("Bạn không có quyền chỉnh sửa mã giảm giá này");
      }
    }

    const cleanIdArray = (arr) => {
      if (!arr) return [];
      return arr.map(x => {
        if (!x) return "";
        if (typeof x === "object") {
          return (x._id || x).toString();
        }
        return x.toString();
      }).filter(Boolean);
    };

    // Clean merged data arrays to plain string arrays for Joi validation
    const mergedData = {
      ...existing,
      ...couponData,
      courseIds: cleanIdArray(couponData.courseIds !== undefined ? couponData.courseIds : existing.courseIds),
      categoryIds: cleanIdArray(couponData.categoryIds !== undefined ? couponData.categoryIds : existing.categoryIds),
      teacherIds: cleanIdArray(couponData.teacherIds !== undefined ? couponData.teacherIds : existing.teacherIds),
      userIds: cleanIdArray(couponData.userIds !== undefined ? couponData.userIds : existing.userIds)
    };
    const validatedData = this.validateCouponData(mergedData);

    // Code uniqueness check if changed
    if (couponData.code && couponData.code.toUpperCase().trim() !== existing.code) {
      const duplicate = await CouponRepository.getCouponByCode(couponData.code);
      if (duplicate && duplicate._id.toString() !== couponId) {
        throw new Error("Mã giảm giá này đã tồn tại");
      }
    }

    // Pick only fields that can be updated to prevent overwriting metadata/createdBy
    const resolvedApplicableType = couponData.applicableType !== undefined ? couponData.applicableType : (existing.applicableType || "all");
    const resolvedCourseIds = resolvedApplicableType === "course"
      ? cleanIdArray(couponData.courseIds !== undefined ? couponData.courseIds : existing.courseIds)
      : [];
    const resolvedCategoryIds = resolvedApplicableType === "category"
      ? cleanIdArray(couponData.categoryIds !== undefined ? couponData.categoryIds : existing.categoryIds)
      : [];
    const resolvedTeacherIds = resolvedApplicableType === "teacher"
      ? cleanIdArray(couponData.teacherIds !== undefined ? couponData.teacherIds : existing.teacherIds)
      : [];

    const resolvedScope = couponData.scope !== undefined ? couponData.scope : (existing.scope || "all");
    const resolvedUserIds = resolvedScope === "specific"
      ? cleanIdArray(couponData.userIds !== undefined ? couponData.userIds : existing.userIds)
      : [];

    const updatePayload = {
      code: validatedData.code,
      type: validatedData.type,
      value: validatedData.value,
      minOrderAmount: validatedData.minOrderAmount,
      maxUsage: validatedData.maxUsage,
      expiresAt: validatedData.expiresAt,
      isActive: validatedData.isActive,
      applicableType: resolvedApplicableType,
      courseIds: resolvedCourseIds,
      categoryIds: resolvedCategoryIds,
      teacherIds: resolvedTeacherIds,
      scope: resolvedScope,
      userIds: resolvedUserIds
    };

    return await CouponRepository.updateCoupon(couponId, updatePayload);
  }

  /**
   * Delete a coupon
   * @param {string} couponId - Coupon ID
   * @param {string|null} creatorId - Creator ID (if verification required)
   */
  async deleteCoupon(couponId, creatorId = null) {
    const existing = await CouponRepository.getCouponById(couponId);
    if (!existing) {
      throw new Error("Không tìm thấy mã giảm giá");
    }

    // Authorization check
    if (creatorId) {
      const ownerId = existing.createdBy?._id ? existing.createdBy._id.toString() : existing.createdBy?.toString();
      if (ownerId !== creatorId.toString()) {
        throw new Error("Bạn không có quyền xóa mã giảm giá này");
      }
    }

    return await CouponRepository.deleteCoupon(couponId);
  }

  /**
   * Validate and calculate coupon discount for a list of course IDs
   * @param {string} couponCode - The coupon code to apply
   * @param {Array<string>} courseIds - The selected course IDs
   * @returns {Promise<object>} - Discount and final amount details
   */
  async validateAndCalculateCoupon(couponCode, courseIds) {
    if (!couponCode) {
      throw new Error("Mã giảm giá không được để trống");
    }

    if (!courseIds || courseIds.length === 0) {
      throw new Error("Không có khóa học nào được chọn");
    }

    const db = require("../models");

    // 1. Tìm coupon hoạt động
    const coupon = await db.Coupon.findOne({ code: couponCode.toUpperCase().trim(), isActive: true });

    if (!coupon) {
      throw new Error("Mã giảm giá không tồn tại hoặc đã bị vô hiệu hóa");
    }

    // Kiểm tra hết hạn
    if (coupon.expiresAt && new Date() > coupon.expiresAt) {
      throw new Error("Mã giảm giá đã hết hạn sử dụng");
    }

    // Kiểm tra lượt sử dụng tối đa
    if (coupon.maxUsage !== null && coupon.usedCount >= coupon.maxUsage) {
      throw new Error("Mã giảm giá đã hết lượt sử dụng");
    }

    // 2. Lấy thông tin các khóa học
    const courses = await db.Course.find({ _id: { $in: courseIds } }).lean();
    if (courses.length === 0) {
      throw new Error("Không tìm thấy các khóa học đã chọn");
    }

    // 3. Lọc các khóa học đủ điều kiện
    let eligibleCourses = [];
    const applicableType = coupon.applicableType || "all";

    if (applicableType === "all") {
      eligibleCourses = courses;
    } else if (applicableType === "course") {
      const allowedCourseIds = (coupon.courseIds || []).map(id => id.toString());
      eligibleCourses = courses.filter(course => allowedCourseIds.includes(course._id.toString()));
    } else if (applicableType === "category") {
      const allowedCategoryIds = (coupon.categoryIds || []).map(id => id.toString());
      eligibleCourses = courses.filter(course => course.categoryId && allowedCategoryIds.includes(course.categoryId.toString()));
    } else if (applicableType === "teacher") {
      const allowedTeacherIds = (coupon.teacherIds || []).map(id => id.toString());
      eligibleCourses = courses.filter(course => course.teacherId && allowedTeacherIds.includes(course.teacherId.toString()));
    }

    if (eligibleCourses.length === 0) {
      throw new Error("Mã giảm giá này không áp dụng cho bất kỳ khóa học nào được chọn");
    }

    // 4. Tính toán số tiền
    const totalOriginalAmount = courses.reduce((sum, course) => {
      const originalPrice = course.originalPrice || 0;
      const discountPercent = course.discountPercent || 0;
      const price = Math.round(originalPrice * (1 - discountPercent / 100));
      return sum + price;
    }, 0);

    const eligibleAmount = eligibleCourses.reduce((sum, course) => {
      const originalPrice = course.originalPrice || 0;
      const discountPercent = course.discountPercent || 0;
      const price = Math.round(originalPrice * (1 - discountPercent / 100));
      return sum + price;
    }, 0);

    // 5. Kiểm tra điều kiện đơn hàng tối thiểu đối với các khóa học đủ điều kiện
    if (eligibleAmount < coupon.minOrderAmount) {
      throw new Error(`Mã giảm giá chỉ áp dụng cho các khóa học đủ điều kiện có tổng giá trị từ ${coupon.minOrderAmount.toLocaleString("vi-VN")}đ trở lên`);
    }

    // 6. Tính toán giá trị giảm giá
    let discountAmount = 0;
    if (coupon.type === "percent") {
      discountAmount = Math.round(eligibleAmount * (coupon.value / 100));
    } else if (coupon.type === "fixed") {
      discountAmount = coupon.value;
    }

    // Giá trị giảm giá không vượt quá tổng tiền của các khóa học đủ điều kiện
    discountAmount = Math.min(discountAmount, eligibleAmount);
    const finalAmount = totalOriginalAmount - discountAmount;

    return {
      coupon,
      totalOriginalAmount,
      eligibleAmount,
      discountAmount,
      finalAmount
    };
  }
}

module.exports = new CouponService();
