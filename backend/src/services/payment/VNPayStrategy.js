const crypto = require("crypto");
const PaymentStrategy = require("./PaymentStrategy");

function getVNPayDateFormat(date) {
  const pad = (num) => String(num).padStart(2, '0');
  return date.getFullYear() +
         pad(date.getMonth() + 1) +
         pad(date.getDate()) +
         pad(date.getHours()) +
         pad(date.getMinutes()) +
         pad(date.getSeconds());
}

class VNPayStrategy extends PaymentStrategy {
  constructor(config = {}) {
    super();
    this.tmnCode = config.tmnCode || process.env.VNP_TMN_CODE || "2QX1X1Z7";
    this.hashSecret = config.hashSecret || process.env.VNP_HASH_SECRET || "KTWSMAWJZUXZOUYZUXZOUYZUXZOUYZUX";
    this.vnpUrl = config.vnpUrl || process.env.VNP_URL || "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
    this.returnUrl = config.returnUrl || process.env.VNP_RETURN_URL || "http://localhost:5173/payment-result";
  }

  async createPaymentUrl(order, req) {
    const date = new Date();
    const createDate = getVNPayDateFormat(date);
    
    // Get client IP address
    const ipAddr = req.headers['x-forwarded-for'] || 
                   req.socket.remoteAddress || 
                   '127.0.0.1';

    const vnp_Params = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: this.tmnCode,
      vnp_Locale: 'vn',
      vnp_CurrCode: 'VND',
      vnp_TxnRef: order.txnRef,
      vnp_OrderInfo: `Thanh toan don hang ${order.txnRef}`,
      vnp_OrderType: 'other',
      vnp_Amount: order.amount * 100, // VNPay requires VND * 100
      vnp_ReturnUrl: this.returnUrl,
      vnp_IpAddr: ipAddr,
      vnp_CreateDate: createDate
    };

    // Sort params alphabetically by key
    const sortedParams = this.sortObject(vnp_Params);
    
    // Create URL-encoded query string
    const signData = Object.entries(sortedParams)
      .map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(val)).replace(/%20/g, '+')}`)
      .join('&');

    // Create HMAC SHA512 signature
    const hmac = crypto.createHmac("sha512", this.hashSecret);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest("hex");
    
    // Generate final URL with signature
    const finalParams = { ...sortedParams, vnp_SecureHash: signed };
    const finalQueryString = Object.entries(finalParams)
      .map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(val)).replace(/%20/g, '+')}`)
      .join('&');

    return `${this.vnpUrl}?${finalQueryString}`;
  }

  async verifyCallback(queryParams) {
    const secureHash = queryParams['vnp_SecureHash'];
    
    // Filter parameters to only include those starting with 'vnp_' and exclude the secure hash
    const params = {};
    for (const [key, value] of Object.entries(queryParams)) {
      if (key.startsWith("vnp_") && key !== "vnp_SecureHash" && key !== "vnp_SecureHashType") {
        if (value !== undefined && value !== null && value !== "") {
          params[key] = value;
        }
      }
    }
    
    // Sort parameters alphabetically
    const sortedParams = this.sortObject(params);
    
    // Reconstruct the sign data string
    const signData = Object.entries(sortedParams)
      .map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(val)).replace(/%20/g, '+')}`)
      .join('&');
      
    // Recompute signature
    const hmac = crypto.createHmac("sha512", this.hashSecret);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest("hex");
    
    const isSignatureValid = secureHash && signed && secureHash.toLowerCase() === signed.toLowerCase();
    const responseCode = queryParams['vnp_ResponseCode'];
    
    return {
      isValid: !!isSignatureValid,
      isSuccess: !!isSignatureValid && responseCode === '00',
      txnRef: queryParams['vnp_TxnRef'],
      amount: queryParams['vnp_Amount'] ? parseFloat(queryParams['vnp_Amount']) / 100 : 0,
      responseCode: responseCode,
      rawData: queryParams
    };
  }

  sortObject(obj) {
    const sorted = {};
    const keys = Object.keys(obj).sort();
    for (const key of keys) {
      sorted[key] = obj[key];
    }
    return sorted;
  }
}

module.exports = VNPayStrategy;
