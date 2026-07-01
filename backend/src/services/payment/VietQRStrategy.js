const PaymentStrategy = require("./PaymentStrategy");
const { PayOS } = require("@payos/node");

class VietQRStrategy extends PaymentStrategy {
  constructor() {
    super();
    this.payos = null;
  }

  getPayOSInstance() {
    if (!this.payos) {
      const clientId = process.env.PAYOS_CLIENT_ID;
      const apiKey = process.env.PAYOS_API_KEY;
      const checksumKey = process.env.PAYOS_CHECKSUM_KEY;

      if (!clientId || !apiKey || !checksumKey) {
        throw new Error("PayOS credentials are not fully configured in environment variables.");
      }

      this.payos = new PayOS({
        clientId,
        apiKey,
        checksumKey
      });
    }
    return this.payos;
  }

  async createPaymentUrl(order, req) {
    console.log(`[VietQR Strategy] Generating dynamic VietQR via PayOS for Order Reference: ${order.txnRef}`);
    
    try {
      const payosInstance = this.getPayOSInstance();

      // Generate a unique integer orderCode for PayOS.
      // PayOS orderCode must be a unique integer up to Number.MAX_SAFE_INTEGER (9,007,199,254,740,991).
      // We combine unix timestamp in seconds (10 digits) + a random 5-digit number,
      // resulting in exactly 15 digits.
      const orderCode = Number(String(Math.floor(Date.now() / 1000)) + String(Math.floor(10000 + Math.random() * 90000)));

      // Save orderCode in database order record
      order.orderCode = orderCode;
      await order.save();

      // Return URL and Cancel URL
      const returnUrl = process.env.PAYOS_RETURN_URL || process.env.VNP_RETURN_URL || 'http://localhost:5173/payment-result';
      const cancelUrl = process.env.PAYOS_CANCEL_URL || returnUrl;

      // Description must be alphanumeric, no accents, max 25 chars.
      const description = `Thanh toan DH ${order.txnRef.slice(-6).toUpperCase()}`;

      const paymentLinkData = {
        orderCode: orderCode,
        amount: order.amount,
        description: description,
        returnUrl: returnUrl,
        cancelUrl: cancelUrl
      };

      console.log(`[VietQR Strategy] Creating PayOS payment link with payload:`, paymentLinkData);
      const paymentLinkResponse = await payosInstance.paymentRequests.create(paymentLinkData);
      
      // Update order record with PayOS metadata
      order.paymentInfo = {
        paymentLinkId: paymentLinkResponse.paymentLinkId,
        checkoutUrl: paymentLinkResponse.checkoutUrl,
        qrCode: paymentLinkResponse.qrCode
      };
      await order.save();

      return paymentLinkResponse.checkoutUrl;
    } catch (error) {
      console.error("[VietQR Strategy] PayOS Error:", error);
      throw new Error(`Tạo liên kết thanh toán PayOS thất bại: ${error.message}`);
    }
  }

  async verifyCallback(queryParams) {
    console.log(`[VietQR Strategy] verifyCallback query:`, queryParams);
    return {
      isValid: true,
      isSuccess: queryParams.status === 'PAID',
      txnRef: queryParams.orderCode ? String(queryParams.orderCode) : queryParams.orderId,
      amount: queryParams.amount ? parseFloat(queryParams.amount) : 0,
      rawData: queryParams
    };
  }
}

module.exports = VietQRStrategy;

