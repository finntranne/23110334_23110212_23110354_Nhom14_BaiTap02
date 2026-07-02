import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { expect } from "chai";
import { execSync } from "child_process";
import { config } from "./config.js";

describe("UTE Tech - Bộ Kiểm Thử E2E Tính Năng Quản Trị Viên (Admin)", function () {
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

  async function jsClick(element) {
    await driver.executeScript("arguments[0].click();", element);
  }

  async function loginAs(email, password) {
    await driver.get(`${config.baseUrl}/login`);
    
    // Clear storage trước để chắc chắn không lưu phiên cũ
    await driver.executeScript("localStorage.clear(); sessionStorage.clear();");
    await driver.navigate().refresh();

    const emailInput = await waitForElementVisible(By.css("input[type='email']"));
    await emailInput.clear();
    await emailInput.sendKeys(email);

    const pwdInput = await waitForElementVisible(By.css("input[placeholder='Enter your password']"));
    await pwdInput.clear();
    await pwdInput.sendKeys(password);

    const loginBtn = await waitForElementVisible(By.css("button[type='submit']"));
    await jsClick(loginBtn);

    // Chờ URL chuyển khỏi trang login
    await driver.wait(until.urlContains(config.baseUrl), 15000);
    await driver.sleep(2000);
  }

  // TC01: Admin đăng nhập và truy cập trang Dashboard thống kê thành công
  it("Testcase 1: Admin truy cập Dashboard thống kê doanh thu và hoạt động thành công", async function () {
    await loginAs("admin@utetech.edu.vn", "Password123!");

    // Điều hướng vào trang quản trị tab Thống kê
    await driver.get(`${config.baseUrl}/admin/stats`);
    await driver.sleep(2000);

    try {
      // Xác nhận tiêu đề Dashboard và KPI Card hiển thị
      const statsTitle = await waitForElementVisible(By.xpath("//h1[contains(., 'Dashboard thống kê') or contains(., 'Thống kê')]"));
      expect(await statsTitle.isDisplayed()).to.be.true;

      const kpiCard = await waitForElementVisible(By.xpath("//p[contains(., 'Doanh thu') or contains(., 'Khách hàng') or contains(., 'Đơn hàng')]"));
      expect(await kpiCard.isDisplayed()).to.be.true;

      console.log("   -> Dashboard thống kê tải và hiển thị biểu đồ chính xác.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 1 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC02: Admin Quản lý mã giảm giá (CRUD mẫu - Tạo mã mới thành công)
  it("Testcase 2: Admin tạo mã giảm giá mới từ giao diện quản lý thành công", async function () {
    // Đảm bảo đã đăng nhập admin
    const currentUrl = await driver.getCurrentUrl();
    if (!currentUrl.includes("/admin")) {
      await loginAs("admin@utetech.edu.vn", "Password123!");
    }

    await driver.get(`${config.baseUrl}/admin/coupons`);
    await driver.sleep(2000);

    try {
      // Nhấn button Tạo mã mới (Dùng jsClick để tránh bị che bởi backdrop nếu có render lệch)
      const addBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Tạo mã mới')]"));
      await jsClick(addBtn);
      await driver.sleep(1000);

      // Tạo mã coupon động để tránh lỗi trùng khóa (Duplicate Key) giữa các lần chạy
      const dynamicCouponCode = "E2E" + Math.random().toString(36).substring(2, 8).toUpperCase();

      // Điền thông tin mã giảm giá mới sử dụng React input setter
      const codeInput = await waitForElementVisible(By.css("input[placeholder='VD: SUMMER2025']"));
      await setReactInputValue(codeInput, dynamicCouponCode);

      const valueInput = await waitForElementVisible(By.css("input[placeholder*='VD: 20']"));
      await setReactInputValue(valueInput, "50");

      const minOrderInput = await waitForElementVisible(By.css("input[placeholder='VD: 100000']"));
      await setReactInputValue(minOrderInput, "100000");

      const maxUsageInput = await waitForElementVisible(By.css("input[placeholder*='không giới hạn']"));
      await setReactInputValue(maxUsageInput, "50");

      const dateInput = await waitForElementVisible(By.css("input[type='date']"));
      await setReactInputValue(dateInput, "2026-12-31");

      // Nhấn nút Tạo mã (Sử dụng text()='Tạo mã' tuyệt đối để tránh collision với 'Tạo mã mới')
      const submitBtn = await waitForElementVisible(By.xpath("//button[text()='Tạo mã']"));
      await jsClick(submitBtn);
      await driver.sleep(2000);

      // Xác nhận mã mới xuất hiện trong bảng danh sách
      const newCouponSpan = await waitForElementVisible(By.xpath(`//span[contains(., '${dynamicCouponCode}')]`), 15000);
      expect(await newCouponSpan.isDisplayed()).to.be.true;

      console.log(`   -> Tạo mới mã giảm giá ${dynamicCouponCode} thành công từ giao diện quản trị.`);
    } catch (err) {
      console.log("=== DEBUG TESTCASE 2 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC03: Admin khóa tài khoản (Ban) học viên vi phạm và kiểm tra cấm đăng nhập
  it("Testcase 3: Admin khóa tài khoản học viên và xác nhận đăng nhập bị chặn thành công", async function () {
    // Đảm bảo đã đăng nhập admin
    const currentUrl = await driver.getCurrentUrl();
    if (!currentUrl.includes("/admin")) {
      await loginAs("admin@utetech.edu.vn", "Password123!");
    }

    await driver.get(`${config.baseUrl}/admin/users`);
    await driver.sleep(2000);

    try {
      // Tìm kiếm học viên cần khóa
      const searchInput = await waitForElementVisible(By.css("input[placeholder*='Tìm theo tên hoặc email']"));
      await setReactInputValue(searchInput, "student1@utetech.edu.vn");

      const searchBtn = await waitForElementVisible(By.xpath("//button[contains(text(), 'Tìm kiếm')]"));
      await jsClick(searchBtn);
      await driver.sleep(1500);

      // Nhấn Khóa tài khoản
      const banBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Khóa tài khoản')]"));
      await jsClick(banBtn);
      await driver.sleep(1000);

      // Xác nhận trong hộp thoại ConfirmModal (Dùng class from-red-500 đặc thù để tránh nhầm button sau backdrop)
      const confirmBanBtn = await waitForElementVisible(By.xpath("//button[contains(@class, 'from-red-500') and contains(., 'Khóa tài khoản')]"));
      await jsClick(confirmBanBtn);
      await driver.sleep(2000);

      // Xác nhận trạng thái hiển thị "Bị khóa"
      const statusBadge = await waitForElementVisible(By.xpath("//span[contains(., 'Bị khóa')]"), 15000);
      expect(await statusBadge.isDisplayed()).to.be.true;

      console.log("   -> Khóa tài khoản học viên student1 thành công.");

      // ---- BƯỚC XÁC MINH CẤM ĐĂNG NHẬP ----
      // Đăng xuất admin và cố gắng đăng nhập bằng student1
      await driver.get(`${config.baseUrl}/login`);
      await driver.executeScript("localStorage.clear(); sessionStorage.clear();");
      await driver.navigate().refresh();
      await driver.sleep(1000);

      const emailInput = await waitForElementVisible(By.css("input[type='email']"));
      await emailInput.clear();
      await emailInput.sendKeys("student1@utetech.edu.vn");

      const pwdInput = await waitForElementVisible(By.css("input[placeholder='Enter your password']"));
      await pwdInput.clear();
      await pwdInput.sendKeys("Password123!");

      const loginBtn = await waitForElementVisible(By.css("button[type='submit']"));
      await jsClick(loginBtn);
      await driver.sleep(2500);

      // Xác minh hiển thị thông báo lỗi bị khóa
      const errorMsg = await waitForElementVisible(By.css(".text-red-500"));
      const errorText = await errorMsg.getText();
      expect(errorText).to.match(/khóa|banned/i);

      // Xác minh vẫn ở lại trang login
      const currentUrlAfterBlock = await driver.getCurrentUrl();
      expect(currentUrlAfterBlock).to.include("/login");

      console.log("   -> Xác minh cấm đăng nhập học viên thành công.");

      // ---- MỞ KHÓA LẠI TÀI KHOẢN ----
      // Đăng nhập lại admin và mở khóa
      await loginAs("admin@utetech.edu.vn", "Password123!");
      await driver.get(`${config.baseUrl}/admin/users`);
      await driver.sleep(2000);

      const searchInput2 = await waitForElementVisible(By.css("input[placeholder*='Tìm theo tên hoặc email']"));
      await setReactInputValue(searchInput2, "student1@utetech.edu.vn");

      const searchBtn2 = await waitForElementVisible(By.xpath("//button[contains(text(), 'Tìm kiếm')]"));
      await jsClick(searchBtn2);
      await driver.sleep(1500);

      const unbanBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Mở khóa')]"));
      await jsClick(unbanBtn);
      await driver.sleep(1000);

      // Xác nhận mở khóa trong ConfirmModal
      const confirmUnbanBtn = await waitForElementVisible(By.xpath("//button[contains(@class, 'from-emerald-500') and contains(., 'Mở khóa')]"));
      await jsClick(confirmUnbanBtn);
      await driver.sleep(2000);

      const statusBadge2 = await waitForElementVisible(By.xpath("//span[contains(., 'Hoạt động')]"), 15000);
      expect(await statusBadge2.isDisplayed()).to.be.true;

      console.log("   -> Mở khóa tài khoản học viên student1 thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 3 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });
});
