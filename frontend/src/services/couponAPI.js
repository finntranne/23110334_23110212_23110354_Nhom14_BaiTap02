import api from "./api";

/**
 * Apply coupon to a list of course IDs
 * @param {string} couponCode - Coupon code to validate & apply
 * @param {Array<string>} courseIds - List of course IDs in cart
 */
export const applyCouponAPI = async (couponCode, courseIds) => {
  const response = await api.post("/coupon/apply-coupon", { couponCode, courseIds });
  return response.data;
};
