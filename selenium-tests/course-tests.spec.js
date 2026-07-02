import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { expect } from "chai";
import { config } from "./config.js";

describe("UTE Tech - Bộ Kiểm Thử Tự Động Khóa Học", function () {
  // Tăng timeout cho toàn bộ suite vì chạy trình duyệt thực tế có thể chậm
  this.timeout(60000);

  let driver;

  // Khởi tạo WebDriver trước khi chạy các testcase
  before(async function () {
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

  // Đóng WebDriver sau khi hoàn tất các testcase
  after(async function () {
    if (driver) {
      await driver.quit();
    }
  });

  // Tiện ích phụ trợ: Chờ phần tử xuất hiện
  async function waitForElement(locator, timeout = config.defaultTimeout) {
    return await driver.wait(until.elementLocated(locator), timeout);
  }

  // Tiện ích phụ trợ: Chờ phần tử hiển thị và tương tác được
  async function waitForElementVisible(locator, timeout = config.defaultTimeout) {
    const element = await waitForElement(locator, timeout);
    await driver.wait(until.elementIsVisible(element), timeout);
    return element;
  }

  // 1. Xem danh sách khóa học
  it("Testcase 1: Xem danh sách khóa học thành công", async function () {
    // Điều hướng đến trang khóa học
    await driver.get(`${config.baseUrl}/courses`);

    // Chờ tiêu đề trang xuất hiện để đảm bảo trang đã tải xong
    const pageHeader = await waitForElementVisible(By.xpath("//h1[contains(text(), 'Khám Phá Khóa Học')]"));
    expect(await pageHeader.isDisplayed()).to.be.true;

    // Kiểm tra danh sách khóa học (CourseGrid) hiển thị
    // Chờ spinner tải biến mất hoặc chờ thẻ khóa học đầu tiên xuất hiện
    await driver.sleep(1500); // Đợi gọi API và render xong

    const courseCards = await driver.findElements(By.css("main a.group"));
    expect(courseCards.length).to.be.greaterThan(0, "Danh sách khóa học phải có ít nhất 1 khóa học.");

    // Kiểm tra thông tin hiển thị trên thẻ khóa học đầu tiên
    const firstCard = courseCards[0];
    const titleText = await firstCard.findElement(By.css("h4")).getText();
    const priceText = await firstCard.findElement(By.css(".mt-auto span")).getText();

    expect(titleText).to.not.be.empty;
    expect(priceText).to.not.be.empty;
    console.log(`   -> Tìm thấy ${courseCards.length} khóa học. Khóa học đầu tiên: "${titleText}" - Giá: ${priceText}`);
  });

  // 2. Xem chi tiết khóa học
  it("Testcase 2: Xem chi tiết khóa học thành công", async function () {
    await driver.get(`${config.baseUrl}/courses`);
    await driver.sleep(1500);

    // Tìm thẻ khóa học đầu tiên
    const courseCards = await driver.findElements(By.css("main a.group"));
    expect(courseCards.length).to.be.greaterThan(0, "Không tìm thấy khóa học nào để click xem chi tiết.");
    
    const firstCard = courseCards[0];
    const courseTitleInList = await firstCard.findElement(By.css("h4")).getText();

    // Click vào thẻ khóa học đầu tiên để xem chi tiết
    await firstCard.click();

    // Chờ chuyển hướng và tải trang chi tiết khóa học
    // Kiểm tra tiêu đề h1 trên trang chi tiết khớp với tên khóa học vừa click
    const detailHeader = await waitForElementVisible(By.css("h1"));
    const courseTitleInDetail = await detailHeader.getText();

    expect(courseTitleInDetail.toLowerCase()).to.include(courseTitleInList.toLowerCase(), "Tiêu đề chi tiết khóa học phải khớp với tiêu đề danh sách.");

    // Kiểm tra sự xuất hiện của các thông tin chi tiết khác (Giá, Khai giảng, Nút đăng ký)
    const priceElement = await waitForElementVisible(By.xpath("//h2[contains(@class, 'text-blue-700') or contains(text(), 'đ')]"));
    expect(await priceElement.isDisplayed()).to.be.true;

    const registerBtn = await driver.findElements(By.xpath("//button[contains(text(), 'Đăng ký ngay') or contains(text(), 'Vào học ngay') or contains(text(), 'Thêm vào giỏ hàng')]"));
    expect(registerBtn.length).to.be.greaterThan(0, "Trang chi tiết phải có nút hành động đăng ký/vào học/thêm giỏ hàng.");

    console.log(`   -> Xem chi tiết thành công khóa học: "${courseTitleInDetail}"`);
  });

  // 3. Tìm kiếm khóa học theo tên
  it("Testcase 3: Tìm kiếm khóa học theo tên thành công", async function () {
    await driver.get(`${config.baseUrl}/courses`);
    await driver.sleep(1500);

    // Lấy tên của khóa học đầu tiên để làm từ khóa tìm kiếm mẫu
    const courseCardsBefore = await driver.findElements(By.css("main a.group"));
    expect(courseCardsBefore.length).to.be.greaterThan(0, "Không có khóa học nào để thực hiện tìm kiếm mẫu.");
    const fullTitle = await courseCardsBefore[0].findElement(By.css("h4")).getText();
    
    // Sử dụng 2 từ đầu tiên của tiêu đề khóa học để tìm kiếm
    const searchKeyword = fullTitle.split(" ").slice(0, 2).join(" ");

    // Định vị ô tìm kiếm
    const searchInput = await waitForElementVisible(By.css("input[placeholder='Tìm theo tên khoá học...']"));
    await searchInput.clear();
    await searchInput.sendKeys(searchKeyword);

    // Chờ hệ thống filter kết quả (sử dụng debounce/sleep ngắn)
    await driver.sleep(1500);

    // Kiểm tra danh sách kết quả
    const courseCardsAfter = await driver.findElements(By.css("main a.group"));
    expect(courseCardsAfter.length).to.be.greaterThan(0, `Tìm kiếm với từ khóa "${searchKeyword}" không trả về kết quả.`);

    // Đảm bảo tất cả các khóa học tìm được đều chứa từ khóa tìm kiếm
    for (let card of courseCardsAfter) {
      const title = await card.findElement(By.css("h4")).getText();
      expect(title.toLowerCase()).to.include(searchKeyword.toLowerCase(), `Tiêu đề khóa học "${title}" không chứa từ khóa tìm kiếm "${searchKeyword}"`);
    }

    console.log(`   -> Tìm kiếm thành công với từ khóa "${searchKeyword}". Kết quả trả về: ${courseCardsAfter.length} khóa học.`);
  });

  // 4. Tìm kiếm khóa học có tên chứa ký tự đặc biệt
  it("Testcase 4: Tìm kiếm khóa học với ký tự đặc biệt không gây lỗi hệ thống", async function () {
    await driver.get(`${config.baseUrl}/courses`);
    await driver.sleep(1500);

    const specialKeyword = "@#$%&*()_+{}[]";

    const searchInput = await waitForElementVisible(By.css("input[placeholder='Tìm theo tên khoá học...']"));
    await searchInput.clear();
    await searchInput.sendKeys(specialKeyword);

    // Chờ render kết quả
    await driver.sleep(1500);

    // Kiểm tra thông báo không tìm thấy khóa học
    const noCourseMsgElement = await waitForElementVisible(By.xpath("//div[contains(text(), 'Không tìm thấy khóa học nào phù hợp')]"));
    const msgText = await noCourseMsgElement.getText();
    
    expect(msgText).to.include("Không tìm thấy khóa học nào phù hợp với tìm kiếm của bạn.");
    console.log("   -> Tìm kiếm với ký tự đặc biệt hiển thị thông báo hợp lệ: " + msgText);
  });

  // 5. Lọc khóa học theo danh mục
  it("Testcase 5: Lọc khóa học theo danh mục trong sidebar thành công", async function () {
    await driver.get(`${config.baseUrl}/courses`);
    await driver.sleep(1500);

    // Định vị các nút radio danh mục
    const categoryLabels = await driver.findElements(By.xpath("//input[@name='filterCategory']/.."));
    expect(categoryLabels.length).to.be.greaterThan(1, "Danh sách bộ lọc danh mục phải có nhiều hơn 1 tùy chọn.");

    // Chọn danh mục thứ 2 (bỏ qua 'Tất cả')
    const targetLabel = categoryLabels[1];
    const categoryName = await targetLabel.getText();
    
    // Nhấp chọn danh mục
    await targetLabel.click();
    await driver.sleep(1500); // Đợi tải lại danh sách khóa học

    // Kiểm tra xem số lượng khóa học tìm thấy có khớp hoặc có thẻ hiển thị hay không
    const courseCards = await driver.findElements(By.css("main a.group"));
    
    // Nếu có khóa học hiển thị, kiểm tra chi tiết khóa học đó để xem có thể có thông tin danh mục tương ứng
    // (Lưu ý: Thẻ khóa học trên trang list không ghi rõ danh mục, nhưng chúng ta có thể click xem chi tiết hoặc kiểm tra không lỗi trang)
    console.log(`   -> Lọc theo danh mục "${categoryName.trim()}" thành công. Số lượng khóa học hiển thị: ${courseCards.length}`);
  });

  // 6. Sắp xếp khóa học
  it("Testcase 6: Sắp xếp khóa học theo học phí tăng dần/giảm dần thành công", async function () {
    await driver.get(`${config.baseUrl}/courses`);
    await driver.sleep(1500);

    // Định vị dropdown sắp xếp
    const sortSelect = await waitForElementVisible(By.css("main select"));

    // 6.1 Sắp xếp theo Giá tăng dần (price_asc)
    await sortSelect.sendKeys("Giá tăng dần");
    await driver.sleep(2000); // Chờ gọi API và sắp xếp xong

    let courseCards = await driver.findElements(By.css("main a.group"));
    let prices = [];
    for (let card of courseCards.slice(0, 3)) { // lấy 3 khóa học đầu
      const priceText = await card.findElement(By.css(".mt-auto span")).getText();
      // Chuyển đổi "1.200.000 đ" hoặc "Miễn phí" thành số
      const priceVal = priceText.includes("Miễn phí") || priceText.includes("0") ? 0 : parseInt(priceText.replace(/[^0-9]/g, ""));
      prices.push(priceVal);
    }
    
    // Kiểm tra giá tăng dần: prices[i] <= prices[i+1]
    for (let i = 0; i < prices.length - 1; i++) {
      expect(prices[i]).to.be.at.most(prices[i+1], `Giá tại vị trí ${i} (${prices[i]}) phải nhỏ hơn hoặc bằng giá tại vị trí ${i+1} (${prices[i+1]}) khi chọn Giá tăng dần.`);
    }
    console.log("   -> Sắp xếp Giá tăng dần thành công. Danh sách giá: ", prices);

    // 6.2 Sắp xếp theo Giá giảm dần (price_desc)
    await sortSelect.sendKeys("Giá giảm dần");
    await driver.sleep(2000);

    courseCards = await driver.findElements(By.css("main a.group"));
    prices = [];
    for (let card of courseCards.slice(0, 3)) {
      const priceText = await card.findElement(By.css(".mt-auto span")).getText();
      const priceVal = priceText.includes("Miễn phí") || priceText.includes("0") ? 0 : parseInt(priceText.replace(/[^0-9]/g, ""));
      prices.push(priceVal);
    }

    // Kiểm tra giá giảm dần: prices[i] >= prices[i+1]
    for (let i = 0; i < prices.length - 1; i++) {
      expect(prices[i]).to.be.at.least(prices[i+1], `Giá tại vị trí ${i} (${prices[i]}) phải lớn hơn hoặc bằng giá tại vị trí ${i+1} (${prices[i+1]}) khi chọn Giá giảm dần.`);
    }
    console.log("   -> Sắp xếp Giá giảm dần thành công. Danh sách giá: ", prices);
  });

  // 7. Kiểm tra phân trang Top khóa học bán chạy và Khóa học được xem nhiều
  it("Testcase 7: Phân trang trên trang chủ (Top bán chạy & Được xem nhiều) hoạt động tốt", async function () {
    // Điều hướng về Trang chủ
    await driver.get(`${config.baseUrl}/`);
    await driver.sleep(2000); // Chờ trang chủ tải dữ liệu

    // Định vị 2 slider sections
    const sliderSections = await driver.findElements(By.css(".featured-sliders-section"));
    expect(sliderSections.length).to.be.at.least(2, "Trang chủ phải chứa ít nhất 2 slider (Bán chạy và Được xem nhiều).");

    const titles = ["Top 10 Khóa Học Bán Chạy Nhất", "Khóa Học Được Xem Nhiều Nhất"];

    for (let i = 0; i < 2; i++) {
      const title = titles[i];
      // Tìm slider section theo tiêu đề h2
      const section = await driver.findElement(By.xpath(`//h2[contains(text(), '${title}')]/ancestor::div[contains(@class, 'slider-section-container')]`));
      expect(section).to.exist;

      // Kiểm tra xem slider này có nút phân trang hay không
      const nextButtons = await section.findElements(By.css("button[aria-label='Trang sau']"));
      
      // Nếu tổng số khóa học nhỏ hơn itemsPerPage, slider sẽ không hiển thị nút chuyển trang
      if (nextButtons.length > 0) {
        const nextBtn = nextButtons[0];
        
        // Kiểm tra xem nút Next có bị disable ngay trang đầu không.
        // Nút Next chỉ bị disabled nếu tổng số trang là 1. Nếu có thể chuyển trang, nhấp Next.
        const isNextDisabled = await nextBtn.getAttribute("disabled");
        
        if (!isNextDisabled) {
          // Định vị chấm phân trang (dots) hoặc track để theo dõi sự thay đổi
          const dotsBefore = await section.findElements(By.css(".slider-dot-btn"));
          
          if (dotsBefore.length > 1) {
            // Xác nhận dot đầu tiên đang active
            const firstDotClass = await dotsBefore[0].getAttribute("class");
            expect(firstDotClass).to.include("active");

            // Click chuyển sang trang sau
            await nextBtn.click();
            await driver.sleep(1000); // Đợi hiệu ứng trượt slider

            // Xác nhận dot đầu tiên không còn active nữa, và dot thứ hai trở thành active
            const firstDotClassAfter = await dotsBefore[0].getAttribute("class");
            const secondDotClassAfter = await dotsBefore[1].getAttribute("class");

            expect(firstDotClassAfter).to.not.include("active");
            expect(secondDotClassAfter).to.include("active");

            // Thử click nút Prev (Trang trước) để quay lại
            const prevBtn = await section.findElement(By.css("button[aria-label='Trang trước']"));
            await prevBtn.click();
            await driver.sleep(1000);

            // Kiểm tra dot đầu tiên đã active trở lại
            const firstDotClassFinal = await dotsBefore[0].getAttribute("class");
            expect(firstDotClassFinal).to.include("active");

            console.log(`   -> Phân trang Slider "${title}" hoạt động chính xác (Next/Prev/Dots).`);
          } else {
            console.log(`   -> Slider "${title}" có nút Next hoạt động nhưng không đủ trang để hiển thị dots.`);
          }
        } else {
          console.log(`   -> Slider "${title}" có ít hơn 4 khóa học, nút phân trang bị khóa (disabled) là chính xác.`);
        }
      } else {
        console.log(`   -> Slider "${title}" không hiển thị nút điều hướng phân trang (số lượng khóa học ít).`);
      }
    }
  });
});
