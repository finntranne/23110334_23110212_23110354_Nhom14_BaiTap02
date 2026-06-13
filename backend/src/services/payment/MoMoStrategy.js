const PaymentStrategy = require("./PaymentStrategy");

class MoMoStrategy extends PaymentStrategy {
  async createPaymentUrl(order, req) {
    console.log(`[MoMo Strategy] Generating mock payment URL for Order Reference: ${order.txnRef}`);
    // Simulate MoMo endpoint redirect. 
    // In production, this would make an API call to MoMo to obtain the redirection payment URL.
    return `https://test-payment.momo.vn/pay/mock?orderId=${order.txnRef}&amount=${order.amount}&redirectUrl=${encodeURIComponent(process.env.VNP_RETURN_URL || 'http://localhost:5173/payment-result')}`;
  }

  async verifyCallback(queryParams) {
    console.log(`[MoMo Strategy] Verifying transaction: ${queryParams.orderId}`);
    
    // Simulate signature and status verification.
    // resultCode = '0' indicates transaction was successful in MoMo API.
    const isSuccess = queryParams.resultCode === '0' || queryParams.status === 'success';
    
    return {
      isValid: true, // Always true for mock implementation
      isSuccess: isSuccess,
      txnRef: queryParams.orderId || queryParams.txnRef,
      amount: queryParams.amount ? parseFloat(queryParams.amount) : 0,
      responseCode: queryParams.resultCode || '0',
      rawData: queryParams
    };
  }
}

module.exports = MoMoStrategy;
