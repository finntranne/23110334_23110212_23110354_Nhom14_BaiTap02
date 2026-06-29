const VNPayStrategy = require("./VNPayStrategy");
const MoMoStrategy = require("./MoMoStrategy");
const ZaloPayStrategy = require("./ZaloPayStrategy");
const TestStrategy = require("./TestStrategy");
const VietQRStrategy = require("./VietQRStrategy");

class PaymentContext {
  constructor() {
    this.strategies = {};
    
    // Register default concrete payment strategies
    this.registerStrategy("vnpay", new VNPayStrategy());
    this.registerStrategy("momo", new MoMoStrategy());
    this.registerStrategy("zalopay", new ZaloPayStrategy());
    this.registerStrategy("test", new TestStrategy());
    this.registerStrategy("vietqr", new VietQRStrategy());
  }

  /**
   * Register a new payment strategy
   * @param {string} name - Key of the strategy (e.g. 'vnpay', 'momo')
   * @param {PaymentStrategy} strategy - Concrete strategy class instance
   */
  registerStrategy(name, strategy) {
    this.strategies[name] = strategy;
    console.log(`[PaymentContext] Registered strategy: '${name}'`);
  }

  /**
   * Get target strategy by name
   * @param {string} name - Key of the strategy
   * @returns {PaymentStrategy}
   */
  getStrategy(name) {
    const strategy = this.strategies[name.toLowerCase()];
    if (!strategy) {
      throw new Error(`Payment strategy '${name}' is not supported.`);
    }
    return strategy;
  }
}

// Export singleton context instance
module.exports = new PaymentContext();
