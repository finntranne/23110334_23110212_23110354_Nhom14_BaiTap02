import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { expect } from "chai";
import { execSync } from "child_process";
import { config } from "./config.js";

describe("UTE Tech - Bộ Kiểm Thử E2E Tính Năng Học Viên", function () {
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

    // 2. Đăng nhập với tài khoản học viên mẫu
    await driver.get(`${config.baseUrl}/login`);
    
    const emailInput = await waitForElementVisible(By.css("input[type='email']"));
    await emailInput.clear();
    await emailInput.sendKeys("student1@utetech.edu.vn");

    const pwdInput = await waitForElementVisible(By.css("input[placeholder='Enter your password']"));
    await pwdInput.clear();
    await pwdInput.sendKeys("Password123!");

    const loginBtn = await waitForElementVisible(By.css("button[type='submit']"));
    await loginBtn.click();

    await driver.wait(until.urlIs(`${config.baseUrl}/`), 15000);
    await waitForElementVisible(By.css(".home-user-nav-tw button"), 15000);
    await driver.sleep(1500);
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

  // Helper đặt giá trị input/textarea kích hoạt React onChange chuẩn xác nhất
  async function setReactInputValue(element, value) {
    await driver.executeScript((el, val) => {
      const prototype = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, element, value);
  }

  // TC01: Học viên đăng nhập và truy cập trang học tập
  it("Testcase 1: Học viên truy cập danh sách khóa học và vào học thành công", async function () {
    await driver.get(`${config.baseUrl}/my-courses`);
    await driver.sleep(2000);

    try {
      // Chờ các khóa học của tôi hiển thị
      const courseCard = await waitForElementVisible(By.xpath("//h3[contains(text(), 'React.js Pro') or contains(text(), 'React.js')]"));
      expect(await courseCard.isDisplayed()).to.be.true;

      // Nhấn vào nút "Tiếp tục học" hoặc "Xem lại khóa học" hoặc "Vào học" (cả dạng a/button)
      const learnBtn = await waitForElementVisible(By.xpath("//*[contains(text(), 'Tiếp tục học') or contains(text(), 'Xem lại') or contains(text(), 'Vào học')]"));
      await learnBtn.click();

      // Chờ chuyển hướng tới trang học tập
      await driver.wait(until.urlContains("/learn/"), 15000);
      await driver.sleep(2000);

      // Xác nhận tiêu đề bài học được hiển thị
      const lessonTitle = await waitForElementVisible(By.css("h2"));
      const text = await lessonTitle.getText();
      expect(text).to.not.be.empty;

      console.log(`   -> Học viên vào học thành công. Bài học hiện tại: ${text}`);
    } catch (err) {
      console.log("=== DEBUG TESTCASE 1 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC02: Học viên đặt câu hỏi Q&A cho giảng viên trong bài học
  it("Testcase 2: Học viên đặt câu hỏi Q&A cho giảng viên thành công", async function () {
    // Đảm bảo trình duyệt đang ở trang học tập
    const currentUrl = await driver.getCurrentUrl();
    if (!currentUrl.includes("/learn/")) {
      await driver.get(`${config.baseUrl}/my-courses`);
      const learnBtn = await waitForElementVisible(By.xpath("//*[contains(text(), 'Tiếp tục học') or contains(text(), 'Xem lại') or contains(text(), 'Vào học')]"));
      await learnBtn.click();
      await driver.wait(until.urlContains("/learn/"), 15000);
      await driver.sleep(2000);
    }

    try {
      // Click mở hộp thoại Hỏi đáp Q&A lần 1
      const qaBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Hỏi đáp')]"));
      await qaBtn.click();
      await driver.sleep(1500);

      // Chờ ô nhập nội dung câu hỏi
      const textarea = await waitForElementVisible(By.css("textarea[placeholder*='Bạn có thắc mắc gì']"));
      const testQuestion = "Selenium Test Question: Làm sao để cấu hình môi trường deploy dự án React thực chiến?";
      await setReactInputValue(textarea, testQuestion);

      // Nhấn nút Gửi câu hỏi
      const sendBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Gửi câu hỏi')]"));
      await sendBtn.click();

      // Khi gửi thành công, modal sẽ tự động đóng lại (chờ modal đóng)
      await driver.wait(until.stalenessOf(textarea), 10000);
      await driver.sleep(1000);

      // Mở lại hộp thoại Hỏi đáp Q&A để kiểm tra câu hỏi hiển thị
      const qaBtn2 = await waitForElementVisible(By.xpath("//button[contains(., 'Hỏi đáp')]"));
      await qaBtn2.click();
      await driver.sleep(1500);

      // Chờ câu hỏi mới hiển thị trong danh sách hỏi đáp bằng contains(., ...)
      const newQuestionCard = await waitForElementVisible(By.xpath(`//p[contains(., '${testQuestion}')]`), 15000);
      expect(await newQuestionCard.isDisplayed()).to.be.true;

      // Đóng hộp thoại Hỏi đáp
      const closeBtn = await waitForElementVisible(By.xpath("//button[text()='✕']"));
      await closeBtn.click();
      await driver.sleep(1000);

      console.log("   -> Học viên gửi câu hỏi Q&A thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 2 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC03: Học viên viết và chỉnh sửa đánh giá khóa học công khai
  it("Testcase 3: Học viên chỉnh sửa đánh giá khóa học đã mua thành công", async function () {
    // Chuyển hướng tới trang chi tiết khóa học React.js Pro
    await driver.get(`${config.baseUrl}/course/reactjs-pro-toan-dien`);
    await driver.sleep(2000);

    try {
      // Cuộn xuống phần viết/chỉnh sửa đánh giá
      const editReviewBtn = await waitForElementVisible(By.xpath("//button[contains(text(), 'Chỉnh sửa đánh giá')]"));
      await driver.executeScript("arguments[0].scrollIntoView({block: 'center'});", editReviewBtn);
      await driver.sleep(1000);
      await editReviewBtn.click();

      // Chờ ô chỉnh sửa đánh giá hiển thị
      const commentInput = await waitForElementVisible(By.css("textarea#edit-review-comment"));
      const newComment = "Khóa học React.js Pro tuyệt hảo, được cập nhật HLS streaming và nhiều dự án rất sâu sắc!";
      await setReactInputValue(commentInput, newComment);

      // Nhấn "Cập nhật đánh giá"
      const updateBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Cập nhật đánh giá')]"));
      await updateBtn.click();
      await driver.sleep(2500);

      // Xác nhận bình luận đã được cập nhật hiển thị trên trang chi tiết (sử dụng contains(., ...))
      const updatedReviewText = await waitForElementVisible(By.xpath(`//p[contains(., '${newComment}')]`), 15000);
      expect(await updatedReviewText.isDisplayed()).to.be.true;

      console.log("   -> Chỉnh sửa và cập nhật đánh giá khóa học thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 3 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });
});
