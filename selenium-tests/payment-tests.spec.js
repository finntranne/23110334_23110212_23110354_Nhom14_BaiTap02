import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { expect } from "chai";
import crypto from "crypto";
import { execSync } from "child_process";
import { config } from "./config.js";

// Helper để lấy định dạng ngày VNPay: yyyyMMddHHmmss
function getVNPayDateFormat(date) {
  const pad = (num) => String(num).padStart(2, '0');
  return date.getFullYear() +
         pad(date.getMonth() + 1) +
         pad(date.getDate()) +
         pad(date.getHours()) +
         pad(date.getMinutes()) +
         pad(date.getSeconds());
}

// Helper để ký mã hóa VNPay HMAC-SHA512
function generateVNPaySignature(params, secret) {
  const sortedParams = {};
  Object.keys(params)
    .sort()
    .forEach((key) => {
      sortedParams[key] = params[key];
    });

  const signData = Object.entries(sortedParams)
    .map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(val)).replace(/%20/g, '+')}`)
    .join('&');

  const hmac = crypto.createHmac("sha512", secret);
  return hmac.update(Buffer.from(signData, 'utf-8')).digest("hex");
}

describe("UTE Tech - Bộ Kiểm Thử Tự Động Quy Trình Thanh Toán (Xác Minh Chính Xác)", function () {
  this.timeout(90000); // Tăng timeout của suite lên 90s vì có chạy lệnh seed DB

  let driver;

  before(async function () {
    // 1. Reset Database trước khi chạy để đảm bảo student chưa sở hữu khóa học nào
    console.log("   -> Đang làm sạch cơ sở dữ liệu (Database Seeding)...");
    try {
      execSync("npm run seed", { cwd: "../backend", stdio: "ignore" });
      console.log("   -> Làm sạch cơ sở dữ liệu thành công.");
    } catch (err) {
      console.warn("   -> Cảnh báo: Không thể seed DB tự động, tiếp tục chạy test:", err.message);
    }

    const options = new chrome.Options();
    if (config.headless) {
      options.addArguments("--headless=new");
    }
    options.addArguments("--start-maximized");
    options.addArguments("--disable-gpu");
    options.addArguments("--no-sandbox");

    driver = await new Builder()
      .forBrowser("chrome")
      .setChromeOptions(options)
      .build();

    // 2. Đăng nhập mẫu
    await driver.get(`${config.baseUrl}/login`);
    
    const emailInput = await waitForElementVisible(By.css("input[type='email']"));
    await emailInput.clear();
    await emailInput.sendKeys("student1@utetech.edu.vn");

    const pwdInput = await waitForElementVisible(By.css("input[placeholder='Enter your password']"));
    await pwdInput.clear();
    await pwdInput.sendKeys("Password123!");

    const loginBtn = await waitForElementVisible(By.css("button[type='submit']"));
    await loginBtn.click();

    // Chờ chuyển hướng thực sự về trang chủ
    try {
      await driver.wait(until.urlIs(`${config.baseUrl}/`), 10000);
      await waitForElementVisible(By.css(".home-user-nav-tw button"), 10000);
      await driver.sleep(1500);
    } catch (err) {
      const currentUrl = await driver.getCurrentUrl();
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log("=== DEBUG LOGIN FAIL ===");
      console.log("Current URL:", currentUrl);
      console.log("Body text:", bodyText);
      console.log("========================");
      throw err;
    }

    // 3. Dọn dẹp giỏ hàng để bắt đầu test
    await clearCart();
  });

  after(async function () {
    if (driver) {
      await driver.quit();
    }
  });

  async function waitForElement(locator, timeout = config.defaultTimeout) {
    return await driver.wait(until.elementLocated(locator), timeout);
  }

  async function waitForElementVisible(locator, timeout = config.defaultTimeout) {
    const element = await waitForElement(locator, timeout);
    await driver.wait(until.elementIsVisible(element), timeout);
    return element;
  }

  async function getCartCount() {
    const badge = await driver.findElements(By.css("a[href='/cart'] span"));
    if (badge.length === 0) {
      return 0;
    }
    const text = await badge[0].getText();
    return parseInt(text) || 0;
  }

  // Tiện ích: Lấy đơn hàng mới nhất của người dùng từ API bằng cách gọi fetch ngay trong browser
  async function getLatestOrder() {
    return await driver.executeAsyncScript((callback) => {
      const token = localStorage.getItem('token');
      fetch('http://localhost:3000/api/payment/my-orders', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(data => {
        const order = data.success && data.data ? data.data[0] : null;
        callback(order);
      })
      .catch((err) => {
        callback(null);
      });
    });
  }

  async function clearCart() {
    await driver.get(`${config.baseUrl}/cart`);
    
    // Chờ trang giỏ hàng tải xong
    await driver.wait(async () => {
      const deleteButtons = await driver.findElements(By.css("button[title='Xóa khóa học']"));
      const emptyText = await driver.findElements(By.xpath("//h2[contains(text(), 'Giỏ hàng đang trống')]"));
      return deleteButtons.length > 0 || emptyText.length > 0;
    }, 10000);

    while (true) {
      const deleteButtons = await driver.findElements(By.css("button[title='Xóa khóa học']"));
      if (deleteButtons.length === 0) break;
      
      await deleteButtons[0].click();
      await driver.sleep(500);
      
      const confirmBtn = await waitForElementVisible(By.xpath("//button[contains(text(), 'Xóa ngay')]"));
      await confirmBtn.click();
      await driver.sleep(1500);
    }
  }

  async function addCourseToCart() {
    await driver.get(`${config.baseUrl}/courses`);
    
    const firstAddBtn = await waitForElementVisible(By.css("button[title='Thêm vào giỏ hàng']"), 10000);
    const addButtons = await driver.findElements(By.css("button[title='Thêm vào giỏ hàng']"));
    expect(addButtons.length).to.be.greaterThan(0);

    await firstAddBtn.click();
    await driver.wait(until.urlContains("/cart"), 10000);
    await driver.sleep(1500);
  }

  // 1. Hủy thanh toán
  it("Testcase 1: Hủy quy trình thanh toán qua VietQR thành công", async function () {
    await addCourseToCart();

    const initialCount = await getCartCount();
    expect(initialCount).to.be.greaterThan(0);

    const checkoutBtn = await waitForElementVisible(By.xpath("//button[contains(text(), 'Thanh toán')]"));
    await checkoutBtn.click();
    await driver.sleep(1000);

    const label = await driver.findElement(By.xpath("//input[@value='vietqr']/ancestor::label"));
    await label.click();
    await driver.sleep(500);

    const payBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Thanh toán ngay')]"));
    await payBtn.click();

    // Chờ 2.5 giây để backend tạo đơn hàng và chuyển hướng
    await driver.sleep(2500);

    // Chuyển hướng trình duyệt trở lại origin của chúng ta để chạy driver.executeAsyncScript với localStorage nguyên vẹn
    await driver.get(`${config.baseUrl}/`);
    await driver.sleep(1000);

    // Lấy thông tin đơn hàng mới tạo từ cơ sở dữ liệu (thông qua API)
    const order = await getLatestOrder();
    expect(order).to.not.be.null;
    expect(order.orderCode).to.not.be.undefined;

    console.log(`   -> Lấy được orderCode thực tế từ DB: ${order.orderCode}`);

    // Giả lập chuyển hướng hủy đơn hàng trên PayOS bằng cách quay lại trang kết quả với orderCode chính xác
    const cancelUrl = `${config.baseUrl}/payment-result?cancel=true&status=CANCELLED&orderCode=${order.orderCode}`;
    await driver.get(cancelUrl);
    await driver.sleep(2000);

    // Xác minh trang hiển thị thông tin "Thanh toán thất bại"
    const statusHeader = await waitForElementVisible(By.xpath("//h2[contains(text(), 'Thanh toán thất bại')]"));
    expect(await statusHeader.isDisplayed()).to.be.true;

    const errorMsg = await driver.findElement(By.xpath("//p[contains(text(), 'Giao dịch không thành công hoặc bị hủy bỏ') or contains(text(), 'Giao dịch đã bị hủy bỏ bởi người dùng')]")).getText();
    expect(errorMsg).to.include("Giao dịch đã bị hủy bỏ bởi người dùng.");

    console.log("   -> Testcase 1: Hủy thanh toán thành công.");
  });

  // 2. Thanh toán thành công (Mô phỏng VNPay thành công thông qua chữ ký hợp lệ)
  it("Testcase 2: Thực hiện thanh toán thành công qua VNPay", async function () {
    await clearCart();
    await addCourseToCart();

    const cartCount = await getCartCount();
    expect(cartCount).to.be.greaterThan(0);

    const checkoutBtn = await waitForElementVisible(By.xpath("//button[contains(text(), 'Thanh toán')]"));
    await checkoutBtn.click();
    await driver.sleep(1000);

    const label = await driver.findElement(By.xpath("//input[@value='vnpay']/ancestor::label"));
    await label.click();
    await driver.sleep(500);

    const payBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Thanh toán ngay')]"));
    await payBtn.click();

    // Chờ 2.5 giây để backend tạo đơn hàng
    await driver.sleep(2500);

    // Chuyển hướng trình duyệt trở lại origin của chúng ta để chạy driver.executeAsyncScript với localStorage nguyên vẹn
    await driver.get(`${config.baseUrl}/`);
    await driver.sleep(1000);

    // Lấy thông tin đơn hàng mới tạo từ cơ sở dữ liệu
    const order = await getLatestOrder();
    expect(order).to.not.be.null;
    
    const txnRef = order.txnRef;
    const amountVal = order.amount;
    const vnpAmount = String(amountVal * 100);
    const payDate = getVNPayDateFormat(new Date());

    console.log(`   -> Lấy được txnRef từ DB: ${txnRef} - Số tiền: ${amountVal}`);

    const callbackParams = {
      vnp_Amount: vnpAmount,
      vnp_BankCode: "NCB",
      vnp_BankTranNo: "VNP12345678",
      vnp_CardType: "ATM",
      vnp_OrderInfo: `Thanh toan don hang ${txnRef}`,
      vnp_PayDate: payDate,
      vnp_ResponseCode: "00",
      vnp_TmnCode: "MR6Q67R9",
      vnp_TransactionNo: "12345678",
      vnp_TransactionStatus: "00",
      vnp_TxnRef: txnRef
    };

    const hashSecret = "KMJIY4XC5EGHHPT9K2LX8QHG7ZTA8XYQ";
    const secureHash = generateVNPaySignature(callbackParams, hashSecret);

    const returnUrl = `${config.baseUrl}/payment-result?vnp_Amount=${callbackParams.vnp_Amount}&vnp_BankCode=NCB&vnp_BankTranNo=VNP12345678&vnp_CardType=ATM&vnp_OrderInfo=${encodeURIComponent(callbackParams.vnp_OrderInfo).replace(/%20/g, '+')}&vnp_PayDate=${callbackParams.vnp_PayDate}&vnp_ResponseCode=00&vnp_TmnCode=MR6Q67R9&vnp_TransactionNo=12345678&vnp_TransactionStatus=00&vnp_TxnRef=${callbackParams.vnp_TxnRef}&vnp_SecureHash=${secureHash}`;
    await driver.get(returnUrl);

    try {
      const statusHeader = await waitForElementVisible(By.xpath("//h2[contains(text(), 'Thanh toán thành công')]"), 20000);
      expect(await statusHeader.isDisplayed()).to.be.true;

      const receiptTxnRef = await driver.findElement(By.xpath("//span[text()='Mã giao dịch (TxnRef)']/following-sibling::span")).getText();
      expect(receiptTxnRef).to.equal(txnRef);
    } catch (err) {
      console.log("=== DEBUG TESTCASE 2 VERIFICATION FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("==========================================");
      throw err;
    }

    console.log(`   -> Testcase 2: Thanh toán thành công qua VNPay (Mã đơn hàng: ${txnRef}).`);
  });

  // 3. Kiểm tra cập nhật số lượng giỏ hàng sau khi thanh toán thành công
  it("Testcase 3: Giỏ hàng được xóa và cập nhật số lượng về 0 sau khi thanh toán thành công", async function () {
    await driver.get(`${config.baseUrl}/`);
    await driver.sleep(2000);

    const finalCartCount = await getCartCount();
    expect(finalCartCount).to.equal(0);

    console.log(`   -> Testcase 3: Cập nhật giỏ hàng thành công. Số lượng giỏ hàng sau thanh toán: ${finalCartCount}`);
  });
});
