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

describe("UTE Tech - Bộ Kiểm Thử E2E Tính Năng Khóa Học Của Tôi (My Courses)", function () {
  this.timeout(90000);

  let driver;

  before(async function () {
    // 1. Reset Database để bắt đầu kiểm thử sạch
    console.log("   -> Đang chuẩn bị môi trường kiểm thử (Database Seeding)...");
    try {
      execSync("npm run seed", { cwd: "../backend", stdio: "ignore" });
      console.log("   -> Môi trường kiểm thử đã được chuẩn bị thành công.");
    } catch (err) {
      console.warn("   -> Cảnh báo: Không thể seed DB tự động:", err.message);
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
    await driver.get(`${config.baseUrl}/login`);
    const emailInput = await waitForElementVisible(By.css("input[type='email']"));
    await emailInput.clear();
    await emailInput.sendKeys("student1@utetech.edu.vn");

    const pwdInput = await waitForElementVisible(By.css("input[placeholder='Enter your password']"));
    await pwdInput.clear();
    await pwdInput.sendKeys("Password123!");

    const loginBtn = await waitForElementVisible(By.css("button[type='submit']"));
    await jsClick(loginBtn);

    await driver.wait(until.urlContains(config.baseUrl), 15000);
    await waitForElementVisible(By.css(".home-user-nav-tw button"), 15000);
    await driver.sleep(1500);

    // 3. Tiến hành mua khóa học Flutter trước khi truy cập trang "Khóa học của tôi"
    await purchaseFlutterCourseE2E();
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

    // Chọn VNPay
    const label = await driver.findElement(By.xpath("//input[@value='vnpay']/ancestor::label"));
    await jsClick(label);
    await driver.sleep(500);

    // Bấm Thanh toán ngay
    const payBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Thanh toán ngay')]"));
    await jsClick(payBtn);
    await driver.sleep(2500);

    // Quay lại để lấy orderCode và txnRef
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

    console.log(`   -> [E2E Purchase] Giả lập VNPay callback cho txnRef: ${txnRef}`);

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

    // Chờ màn hình thanh toán thành công xuất hiện
    await waitForElementVisible(By.xpath("//h2[contains(text(), 'Thanh toán thành công')]"), 20000);
    console.log("   -> [E2E Purchase] Mua khóa học Flutter thành công qua VNPay.");
  }

  // Tiện ích: Lấy toàn bộ danh sách khóa học từ API của hệ thống
  async function getAllCourses() {
    return await driver.executeAsyncScript((callback) => {
      fetch('http://localhost:3000/api/courses')
      .then(res => res.json())
      .then(data => {
        const coursesArr = data.data && data.data.courses ? data.data.courses : (data.data || []);
        callback(coursesArr);
      })
      .catch(() => callback([]));
    });
  }

  // TC01: Hiển thị danh sách khóa học đã mua
  it("Testcase 1: Hiển thị danh sách khóa học đã mua chính xác (Bao gồm khóa học Flutter vừa mua)", async function () {
    await driver.get(`${config.baseUrl}/my-courses`);
    await driver.sleep(2000);

    try {
      // Xác nhận khóa học Flutter vừa mua hiển thị trong danh sách đã mua
      const flutterCardTitle = await waitForElementVisible(By.xpath("//h3[contains(., 'Flutter')]"));
      expect(await flutterCardTitle.isDisplayed()).to.be.true;

      console.log("   -> Danh sách khóa học đã mua hiển thị chính xác.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 1 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC02: Truy cập khóa học đã mua thành công
  it("Testcase 2: Truy cập khóa học đã mua chuyển hướng đến trang học tập thành công", async function () {
    await driver.get(`${config.baseUrl}/my-courses`);
    await driver.sleep(2000);

    try {
      // Bấm nút "Tiếp tục học" của khóa học Flutter vừa mua
      const flutterResumeBtn = await waitForElementVisible(By.xpath("//h3[contains(., 'Flutter')]/ancestor::div[contains(@class, 'bg-white') or contains(@class, 'overflow-hidden')]//a[contains(., 'Tiếp tục học') or contains(., 'Xem lại')]"));
      await jsClick(flutterResumeBtn);
      await driver.sleep(2000);

      // Xác nhận chuyển hướng vào URL learn
      const currentUrl = await driver.getCurrentUrl();
      expect(currentUrl).to.include("/learn/");

      // Xác nhận sidebar "Nội dung khóa học" hiển thị
      const sidebarTitle = await waitForElementVisible(By.xpath("//h3[contains(., 'Nội dung khóa học')]"));
      expect(await sidebarTitle.isDisplayed()).to.be.true;

      console.log("   -> Truy cập khóa học đã mua thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 2 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC03: Truy cập khóa học chưa mua bị chặn / khóa bài học
  it("Testcase 3: Truy cập khóa học chưa mua hiển thị trạng thái khóa bài học", async function () {
    // Lấy ID của khóa học chưa mua (Python) từ API
    const courses = await getAllCourses();
    const pythonCourse = courses.find(c => c.slug === "khoa-hoc-du-lieu-python");
    expect(pythonCourse).to.not.be.undefined;

    const pythonId = pythonCourse._id || pythonCourse.id;

    // Truy cập trực tiếp trang học tập của Python
    await driver.get(`${config.baseUrl}/learn/${pythonId}`);
    await driver.sleep(2000);

    try {
      // Tìm bài học bị khóa (có icon Lock)
      const lockIcon = await waitForElementVisible(By.css("svg.text-slate-600"));
      expect(await lockIcon.isDisplayed()).to.be.true;

      // Click vào bài học bị khóa
      const lockedLessonItem = await driver.findElement(By.xpath("//div[contains(@class, 'opacity-60')]"));
      await jsClick(lockedLessonItem);
      await driver.sleep(1000);

      // Xác nhận toast hiển thị thông báo yêu cầu đăng ký
      const errorToast = await waitForElementVisible(By.xpath("//div[contains(., 'đăng ký khóa học') or contains(., 'mở khóa')]"), 10000);
      expect(await errorToast.isDisplayed()).to.be.true;

      console.log("   -> Truy cập khóa học chưa mua bị chặn bài học thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 3 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC04: Tiếp tục học từ bài học khác trong khóa học
  it("Testcase 4: Chọn học các bài học khác nhau trong chương trình giảng dạy thành công", async function () {
    // Quay lại khóa học đã mua (Flutter)
    await driver.get(`${config.baseUrl}/my-courses`);
    await driver.sleep(2000);

    const flutterResumeBtn = await waitForElementVisible(By.xpath("//h3[contains(., 'Flutter')]/ancestor::div[contains(@class, 'bg-white') or contains(@class, 'overflow-hidden')]//a[contains(., 'Tiếp tục học') or contains(., 'Xem lại')]"));
    await jsClick(flutterResumeBtn);
    await driver.sleep(2000);

    try {
      // Tìm tất cả các bài học trong DOM (bao gồm cả active và inactive)
      let lessons = await driver.findElements(By.xpath("//span[contains(@class, 'text-slate-350') or contains(@class, 'text-blue-400') or contains(@class, 'text-blue-450')]"));
      
      // Nếu chưa có bài học nào hiển thị (do các section bị đóng), hãy tự động click mở rộng toàn bộ các Section
      if (lessons.length <= 1) {
        const headers = await driver.findElements(By.xpath("//h4[contains(., 'Chương')]/ancestor::button"));
        for (const header of headers) {
          await jsClick(header);
          await driver.sleep(500);
        }
        lessons = await driver.findElements(By.xpath("//span[contains(@class, 'text-slate-350') or contains(@class, 'text-blue-400') or contains(@class, 'text-blue-450')]"));
      }

      expect(lessons.length).to.be.greaterThan(1);
      
      const secondLessonTitle = await lessons[1].getText();
      await jsClick(lessons[1]);
      await driver.sleep(2500);

      // Xác minh tiêu đề bài học hiển thị thay đổi khớp với bài học đã chọn
      const currentLessonHeader = await waitForElementVisible(By.css("h2.text-white"));
      const currentTitle = await currentLessonHeader.getText();
      expect(currentTitle).to.include(secondLessonTitle);

      console.log("   -> Tiếp tục học các bài học tiếp theo thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 4 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });
});
