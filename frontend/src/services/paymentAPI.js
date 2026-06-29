import api from "./api";

/**
 * Generate payment redirection URL
 * @param {Array<string>} courseIds - List of course IDs to pay
 * @param {string} paymentMethod - 'vnpay', 'momo', or 'zalopay'
 */
export const createPaymentUrl = async (courseIds, paymentMethod, couponCode) => {
  const response = await api.post("/payment/create-url", { courseIds, paymentMethod, couponCode });
  return response.data;
};

/**
 * Verify VNPay checkout result
 * @param {Object} queryParams - Raw query parameters from VNPay return redirect url
 */
export const verifyVNPayResult = async (queryParams) => {
  const response = await api.get("/payment/vnpay-return", { params: queryParams });
  return response.data;
};

/**
 * Verify Mock checkout result (MoMo/ZaloPay)
 * @param {string} txnRef - Unique transaction reference code
 * @param {string} method - 'momo' or 'zalopay'
 * @param {boolean} isSuccess - Status flag
 */
export const verifyMockPayment = async (txnRef, method, isSuccess) => {
  const response = await api.get("/payment/verify-mock", {
    params: { txnRef, method, isSuccess: isSuccess ? "1" : "0" }
  });
  return response.data;
};

/**
 * Get all orders of current user
 */
export const getUserOrders = async () => {
  const response = await api.get("/payment/my-orders");
  return response.data;
};

/**
 * Cancel order immediately (within 30 minutes)
 * @param {string} orderId - Order ID to cancel
 */
export const cancelOrderImmediately = async (orderId) => {
  const response = await api.put(`/payment/orders/${orderId}/cancel-immediately`);
  return response.data;
};

/**
 * Request order cancellation (send to admin)
 * @param {string} orderId - Order ID to request cancellation for
 * @param {string} reason - Reason for cancellation request
 */
export const requestCancelOrder = async (orderId, reason) => {
  const response = await api.put(`/payment/orders/${orderId}/request-cancel`, { reason });
  return response.data;
};

/**
 * Get VietQR banking configuration from backend
 */
export const getVietQRConfig = async () => {
  const response = await api.get("/payment/vietqr-config");
  return response.data;
};

