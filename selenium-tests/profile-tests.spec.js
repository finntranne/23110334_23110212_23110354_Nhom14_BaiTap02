import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { expect } from "chai";
import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { config } from "./config.js";

describe("UTE Tech - Bộ Kiểm Thử E2E Tính Năng Trang Cá Nhân (Profile)", function () {
  this.timeout(90000);

  let driver;
  const mockImagePath = path.resolve("./mock-avatar.png");

  before(async function () {
    // 1. Tạo ảnh đại diện mock 1x1 pixel PNG để upload
    const base64Png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    fs.writeFileSync(mockImagePath, Buffer.from(base64Png, "base64"));
    console.log(`   -> Đã tạo ảnh mock avatar tại: ${mockImagePath}`);

    // 2. Reset Database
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

    // 3. Đăng nhập học viên lần đầu
    await loginAs("student1@utetech.edu.vn", "Password123!");
  });

  after(async function () {
    if (driver) {
      try {
        await driver.quit();
      } catch (err) {
        console.warn("   -> Cảnh báo khi tắt trình duyệt:", err.message);
      }
    }
    // Xóa ảnh mock avatar sau khi chạy xong trong try/catch để tránh lỗi EBUSY trên Windows
    try {
      if (fs.existsSync(mockImagePath)) {
        fs.unlinkSync(mockImagePath);
      }
    } catch (e) {
      console.warn("   -> Cảnh báo: File mock-avatar.png đang bị khóa bởi tiến trình khác, sẽ tự động được xóa sau.");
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
    const emailInput = await waitForElementVisible(By.css("input[type='email']"));
    await emailInput.clear();
    await emailInput.sendKeys(email);

    const pwdInput = await waitForElementVisible(By.css("input[placeholder='Enter your password']"));
    await pwdInput.clear();
    await pwdInput.sendKeys(password);

    const loginBtn = await waitForElementVisible(By.css("button[type='submit']"));
    await loginBtn.click();

    await driver.wait(until.urlIs(`${config.baseUrl}/`), 15000);
    await waitForElementVisible(By.css(".home-user-nav-tw button"), 15000);
    await driver.sleep(1500);
  }

  // Helper tự phục hồi phiên đăng nhập và điều hướng đến /profile
  async function ensureLoggedInAndOnProfile() {
    const currentUrl = await driver.getCurrentUrl();
    if (currentUrl.includes("/login")) {
      console.log("   -> Phát hiện phiên đăng nhập bị mất, tiến hành đăng nhập lại...");
      const emailInput = await waitForElementVisible(By.css("input[type='email']"));
      await emailInput.clear();
      await emailInput.sendKeys("student1@utetech.edu.vn");

      const pwdInput = await waitForElementVisible(By.css("input[placeholder='Enter your password']"));
      await pwdInput.clear();
      await pwdInput.sendKeys("Password123!");

      const loginBtn = await waitForElementVisible(By.css("button[type='submit']"));
      await loginBtn.click();

      await driver.wait(until.urlIs(`${config.baseUrl}/`), 15000);
      await driver.sleep(1000);
    }
    
    const url = await driver.getCurrentUrl();
    if (!url.includes("/profile")) {
      await driver.get(`${config.baseUrl}/profile`);
      await driver.sleep(2000);
    }
  }

  // TC01: Xem thông tin cá nhân
  it("Testcase 1: Xem thông tin cá nhân hiển thị chính xác", async function () {
    await ensureLoggedInAndOnProfile();

    try {
      const emailText = await waitForElementVisible(By.xpath("//p[contains(text(), 'student1@utetech.edu.vn')]"));
      expect(await emailText.isDisplayed()).to.be.true;

      const titleText = await waitForElementVisible(By.xpath("//h2[contains(., 'Thông Tin Cá Nhân')]"));
      expect(await titleText.isDisplayed()).to.be.true;

      console.log("   -> Xem thông tin cá nhân hiển thị chính xác.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 1 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC02: Cập nhật họ tên thành công
  it("Testcase 2: Cập nhật họ tên mới thành công", async function () {
    await ensureLoggedInAndOnProfile();

    try {
      // Bấm nút Chỉnh sửa
      const editBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Chỉnh sửa')]"));
      await jsClick(editBtn);
      await driver.sleep(1000);

      // Nhập họ tên mới
      const nameInput = await waitForElementVisible(By.css("input[name='fullName']"));
      const newName = "Học Viên Đẹp Trai UTE";
      await setReactInputValue(nameInput, newName);

      // Điền số điện thoại và địa chỉ hợp lệ để vượt qua Joi validation của backend
      const phoneInput = await waitForElementVisible(By.css("input[name='phone']"));
      await setReactInputValue(phoneInput, "0987654321");

      const addressInput = await waitForElementVisible(By.css("textarea[name='address']"));
      await setReactInputValue(addressInput, "123 Vo Van Ngan, Thu Duc");

      // Bấm Lưu Thay Đổi
      const saveBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Lưu Thay Đổi')]"));
      await jsClick(saveBtn);
      await driver.sleep(3000);

      // Xác nhận họ tên mới được cập nhật trên banner
      const bannerName = await waitForElementVisible(By.xpath(`//h1[contains(., '${newName}')]`), 15000);
      expect(await bannerName.isDisplayed()).to.be.true;

      console.log("   -> Cập nhật họ tên mới thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 2 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC03: Cập nhật ảnh đại diện thành công
  it("Testcase 3: Cập nhật ảnh đại diện mới thành công", async function () {
    await ensureLoggedInAndOnProfile();

    try {
      // Bấm nút Chỉnh sửa
      const editBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Chỉnh sửa')]"));
      await jsClick(editBtn);
      await driver.sleep(1000);

      // Đảm bảo họ tên, số điện thoại và địa chỉ hợp lệ để vượt qua Joi validation
      const nameInput = await waitForElementVisible(By.css("input[name='fullName']"));
      await setReactInputValue(nameInput, "Học Viên Đẹp Trai UTE");

      const phoneInput = await waitForElementVisible(By.css("input[name='phone']"));
      await setReactInputValue(phoneInput, "0987654321");

      const addressInput = await waitForElementVisible(By.css("textarea[name='address']"));
      await setReactInputValue(addressInput, "123 Vo Van Ngan, Thu Duc");

      // Lấy thẻ input file, chuyển visibility về block để selenium sendKeys
      const fileInput = await driver.findElement(By.css("input[type='file']"));
      await driver.executeScript("arguments[0].style.display = 'block'; arguments[0].style.visibility = 'visible';", fileInput);
      await fileInput.sendKeys(mockImagePath);
      await driver.sleep(2000);

      // Bấm Lưu Thay Đổi
      const saveBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Lưu Thay Đổi')]"));
      await jsClick(saveBtn);
      await driver.sleep(4000);

      // Xác nhận ảnh đại diện được cập nhật (tìm img trong banner)
      const bannerAvatar = await waitForElementVisible(By.css("div.rounded-full img"));
      const srcAttr = await bannerAvatar.getAttribute("src");
      expect(srcAttr).to.not.be.empty;

      console.log("   -> Cập nhật ảnh đại diện mới thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 3 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });

  // TC04: Đổi mật khẩu tài khoản thành công
  it("Testcase 4: Thay đổi mật khẩu tài khoản thành công", async function () {
    await ensureLoggedInAndOnProfile();

    try {
      // Chuyển sang Tab Đổi Mật Khẩu (Dùng Mật Khẩu để tránh lỗi bảng mã ký tự Đ)
      const pwdTabBtn = await waitForElementVisible(By.xpath("//button[contains(., 'Mật Khẩu')]"));
      await jsClick(pwdTabBtn);
      await driver.sleep(1500);

      // Điền mật khẩu hiện tại và mật khẩu mới
      const oldPwdInput = await waitForElementVisible(By.css("input[name='oldPassword']"));
      await setReactInputValue(oldPwdInput, "Password123!");

      const newPwdInput = await waitForElementVisible(By.css("input[name='newPassword']"));
      await setReactInputValue(newPwdInput, "Password123@@");

      const confirmPwdInput = await waitForElementVisible(By.css("input[name='confirmPassword']"));
      await setReactInputValue(confirmPwdInput, "Password123@@");

      // Bấm nút Đổi Mật Khẩu submit
      const submitBtn = await waitForElementVisible(By.xpath("//form//button[@type='submit' and contains(., 'Mật Khẩu')]"));
      await jsClick(submitBtn);
      await driver.sleep(3000);

      // Xác nhận thông báo đổi mật khẩu thành công hiển thị
      const successAlert = await waitForElementVisible(By.xpath("//div[contains(@class, 'bg-emerald-50') or contains(., 'thành công') or contains(., 'success')]"), 15000);
      expect(await successAlert.isDisplayed()).to.be.true;

      console.log("   -> Đổi mật khẩu tài khoản thành công.");
    } catch (err) {
      console.log("=== DEBUG TESTCASE 4 FAIL ===");
      const bodyText = await driver.findElement(By.css("body")).getText();
      console.log(bodyText);
      console.log("=============================");
      throw err;
    }
  });
});
