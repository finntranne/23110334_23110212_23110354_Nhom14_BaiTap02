# Đồ Án Môn Học Các Công Nghệ Phần Mềm Mới - Nhóm 14
# Đề tài: UTE Tech - Website Học Lập Trình Trực Tuyến 

## Giới thiệu chung

**UTE Tech** là một nền tảng học tập trực tuyến (E-learning) hiện đại, chuyên cung cấp các khóa học chất lượng về lập trình và công nghệ thông tin. Dự án được thiết kế toàn diện, kết nối giảng viên (Teacher/Admins) và học viên (Students), bao gồm đầy đủ các tính năng quản lý khóa học, bài học, thanh toán, mã giảm giá, tương tác hỏi đáp, thông báo và hỗ trợ tự động bằng trí tuệ nhân tạo (Gemini AI).

![alt text](image.png)
## Mục lục (Table of Contents)

1. [Tính năng nổi bật](#tính-năng-nổi-bật-)
2. [Kiến trúc và Công nghệ](#kiến-trúc-và-công-nghệ-)
3. [Cấu hình & Cài đặt](#cấu-hình--cài-đặt-)
4. [Cách sử dụng](#cách-sử-dụng-)
5. [Liên hệ](#liên-hệ-)

---

## Tính năng nổi bật ✨

Các chức năng chính được triển khai và phân chia rõ ràng theo từng vai trò của người dùng:

### 1. Tính năng chung

* **Xác thực & Phân quyền:** Quản lý tài khoản (Đăng ký, Đăng nhập, Xác thực OTP qua Email). Phân quyền chi tiết: **Admin, Teacher, Student** (sử dụng JWT và Middleware xác thực).
* **Giao tiếp & Hỗ trợ Realtime:**
  * Tích hợp **Chat** thời gian thực giữa Học viên và Quản trị viên (sử dụng Socket.io).
  * Hỗ trợ tự động bằng **Trợ lý AI (Gemini AI)** phản hồi ngay lập tức cho học viên khi Admin không online.
* **Thông báo:** Hệ thống thông báo thời gian thực về các hoạt động mới (khóa học mới, bài học mới, thay đổi trạng thái giao dịch, v.v.).

### 2. Student (Học viên)

* **Xem & Tìm kiếm khóa học:** Duyệt danh sách khóa học, tìm kiếm, lọc theo danh mục, độ khó, giá cả.
* **Giỏ hàng & Thanh toán:** Quản lý giỏ hàng, áp dụng mã giảm giá (Coupon), thanh toán trực tuyến tiện lợi và nhanh chóng thông qua cổng thanh toán **VietQR (PayOS)** hoặc **VNPAY**.
* **Học tập trực quan:** Xem video bài giảng (hỗ trợ streaming video từ Cloudflare R2), theo dõi tiến độ học tập của từng khóa học.
* **Tương tác & Thảo luận:** Gửi câu hỏi Q&A trong từng bài học, nộp bài tập thực hành (Submissions).
* **Đánh giá khóa học:** Đánh giá chất lượng khóa học bằng văn bản và xếp hạng sao.

### 3. Teacher (Giảng viên)

* **Quản lý Khóa học & Nội dung:** Thêm/Sửa/Xóa khóa học, quản lý các chương (Sections), bài học (Lessons - Hỗ trợ upload video bài giảng lên Cloudflare R2).
* **Tương tác với Học viên:** Trả lời Q&A trong các bài học, xem và đánh giá bài nộp thực hành (Submissions) của học viên.
* **Thống kê khóa học:** Theo dõi số lượng học viên tham gia học và doanh thu thu về từ các khóa học của mình.

### 4. Admin (Quản trị viên)

* **Quản lý Hệ thống:** Quản lý tài khoản (học viên và giảng viên), duyệt/quản lý trạng thái đơn đặt hàng, quản lý giao dịch thanh toán.
* **Quản lý Khuyến mãi:** Tạo và quản lý các mã giảm giá (Coupons) cho toàn hệ thống hoặc theo từng chiến dịch.
* **Hỗ trợ khách hàng:** Giao diện Dashboard Chat chuyên nghiệp để trực tiếp quản lý và phản hồi các cuộc hội thoại từ học viên.
* **Thống kê & Báo cáo:** Xem biểu đồ tổng doanh thu, số lượng học viên đăng ký mới, số lượng khóa học bán chạy trên toàn hệ thống (sử dụng Recharts).


---

## Kiến trúc và Công nghệ 💻

Dự án được xây dựng theo mô hình **Client-Server** (tách biệt hoàn toàn Backend API và Frontend React SPA).

### Backend

| Công nghệ | Vai trò chính | Badge |
| :--- | :--- | :--- |
| **Node.js & Express** | Nền tảng server và xây dựng RESTful API | ![NodeJS](https://img.shields.io/badge/Node.js-6DA55F?style=flat-square&logo=node.js&logoColor=white) ![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white) |
| **MongoDB & Mongoose** | Hệ quản trị cơ sở dữ liệu NoSQL và ORM | ![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white) |
| **Redis** | Lưu trữ bộ nhớ đệm (Caching) tối ưu hiệu năng | ![Redis](https://img.shields.io/badge/Redis-DC382D?style=flat-square&logo=redis&logoColor=white) |
| **Socket.io** | Truyền thông thời gian thực (Realtime Chat & Notifications) | ![Socket.io](https://img.shields.io/badge/Socket.io-010101?style=flat-square&logo=socket.io&logoColor=white) |
| **Google Gemini AI** | Tích hợp AI hỗ trợ học viên tự động | ![Gemini](https://img.shields.io/badge/Gemini_AI-8E75C2?style=flat-square&logo=google-gemini&logoColor=white) |
| **Cloudflare R2** | Lưu trữ đối tượng tương thích S3 (Lưu trữ video bài giảng và tài nguyên) | ![Cloudflare R2](https://img.shields.io/badge/Cloudflare_R2-F38020?style=flat-square&logo=cloudflare&logoColor=white) |
| **PayOS** | Cổng thanh toán trực tuyến qua mã VietQR | ![PayOS](https://img.shields.io/badge/PayOS-0052FF?style=flat-square) |
| **VNPAY** | Cổng thanh toán điện tử trực tuyến | ![VNPAY](https://img.shields.io/badge/VNPAY-004A9C?style=flat-square) |
| **Nodemailer** | Gửi OTP và email xác thực cho người dùng | ![Nodemailer](https://img.shields.io/badge/Nodemailer-333333?style=flat-square) |

### Frontend

| Công nghệ | Vai trò chính | Badge |
| :--- | :--- | :--- |
| **React** | Thư viện xây dựng giao diện người dùng | ![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB) |
| **Vite** | Công cụ build frontend nhanh chóng | ![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white) |
| **Redux Toolkit** | Quản lý global state của ứng dụng | ![Redux](https://img.shields.io/badge/Redux_Toolkit-764ABC?style=flat-square&logo=redux&logoColor=white) |
| **React Router DOM** | Bộ định tuyến Client-side (Routing) | ![React Router](https://img.shields.io/badge/React_Router-CA4245?style=flat-square&logo=react-router&logoColor=white) |
| **Tailwind CSS** | Framework CSS tiện dụng giúp thiết kế giao diện nhanh | ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white) |
| **Recharts** | Vẽ biểu đồ thống kê doanh thu và dữ liệu học tập | ![Recharts](https://img.shields.io/badge/Recharts-22B5BF?style=flat-square) |

---

## Cấu hình & Cài đặt 🔧

### 1. Clone Repository
```bash
git clone https://github.com/finntranne/23110334_23110212_23110354_Nhom14.git
cd 23110334_23110212_23110354_Nhom14
```

### 2. Cài đặt & Cấu hình Backend
Di chuyển vào thư mục backend và cài đặt các thư viện cần thiết:
```bash
cd backend
npm install
```

Tạo file `.env` dựa theo file `.env.example` và cấu hình các biến môi trường sau:
```properties
MONGODB_URI=mongodb+srv://<username>:<password>@cluster-devlearn.xxxxxx.mongodb.net/devlearn_db?retryWrites=true&w=majority

JWT_SECRET=your-jwt-secret-key
JWT_REFRESH_SECRET=your-jwt-refresh-secret-key
JWT_EXPIRE=7d
JWT_EXPIRES_IN=1h

MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=your-email@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_FROM=noreply@yourdomain.com
OTP_EXPIRE=5

PORT=3000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173

R2_BUCKET=your-r2-bucket-name
R2_ENDPOINT=https://<your-account-id>.r2.cloudflarestorage.com
R2_ACCESS_KEY=your-r2-access-key
R2_SECRET_KEY=your-r2-secret-key

# VNPay Sandbox Configuration
VNP_TMN_CODE=your-vnpay-tmn-code
VNP_HASH_SECRET=your-vnpay-hash-secret
VNP_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
VNP_RETURN_URL=http://localhost:5173/payment-result
VNP_IPN_URL=http://localhost:3000/api/payment/vnpay-ipn

GEMINI_API_KEY=your-gemini-api-key
```

Chạy dữ liệu mẫu (Seeding data) nếu cần:
```bash
npm run seed
```

Khởi chạy backend ở chế độ phát triển:
```bash
npm run dev
```

### 3. Cài đặt & Cấu hình Frontend
Di chuyển vào thư mục frontend và cài đặt dependencies:
```bash
cd ../frontend
npm install
```

Tạo file `.env` trong thư mục frontend:
```properties
VITE_API_URL=http://localhost:3000/api
VITE_BACKEND_URL=http://localhost:3000
```

Khởi chạy frontend:
```bash
npm run dev
```

### 4. Triển khai bằng Docker 🐳

Dự án hỗ trợ chạy nhanh bằng Docker thông qua `docker-compose.yml` có sẵn tại thư mục gốc (bao gồm Backend API và Redis Caching).

#### Chuẩn bị
* Đảm bảo máy tính đã cài đặt **Docker** và **Docker Compose**.
* Tạo và cấu hình đầy đủ file `backend/.env` (như hướng dẫn ở bước 2).

#### Khởi chạy các dịch vụ
Tại thư mục gốc của dự án, chạy lệnh:
```bash
docker-compose up -d --build
```
Lệnh trên sẽ:
1. Build image cho container `backend` từ `backend/Dockerfile`.
2. Khởi chạy container `devlearn_backend` trên cổng `3001` (hoặc cổng cấu hình).
3. Khởi chạy container `devlearn_redis` (sử dụng image `redis:alpine`) trên cổng `6379`.

#### Kiểm tra trạng thái các container
```bash
docker ps
```

---


## Cách sử dụng 🚀

### 1. Truy cập ứng dụng
- **Frontend (Client):** `http://localhost:5173` (hoặc cổng được hiển thị bởi Vite)
- **Backend (API):** `http://localhost:3000`

### 2. Tài khoản kiểm thử mẫu (Demo Accounts)

| Vai trò | Email | Mật khẩu | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@devlearn.com` | `admin123` | Quản trị viên quản lý hệ thống |
| **Student** | Có thể đăng ký tài khoản trực tiếp qua giao diện và xác thực OTP qua Email |

---

## Liên hệ 📧

* **Nhóm tác giả:**

  | STT | Họ và tên | MSSV |
  |-----|-----------|------|
  | 1 | Nguyễn Trung Hậu | 23110212 |
  | 2 | Trần Hữu Thoại | 23110334 |
  | 3 | Đoàn Quân Tuấn | 23110354 |

* **Email:** 23110354@student.hcmute.edu.vn
* **Giáo viên hướng dẫn:** Nguyễn Hữu Trung

Link dự án: <https://github.com/finntranne/23110334_23110212_23110354_Nhom14.git>