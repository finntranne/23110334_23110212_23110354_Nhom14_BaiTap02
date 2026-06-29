const PaymentStrategy = require("./PaymentStrategy");

class VietQRStrategy extends PaymentStrategy {
  async createPaymentUrl(order, req) {
    console.log(`[VietQR Strategy] Generating payment URL for Order Reference: ${order.txnRef}`);
    const redirectUrl = process.env.VNP_RETURN_URL || 'http://localhost:5173/payment-result';
    const bankId = process.env.VIETQR_BANK_ID || 'MB';
    const bankName = process.env.VIETQR_BANK_NAME || 'MBBank (Ngân hàng Quân đội)';
    const accountNo = process.env.VIETQR_ACCOUNT_NO || '123456789999';
    const accountName = process.env.VIETQR_ACCOUNT_NAME || 'CONG TY CONG NGHE UTE TECH';
    const template = process.env.VIETQR_TEMPLATE || 'compact2';

    return `${redirectUrl}?method=vietqr&orderId=${order.txnRef}&amount=${order.amount}&bankId=${encodeURIComponent(bankId)}&bankName=${encodeURIComponent(bankName)}&accountNo=${encodeURIComponent(accountNo)}&accountName=${encodeURIComponent(accountName)}&template=${encodeURIComponent(template)}`;
  }

  async verifyCallback(queryParams) {
    console.log(`[VietQR Strategy] Verifying transaction: ${queryParams.orderId}`);
    const isSuccess = queryParams.status === 'success' || queryParams.status === '1' || queryParams.resultCode === '0';
    return {
      isValid: true,
      isSuccess: isSuccess,
      txnRef: queryParams.orderId || queryParams.txnRef,
      amount: queryParams.amount ? parseFloat(queryParams.amount) : 0,
      responseCode: '0',
      rawData: queryParams
    };
  }
}

module.exports = VietQRStrategy;
