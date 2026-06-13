const PaymentStrategy = require("./PaymentStrategy");

class TestStrategy extends PaymentStrategy {
  async createPaymentUrl(order, req) {
    console.log(`[Test Strategy] Generating auto-success payment URL for Order Reference: ${order.txnRef}`);
    const redirectUrl = process.env.VNP_RETURN_URL || 'http://localhost:5173/payment-result';
    return `${redirectUrl}?orderId=${order.txnRef}&status=success`;
  }

  async verifyCallback(queryParams) {
    console.log(`[Test Strategy] Verifying transaction: ${queryParams.orderId}`);
    return {
      isValid: true,
      isSuccess: true,
      txnRef: queryParams.orderId || queryParams.txnRef,
      amount: queryParams.amount ? parseFloat(queryParams.amount) : 0,
      responseCode: '0',
      rawData: queryParams
    };
  }
}

module.exports = TestStrategy;
