# Hướng Dẫn Chạy Kiểm Thử Tự Động Với Selenium - UTE Tech

Thư mục này chứa bộ kịch bản kiểm thử tự động (Automation Testing) viết bằng **Selenium WebDriver** (Node.js) kết hợp với framework **Mocha** và thư viện assertion **Chai**.

Bộ kiểm thử bao gồm các kịch bản chính cho hệ thống:
1. **Kiểm thử Khóa học (`course-tests.spec.js`)**:
   - Xem danh sách khóa học
   - Xem chi tiết khóa học
   - Tìm kiếm khóa học theo tên
   - Tìm kiếm khóa học chứa ký tự đặc biệt (không gây lỗi hệ thống)
   - Lọc khóa học theo danh mục
   - Sắp xếp khóa học theo giá (tăng dần / giảm dần)
   - Kiểm tra phân trang (slider trượt) của danh sách Top khóa học bán chạy và Khóa học được xem nhiều nhất trên Trang chủ.
2. **Kiểm thử Thanh toán (`payment-tests.spec.js`)**:
   - Hủy quy trình thanh toán (VietQR)
   - Thanh toán thành công (VNPay) thông qua xác thực chữ ký bảo mật tự động
   - Kiểm tra giỏ hàng được cập nhật về 0 sau khi thanh toán thành công.

---

## 1. Yêu Cầu Hệ Thống

Để chạy bộ kiểm thử này, máy tính của bạn cần được cài đặt sẵn:
- **Node.js** (Phiên bản v16 trở lên). Tải về tại: [nodejs.org](https://nodejs.org)
- Trình duyệt **Google Chrome** phiên bản mới nhất.
- Frontend và Backend của dự án **UTE Tech** đang được chạy cục bộ:
  - Backend chạy tại: `http://localhost:3000`
  - Frontend React chạy tại: `http://localhost:5173`

---

## 2. Cài Đặt Bộ Thư Viện Kiểm Thử

Di chuyển vào thư mục `selenium-tests` từ terminal của bạn:

```bash
cd selenium-tests
```

Cài đặt các thư viện cần thiết (`selenium-webdriver`, `mocha`, `chai`):

```bash
npm install
```

*Lưu ý: Selenium 4+ đã tích hợp sẵn Selenium Manager, do đó bạn không cần phải tải thủ công `chromedriver`. Thư viện sẽ tự động kiểm tra phiên bản Chrome trên máy và tải driver tương thích về máy.*

---

## 3. Cấu Hình Bộ Kiểm Thử (Tùy Chọn)

Mở tệp `config.js` để chỉnh sửa cấu hình nếu cần thiết:

```javascript
export const config = {
  // Địa chỉ chạy frontend React của bạn
  baseUrl: "http://localhost:5173",
  
  // Thời gian chờ tối đa (ms) khi tìm kiếm phần tử trên giao diện
  defaultTimeout: 10000,
  
  // headless = true: chạy ẩn trình duyệt (không hiện cửa sổ Chrome)
  // headless = false: hiển thị cửa sổ Chrome khi kiểm thử chạy
  headless: false
};
```

---

## 4. Chạy Kiểm Thử

Để thực thi các kịch bản kiểm thử, chạy lệnh sau tại thư mục `selenium-tests`:

### Chạy kiểm thử thông thường (không sinh Allure Report)
- Chạy toàn bộ kiểm thử (10 testcases): `npm test`
- Chỉ chạy kiểm thử Khóa học (7 testcases): `npm run test:courses`
- Chỉ chạy kiểm thử Thanh toán (3 testcases): `npm run test:payment`

*Lưu ý: Khi chạy kiểm thử quy trình thanh toán, hệ thống sẽ tự động gọi lệnh `npm run seed` của backend để làm sạch cơ sở dữ liệu và nạp lại dữ liệu thử nghiệm, đảm bảo tính ổn định tối đa cho kiểm thử E2E.*

---

## 5. Kết Hợp Allure Report Để Có Báo Cáo Đẹp

Allure Report giúp tạo ra giao diện HTML đồ họa hiển thị biểu đồ, lịch sử chạy, thời gian chạy và kết quả của từng testcase một cách trực quan sinh động.

### Yêu cầu bổ sung
Allure CLI yêu cầu **Java (JRE/JDK 8 trở lên)** được cài đặt trên máy tính của bạn và cấu hình biến môi trường `PATH` để chạy được lệnh `allure`. Tải về tại: [adoptium.net](https://adoptium.net) hoặc [oracle.com/java](https://www.oracle.com/java/technologies/downloads/).

### Cách chạy và xem báo cáo Allure

Chạy lệnh gộp (Chạy kiểm thử -> Tạo báo cáo -> Mở trình duyệt xem):
```bash
npm run report
```

Hoặc bạn có thể chạy thủ công từng bước:

1. **Chạy kiểm thử và ghi kết quả dạng Allure**:
   ```bash
   npm run test:allure
   ```
   *Thao tác này sinh ra dữ liệu thô trong thư mục `allure-results`.*

2. **Biên dịch kết quả thành báo cáo HTML**:
   ```bash
   npm run report:generate
   ```
   *Thao tác này sinh ra tệp HTML báo cáo trong thư mục `allure-report`.*

3. **Mở giao diện báo cáo Allure trên trình duyệt**:
   ```bash
   npm run report:open
   ```
   *Lệnh này sẽ khởi động một web server tại cổng `5050` và tự động mở trình duyệt Chrome hiển thị báo cáo Allure.*

---

## 6. Chạy Kiểm Thử Tích Hợp Backend (Jest - 90 testcases)

Các file kiểm thử tích hợp backend (Supertest + Jest) đã được di chuyển từ `backend/tests/` sang thư mục `selenium-tests/backend-tests/` để quy hoạch tập trung.

Bạn có thể chạy các bài test này trực tiếp từ thư mục `selenium-tests/` bằng các câu lệnh sau:

- **Chạy toàn bộ 90 ca kiểm thử backend**:
  ```bash
  npm run test:backend
  ```
- **Chỉ chạy các ca kiểm thử liên quan đến Học viên (40 testcases)**:
  ```bash
  npm run test:backend:student
  ```
- **Chỉ chạy các ca kiểm thử liên quan đến Quản trị viên (50 testcases)**:
  ```bash
  npm run test:backend:admin
  ```
