const db = require("../models");
const Coupon = db.Coupon;

class CouponRepository {
  /**
   * Get all coupons matching a filter
   * @param {object} filter - MongoDB query filter
   * @returns {Promise<Array>} - List of coupons
   */
  async getCoupons(filter = {}) {
    const coupons = await Coupon.find(filter)
      .sort({ createdAt: -1 })
      .populate("courseIds", "title")
      .populate("categoryIds", "name")
      .populate("teacherIds", "fullName email")
      .populate("userIds", "fullName email")
      .populate("createdBy", "fullName email")
      .lean();

    return coupons.map(c => ({
      ...c,
      userIds: (c.userIds || []).filter(Boolean)
    }));
  }

  async getCouponById(id) {
    const coupon = await Coupon.findById(id)
      .populate("courseIds", "title")
      .populate("categoryIds", "name")
      .populate("teacherIds", "fullName email")
      .populate("userIds", "fullName email")
      .populate("createdBy", "fullName email")
      .lean();

    if (coupon) {
      coupon.userIds = (coupon.userIds || []).filter(Boolean);
    }
    return coupon;
  }

  /**
   * Find a coupon by its unique code
   * @param {string} code - Coupon code
   * @returns {Promise<object|null>} - Coupon document or null
   */
  async getCouponByCode(code) {
    if (!code) return null;
    return await Coupon.findOne({ code: code.toUpperCase().trim() }).lean();
  }

  /**
   * Create a new coupon
   * @param {object} data - Coupon data
   * @returns {Promise<object>} - Created coupon object
   */
  async createCoupon(data) {
    const coupon = new Coupon(data);
    const saved = await coupon.save();
    return saved.toObject();
  }

  /**
   * Update an existing coupon
   * @param {string} id - Coupon ID
   * @param {object} data - Updated coupon data
   * @returns {Promise<object|null>} - Updated coupon object or null
   */
  async updateCoupon(id, data) {
    return await Coupon.findByIdAndUpdate(
      id,
      { ...data, updatedAt: Date.now() },
      { new: true }
    ).lean();
  }

  /**
   * Delete a coupon by ID
   * @param {string} id - Coupon ID
   * @returns {Promise<object|null>} - Deleted coupon object or null
   */
  async deleteCoupon(id) {
    return await Coupon.findByIdAndDelete(id).lean();
  }
}

module.exports = new CouponRepository();
