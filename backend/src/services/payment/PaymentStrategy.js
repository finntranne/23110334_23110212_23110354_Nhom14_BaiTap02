/**
 * Base abstract class for Payment Strategy (Strategy Pattern)
 */
class PaymentStrategy {
  /**
   * Create a payment URL for redirecting the client
   * @param {Object} order - Order object containing amount, txnRef, etc.
   * @param {Object} req - Express request object (used to extract IP, headers, etc.)
   * @returns {Promise<string>} The redirect URL
   */
  async createPaymentUrl(order, req) {
    throw new Error("createPaymentUrl must be implemented");
  }

  /**
   * Verify transaction callback from the gateway (Return URL or IPN)
   * @param {Object} queryParams - Callback query parameters
   * @returns {Promise<Object>} Verification results { isValid, isSuccess, txnRef, amount, responseCode, rawData }
   */
  async verifyCallback(queryParams) {
    throw new Error("verifyCallback must be implemented");
  }
}

module.exports = PaymentStrategy;
