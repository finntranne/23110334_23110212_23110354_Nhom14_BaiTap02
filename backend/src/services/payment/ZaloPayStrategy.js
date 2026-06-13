const PaymentStrategy = require("./PaymentStrategy");

class ZaloPayStrategy extends PaymentStrategy {
  async createPaymentUrl(order, req) {
    console.log(`[ZaloPay Strategy] Generating mock payment URL for Order Reference: ${order.txnRef}`);
    // Simulate ZaloPay endpoint redirect. 
    // In production, this would communicate with ZaloPay APIs to acquire a payUrl.
    return `https://sb-openapi.zalopay.vn/v2/create/mock?apptransid=${order.txnRef}&amount=${order.amount}&redirectUrl=${encodeURIComponent(process.env.VNP_RETURN_URL || 'http://localhost:5173/payment-result')}`;
  }

  async verifyCallback(queryParams) {
    console.log(`[ZaloPay Strategy] Verifying transaction: ${queryParams.apptransid}`);
    
    // Simulate status verification.
    // status = '1' indicates success in ZaloPay Sandbox.
    const isSuccess = queryParams.status === '1' || queryParams.status === 'success';
    
    return {
      isValid: true, // Always true for mock implementation
      isSuccess: isSuccess,
      txnRef: queryParams.apptransid || queryParams.txnRef,
      amount: queryParams.amount ? parseFloat(queryParams.amount) : 0,
      responseCode: queryParams.status || '1',
      rawData: queryParams
    };
  }
}

module.exports = ZaloPayStrategy;
