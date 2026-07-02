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

describe("UTE Tech - Bộ Kiểm Thử E2E Trình Phát Video & Tiến Độ Học Tập (Video & Progress)", function () {
  this.timeout(120000); // Tăng timeout cho luồng thanh toán và đồng bộ video

  let driver;
  let flutterCourseId;
  let studentUserId;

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
    await loginAs("student1@utetech.edu.vn", "Password123!");

    // 3. Mua khóa học Flutter E2E trước để mở khóa video bài giảng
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

  // Tiện ích lấy active lesson ID từ React fiber key của phần tử DOM
  async function getActiveLessonId() {
    return await driver.executeScript(() => {
      const el = document.querySelector(".border-l-blue-500");
      if (!el) return null;
      const fiberKey = Object.keys(el).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
      return fiberKey ? el[fiberKey].key : null;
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

    // Quay lại để lấy orderCode, txnRef và course ID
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

    // Lưu lại course ID của Flutter để các testcase sau sử dụng
    flutterCourseId = order.courseIds[0];

    // Lấy studentUserId từ localStorage để kiểm tra lưu trữ tiến độ
    studentUserId = await driver.executeScript(() => {
      const user = JSON.parse(localStorage.getItem('user'));
      return user ? (user.id || user._id) : null;
    });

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

  // TC01: Phát video thành công
  it("Testcase 1: Khởi động phát video bài học thành công (Tắt tiếng để tránh chặn Autoplay)", async function () {
    await driver.get(`${config.baseUrl}/learn/${flutterCourseId}`);
    await driver.sleep(4000);

    try {
      const video = await waitForElementVisible(By.id("main-video-player"));

      // Phát video đã tắt tiếng qua JavaScript để tránh bị Autoplay policy của Chrome chặn
      await driver.executeScript("arguments[0].muted = true; arguments[0].play();", video);
      await driver.sleep(2000);

      // Xác minh video không bị pause
      const isPaused = await driver.executeScript("return arguments[0].paused;", video);
      expect(isPaused).to.be.false;

      console.log("   -> Phát video thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 1 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC02: Tạm dừng video thành công
  it("Testcase 2: Tạm dừng phát video bài học thành công", async function () {
    try {
      const video = await driver.findElement(By.id("main-video-player"));

      // Tạm dừng video qua JavaScript
      await driver.executeScript("arguments[0].pause();", video);
      await driver.sleep(1000);

      // Xác minh video đã tạm dừng
      const isPaused = await driver.executeScript("return arguments[0].paused;", video);
      expect(isPaused).to.be.true;

      console.log("   -> Tạm dừng video thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 2 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC03: Chuyển sang bài học tiếp theo / bài học trước
  it("Testcase 3: Điều hướng chuyển đổi giữa bài tiếp theo và bài trước đó thành công", async function () {
    try {
      // Bấm nút Bài tiếp theo
      const nextBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Bài tiếp theo')]"));
      await jsClick(nextBtn);
      await driver.sleep(3000);

      // Xác minh tiêu đề bài học hiển thị mới (Bài học 1.2)
      const currentLessonHeader = await waitForElementVisible(By.css("h2.text-white"));
      const titleNext = await currentLessonHeader.getText();

      // Bấm nút Bài trước
      const prevBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Bài trước')]"));
      await jsClick(prevBtn);
      await driver.sleep(3000);

      // Xác minh tiêu đề bài học quay về ban đầu (Bài học 1.1)
      const currentLessonHeader2 = await waitForElementVisible(By.css("h2.text-white"));
      const titlePrev = await currentLessonHeader2.getText();

      expect(titleNext).to.not.equal(titlePrev);

      console.log("   -> Chuyển đổi bài học trước/sau thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 3 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC04: Đánh dấu hoàn thành bài học (bằng cách tua video về cuối)
  it("Testcase 4: Tua video bài học tới cuối để kích hoạt đánh dấu hoàn thành bài học tự động", async function () {
    try {
      const video = await driver.findElement(By.id("main-video-player"));

      // Thực hiện phát video đã tắt tiếng
      await driver.executeScript("arguments[0].muted = true; arguments[0].play();", video);
      await driver.sleep(500);

      // Tua video về giây cuối cùng (currentTime = duration - 0.5) để kích hoạt sự kiện onEnded tự động
      await driver.executeScript("arguments[0].currentTime = arguments[0].duration - 0.5;", video);
      await driver.sleep(2500); // Chờ sự kiện kết thúc video đồng bộ tiến độ

      // Xác nhận nút trạng thái chuyển thành "Đã hoàn thành"
      const completedDiv = await waitForElementVisible(By.xpath("//div[contains(., 'Đã hoàn thành')]"), 15000);
      expect(await completedDiv.isDisplayed()).to.be.true;

      console.log("   -> Tự động đánh dấu hoàn thành bài học thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 4 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC05: Lưu tiến độ học tập và khôi phục sau khi đăng nhập lại
  it("Testcase 5: Đồng bộ tiến độ xem video vào LocalStorage và khôi phục khi đăng nhập lại", async function () {
    // 1. Chọn bài học tiếp theo (bài học 1.2 chưa hoàn thành để test lưu time)
    const nextBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Bài tiếp theo')]"));
    await jsClick(nextBtn);
    await driver.sleep(3000);

    const activeLessonIdReal = await getActiveLessonId();
    expect(activeLessonIdReal).to.not.be.null;

    let savedLessonUrl = "";

    try {
      const video = await waitForElementVisible(By.id("main-video-player"));

      // Phát video đã tắt tiếng
      await driver.executeScript("arguments[0].muted = true; arguments[0].play();", video);
      await driver.sleep(1000);

      // Tua video đến giây thứ 10
      const targetResumeTime = 10;
      await driver.executeScript("arguments[0].currentTime = 10;", video);
      await driver.sleep(2000); // Chờ updateTime lưu vào localStorage

      // Lưu lại thông tin khóa học và bài học để đăng nhập lại
      savedLessonUrl = await driver.getCurrentUrl();

      // Kiểm tra LocalStorage đã ghi nhận tiến độ
      const progressKey = `video_time_${studentUserId}_${flutterCourseId}_${activeLessonIdReal}`;
      const localSavedTime = await driver.executeScript("return localStorage.getItem(arguments[0]);", progressKey);
      expect(parseFloat(localSavedTime)).to.be.closeTo(targetResumeTime, 3.0);

      console.log(`   -> Lưu tiến độ xem video bài học tại giây thứ: ${localSavedTime} thành công.`);

      // 2. ĐĂNG XUẤT VÀ ĐĂNG NHẬP LẠI (Chỉ xóa thông tin đăng nhập, giữ nguyên tiến độ trong LocalStorage)
      await driver.get(`${config.baseUrl}/login`);
      await driver.executeScript(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        sessionStorage.clear();
      });
      await driver.navigate().refresh();
      await driver.sleep(1000);

      // Đăng nhập lại
      await loginAs("student1@utetech.edu.vn", "Password123!");

      // Điều hướng quay lại trang học tập
      await driver.get(savedLessonUrl);
      await driver.sleep(4000);

      // Click chọn lại bài học 1.2 trong danh sách bài học để kích hoạt tải video 1.2
      const lesson12Element = await waitForElementVisible(By.xpath("//span[contains(text(), '1.2')]"));
      await jsClick(lesson12Element);
      await driver.sleep(2000);

      // Lấy thời gian hiện tại của trình phát video mới
      const newVideo = await waitForElementVisible(By.id("main-video-player"));

      // Chờ cho đến khi thời gian phát được khôi phục về gần giây thứ 10
      await driver.wait(async () => {
        const time = await driver.executeScript("return arguments[0].currentTime;", newVideo);
        return Math.abs(time - targetResumeTime) < 3.0;
      }, 10000, "Thời gian khôi phục không khớp với giây thứ 10 đã lưu");

      const restoredTime = await driver.executeScript("return arguments[0].currentTime;", newVideo);
      console.log(`   -> Khôi phục tiến độ xem video bài học tại giây thứ: ${restoredTime} thành công.`);
    } catch (err) {
      console.log("=== DEBUG TESTCASE 5 FAIL ===");
      console.log("Saved Lesson URL:", savedLessonUrl);
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      try {
        const logs = await driver.manage().logs().get("browser");
        console.log("Browser Logs:", JSON.stringify(logs, null, 2));
      } catch (logErr) {
        console.log("Could not fetch browser logs:", logErr.message);
      }
      console.log("=============================");
      throw err;
    }
  });
});
