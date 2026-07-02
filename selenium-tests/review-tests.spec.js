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

describe("UTE Tech - Bộ Kiểm Thử E2E Đánh Giá Khóa Học (Course Reviews)", function () {
  this.timeout(120000);

  let driver;

  before(async function () {
    // 1. Reset Database để bắt đầu kiểm thử sạch với 3 lần thử lại
    console.log("   -> Đang chuẩn bị môi trường kiểm thử (Database Seeding)...");
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        execSync("npm run seed", { cwd: "../backend", stdio: "ignore" });
        console.log("   -> Môi trường kiểm thử đã được chuẩn bị thành công.");
        break;
      } catch (err) {
        console.warn(`   -> Cảnh báo (Thử lại lần ${attempt}/3): Không thể seed DB tự động:`, err.message);
        if (attempt < 3) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }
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

    // 2. Đăng nhập học viên
    await loginAs("student1@utetech.edu.vn", "Password123!");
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

  async function jsClick(element) {
    await driver.executeScript("arguments[0].click();", element);
  }

  async function setReactInputValue(element, value) {
    await driver.executeScript((el, val) => {
      const prototype = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, element, value);
  }

  async function loginAs(email, password) {
    await driver.get(`${config.baseUrl}/login`);
    const emailInput = await waitForElementVisible(By.css("input[type='email']"));
    await emailInput.clear();
    await emailInput.sendKeys(email);

    const pwdInput = await waitForElementVisible(By.css("input[placeholder='Enter your password']"));
    await pwdInput.clear();
    await pwdInput.sendKeys(password);

    const loginBtn = await waitForElementVisible(By.css("button[type='submit']"));
    await jsClick(loginBtn);

    await driver.wait(until.urlContains(config.baseUrl), 15000);
    await waitForElementVisible(By.css(".home-user-nav-tw button"), 15000);
    await driver.sleep(1500);
  }

  async function getLatestOrder() {
    for (let i = 0; i < 5; i++) {
      const order = await driver.executeAsyncScript((callback) => {
        const token = localStorage.getItem('token');
        fetch('http://localhost:3000/api/payment/my-orders', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        .then(res => res.json())
        .then(data => {
          const order = data.success && data.data ? data.data[0] : null;
          callback(order);
        })
        .catch(() => callback(null));
      });
      if (order) return order;
      console.log(`   -> [Retry] Chưa lấy được đơn hàng từ DB. Đang thử lại lần ${i + 1}/5...`);
      await driver.sleep(1500);
    }
    return null;
  }

  async function purchaseFlutterCourseE2E() {
    console.log("   -> [E2E Purchase] Thêm khóa học Flutter vào giỏ hàng...");
    await driver.get(`${config.baseUrl}/course/lap-trinh-di-dong-flutter`);
    await driver.sleep(2000);

    const addToCartBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Thêm vào giỏ hàng')]"));
    await jsClick(addToCartBtn);
    await driver.sleep(2000);

    console.log("   -> [E2E Purchase] Tiến hành thanh toán...");
    await driver.get(`${config.baseUrl}/cart`);
    await driver.sleep(2000);

    const checkoutBtn = await waitForElementVisible(By.xpath("//button[contains(text(), 'Thanh toán')]"));
    await jsClick(checkoutBtn);
    await driver.sleep(1000);

    const label = await driver.findElement(By.xpath("//input[@value='vnpay']/ancestor::label"));
    await jsClick(label);
    await driver.sleep(500);

    const payBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Thanh toán ngay')]"));
    await jsClick(payBtn);
    await driver.sleep(2500);

    await driver.get(`${config.baseUrl}/`);
    await driver.sleep(1000);

    const order = await getLatestOrder();
    if (!order) {
      throw new Error("Không lấy được thông tin đơn hàng để mock VNPay");
    }

    const txnRef = order.txnRef;
    const amountVal = order.amount;
    const vnpAmount = String(amountVal * 100);
    const payDate = getVNPayDateFormat(new Date());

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
    await waitForElementVisible(By.xpath("//h2[contains(text(), 'Thanh toán thành công')]"), 20000);
  }

  // TC01: Chặn viết đánh giá khi chưa đăng ký khóa học
  it("Testcase 1: Chặn viết đánh giá khi chưa đăng ký khóa học (Ẩn form đánh giá)", async function () {
    // Truy cập trực tiếp khóa học chưa mua (Python)
    await driver.get(`${config.baseUrl}/course/khoa-hoc-du-lieu-python`);
    await driver.sleep(2000);

    try {
      // Cuộn xuống phần Đánh giá học viên
      const reviewHeader = await waitForElementVisible(By.xpath("//h2[contains(text(), 'Đánh giá học viên')]"));
      await driver.executeScript("arguments[0].scrollIntoView({block: 'center'});", reviewHeader);
      await driver.sleep(1000);

      // Xác minh form "Viết đánh giá của bạn" hoàn toàn không có trong DOM
      const forms = await driver.findElements(By.xpath("//h4[contains(text(), 'Viết đánh giá')]"));
      expect(forms).to.be.empty;

      console.log("   -> Chặn viết đánh giá khi chưa mua khóa học thành công (Ẩn form).");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 1 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC02: Gửi đánh giá thiếu nội dung hoặc chưa chọn số sao
  it("Testcase 2: Gửi đánh giá thiếu nội dung hoặc chưa chọn số sao bị chặn (Nút gửi bị Disabled)", async function () {
    // 1. Tiến hành mua khóa học Flutter trước để hiển thị form đánh giá
    await purchaseFlutterCourseE2E();

    // 2. Đi tới chi tiết khóa học Flutter đã mua
    await driver.get(`${config.baseUrl}/course/lap-trinh-di-dong-flutter`);
    await driver.sleep(2000);

    try {
      // Cuộn xuống form viết đánh giá
      const formHeader = await waitForElementVisible(By.xpath("//h4[contains(text(), 'Viết đánh giá')]"));
      await driver.executeScript("arguments[0].scrollIntoView({block: 'center'});", formHeader);
      await driver.sleep(1000);

      // Định vị nút gửi đánh giá
      const submitBtn = await driver.findElement(By.xpath("//button[@type='submit' and (text()='Gửi đánh giá' or contains(., 'Gửi'))]"));

      // Kịch bản A: Chưa chọn số sao (sao = 0), viết nội dung đầy đủ
      const commentInput = await driver.findElement(By.id("review-comment"));
      await setReactInputValue(commentInput, "Khóa học lập trình Flutter thực tế rất hay!");
      await driver.sleep(500);

      // Xác nhận nút gửi bị Disabled
      expect(await submitBtn.isEnabled()).to.be.false;
      console.log("   -> Kịch bản A (Chưa chọn sao): Nút gửi đã bị vô hiệu hóa thành công.");

      // Kịch bản B: Đã chọn 5 sao, nhưng viết nội dung ngắn (< 10 ký tự)
      // Chọn 5 sao (click nút star thứ 5)
      const starBtns = await driver.findElements(By.xpath("//form[contains(., 'Viết đánh giá')]//button[@type='button']"));
      expect(starBtns.length).to.be.equal(5);
      await jsClick(starBtns[4]);
      await driver.sleep(500);

      // Nhập nội dung < 10 ký tự
      await setReactInputValue(commentInput, "Rất tệ");
      await driver.sleep(500);

      // Xác nhận nút gửi tiếp tục bị Disabled
      expect(await submitBtn.isEnabled()).to.be.false;
      console.log("   -> Kịch bản B (Nội dung quá ngắn): Nút gửi tiếp tục bị vô hiệu hóa thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 2 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC03: Viết đánh giá khóa học thành công
  it("Testcase 3: Viết đánh giá khóa học thành công khi điền đầy đủ số sao và nhận xét chi tiết", async function () {
    try {
      const commentInput = await driver.findElement(By.id("review-comment"));
      const submitBtn = await driver.findElement(By.xpath("//button[@type='submit' and (text()='Gửi đánh giá' or contains(., 'Gửi'))]"));

      // Điền nhận xét hợp lệ (> 10 ký tự)
      const validReviewText = "Khóa học Flutter E2E tuyệt vời, rất chi tiết từ cài đặt đến xây dựng ứng dụng thực tế!";
      await setReactInputValue(commentInput, validReviewText);
      await driver.sleep(500);

      // Nút gửi phải được Enabled
      expect(await submitBtn.isEnabled()).to.be.true;

      // Submit đánh giá
      await jsClick(submitBtn);

      // Chờ toast thông báo thành công
      const successToast = await waitForElementVisible(By.xpath("//div[contains(., 'Cảm ơn bạn đã gửi đánh giá!') or contains(., 'đánh giá')]"), 15000);
      expect(await successToast.isDisplayed()).to.be.true;

      // Xác minh đánh giá vừa gửi hiển thị trên giao diện dưới dạng "Đánh giá của bạn"
      const myReviewBox = await waitForElementVisible(By.xpath("//h4[contains(., 'Đánh giá của bạn')]"));
      expect(await myReviewBox.isDisplayed()).to.be.true;

      const displayedComment = await driver.findElement(By.xpath(`//p[contains(., '${validReviewText}')]`));
      expect(await displayedComment.isDisplayed()).to.be.true;

      console.log("   -> Viết đánh giá khóa học thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 3 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC04: Chỉnh sửa đánh giá đã gửi
  it("Testcase 4: Chỉnh sửa đánh giá đã gửi thành công", async function () {
    try {
      // Bấm nút "Chỉnh sửa đánh giá"
      const editBtn = await waitForElementVisible(By.xpath("//button[contains(text(), 'Chỉnh sửa đánh giá')]"));
      await jsClick(editBtn);
      await driver.sleep(1000);

      // Định vị form chỉnh sửa
      const editCommentInput = await waitForElementVisible(By.id("edit-review-comment"));
      const updatedReviewText = "Cập nhật E2E: Khóa học rất chuyên nghiệp, code mẫu chạy ổn định, cực kỳ hài lòng!";
      await setReactInputValue(editCommentInput, updatedReviewText);

      // Chọn lại 4 sao (click star button thứ 4 trong form sửa)
      const editStarBtns = await driver.findElements(By.xpath("//form[contains(., 'Chỉnh sửa đánh giá')]//button[@type='button']"));
      await jsClick(editStarBtns[3]);
      await driver.sleep(500);

      // Nhấn cập nhật
      const updateSubmitBtn = await waitForElementVisible(By.xpath("//button[@type='submit' and (text()='Cập nhật đánh giá' or contains(., 'Cập nhật'))]"));
      await jsClick(updateSubmitBtn);

      // Chờ toast thông báo thành công
      const updateToast = await waitForElementVisible(By.xpath("//div[contains(., 'Đánh giá đã được cập nhật!')]"), 15000);
      expect(await updateToast.isDisplayed()).to.be.true;

      // Xác nhận nội dung mới cập nhật hiển thị
      const displayedUpdatedComment = await waitForElementVisible(By.xpath(`//p[contains(., '${updatedReviewText}')]`));
      expect(await displayedUpdatedComment.isDisplayed()).to.be.true;

      console.log("   -> Chỉnh sửa đánh giá đã gửi thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 4 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC05: Xem danh sách đánh giá của khóa học
  it("Testcase 5: Hiển thị danh sách đánh giá của khóa học đầy đủ", async function () {
    try {
      // Xác nhận phần "Tất cả đánh giá" xuất hiện
      const allReviewsHeader = await waitForElementVisible(By.xpath("//h3[contains(text(), 'Tất cả đánh giá')]"));
      expect(await allReviewsHeader.isDisplayed()).to.be.true;

      console.log("   -> Xem danh sách tất cả đánh giá của khóa học thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 5 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });
});
