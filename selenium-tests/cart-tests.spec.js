import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { expect } from "chai";
import { execSync } from "child_process";
import { config } from "./config.js";

describe("UTE Tech - Bộ Kiểm Thử E2E Tính Năng Giỏ Hàng (Cart)", function () {
  this.timeout(90000);

  let driver;

  before(async function () {
    // 1. Reset Database để bắt đầu kiểm thử sạch (Giỏ hàng rỗng)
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

  // TC01: Kiểm tra xem giỏ hàng mặc định rỗng sau khi seed
  it("Testcase 1: Xem giỏ hàng mặc định trống sau khi reset database", async function () {
    await driver.get(`${config.baseUrl}/cart`);
    await driver.sleep(2000);

    try {
      const emptyTitle = await waitForElementVisible(By.xpath("//h2[contains(., 'Giỏ hàng đang trống')]"));
      expect(await emptyTitle.isDisplayed()).to.be.true;

      console.log("   -> Giỏ hàng mặc định rỗng hoạt động chính xác.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 1 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC02: Thêm khóa học mới vào giỏ hàng thành công
  it("Testcase 2: Thêm khóa học Flutter vào giỏ hàng thành công", async function () {
    // Điều hướng vào trang chi tiết khóa học Flutter (chưa sở hữu)
    await driver.get(`${config.baseUrl}/course/lap-trinh-di-dong-flutter`);
    await driver.sleep(2000);

    try {
      // Tìm button Thêm vào giỏ hàng
      const addToCartBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Thêm vào giỏ hàng')]"));
      await jsClick(addToCartBtn);

      // Chờ thông báo toast thành công từ react-hot-toast
      const successToast = await waitForElementVisible(By.xpath("//div[contains(., 'Đã thêm vào giỏ hàng')]"), 10000);
      expect(await successToast.isDisplayed()).to.be.true;

      console.log("   -> Thêm khóa học vào giỏ hàng thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 2 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC03: Thêm khóa học đã tồn tại trong giỏ hàng báo lỗi
  it("Testcase 3: Thêm khóa học đã có trong giỏ hàng báo lỗi trùng lặp", async function () {
    await driver.get(`${config.baseUrl}/course/lap-trinh-di-dong-flutter`);
    await driver.sleep(2000);

    try {
      // Click thêm một lần nữa
      const addToCartBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Thêm vào giỏ hàng')]"));
      await jsClick(addToCartBtn);

      // Chờ thông báo lỗi từ react-hot-toast báo trùng lặp
      const errorToast = await waitForElementVisible(By.xpath("//div[contains(., 'tồn tại trong giỏ hàng') or contains(., 'đã có')]"), 10000);
      expect(await errorToast.isDisplayed()).to.be.true;

      console.log("   -> Thêm khóa học trùng lặp được chặn và báo lỗi chính xác.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 3 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC04: Xem chi tiết sản phẩm hiển thị trong giỏ hàng
  it("Testcase 4: Xem giỏ hàng hiển thị chính xác khóa học đã thêm", async function () {
    await driver.get(`${config.baseUrl}/cart`);
    await driver.sleep(2000);

    try {
      // Xác nhận tiêu đề và nội dung khóa học Flutter hiển thị
      const courseTitle = await waitForElementVisible(By.xpath("//h3[contains(., 'Flutter')]"));
      expect(await courseTitle.isDisplayed()).to.be.true;

      console.log("   -> Xem giỏ hàng hiển thị chính xác thông tin khóa học.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 4 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC05: Xóa sản phẩm khỏi giỏ hàng
  it("Testcase 5: Xóa khóa học khỏi giỏ hàng thành công", async function () {
    await driver.get(`${config.baseUrl}/cart`);
    await driver.sleep(2000);

    try {
      // Tìm nút Xóa (Trash icon button)
      const deleteBtn = await waitForElementVisible(By.xpath("//button[@title='Xóa khóa học' or contains(@class, 'hover:text-red-500')]"));
      await jsClick(deleteBtn);
      await driver.sleep(1000);

      // Chờ Confirm Modal hiển thị và click "Xóa ngay"
      const confirmDeleteBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Xóa ngay')]"));
      await jsClick(confirmDeleteBtn);

      // Chờ thông báo toast thành công
      const deleteToast = await waitForElementVisible(By.xpath("//div[contains(., 'Xóa khỏi giỏ hàng thành công') or contains(., 'thành công')]"), 10000);
      expect(await deleteToast.isDisplayed()).to.be.true;
      await driver.sleep(1000);

      // Xác minh giỏ hàng trống trở lại
      const emptyTitle = await waitForElementVisible(By.xpath("//h2[contains(., 'Giỏ hàng đang trống')]"));
      expect(await emptyTitle.isDisplayed()).to.be.true;

      console.log("   -> Xóa khóa học khỏi giỏ hàng thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 5 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });
});
