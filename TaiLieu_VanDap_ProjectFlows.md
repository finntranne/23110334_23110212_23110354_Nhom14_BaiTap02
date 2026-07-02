# Tài Liệu Vấn Đáp Về Các Luồng Hoạt Động Của Hệ Thống (DevLearn - UTE Tech)

Tài liệu này được biên soạn dưới dạng Câu hỏi & Trả lời (Q&A) chi tiết, phục vụ cho việc báo cáo, giải trình và bảo vệ đồ án. Các câu hỏi tập trung vào kiến trúc hệ thống, quy trình nghiệp vụ và các khía cạnh kỹ thuật cốt lõi trong mã nguồn của dự án.

---

## Mục Lục (Table of Contents)
1. [Phần 1: Tổng Quan & Kiến Trúc Hệ Thống (Architecture & System Overview)](#phần-1-tổng-quan--kiến-trúc-hệ-thống-architecture--system-overview)
2. [Phần 2: Luồng Xác Thực & Phân Quyền (Auth & Authorization Flow)](#phần-2-luồng-xác-thực--phân-quuyền-auth--authorization-flow)
3. [Phần 3: Luồng Giỏ Hàng & Thanh Toán (Cart, VNPAY & PayOS Flow)](#phần-3-luồng-giỏ-hàng--thanh-toán-cart-vnpay--payos-flow)
4. [Phần 4: Luồng Học Tập & Xử Lý Video (HLS Video Streaming Flow)](#phần-4-luồng-học-tập--xử-lý-video-hls-video-streaming-flow)
5. [Phần 5: Luồng Trò Chuyện & Trợ Lý Gemini AI (Realtime Chat & Gemini AI Flow)](#phần-5-luồng-trò-chuyện--trợ-lý-gemini-ai-realtime-chat--gemini-ai-flow)
6. [Phần 6: Hệ Thống Caching & Đồng Bộ Dữ Liệu (Redis Caching & Invalidation Flow)](#phần-6-hệ-thống-caching--đồng-bộ-dữ-liệu-redis-caching--invalidation-flow)
7. [Phần 7: Các Tiện Íc Khác & Cron Jobs (Submissions, Announcements, Cleanup...)](#phần-7-các-tiện-ích-khác--cron-jobs-submissions-announcements-cleanup)

---

## Phần 1: Tổng Quan & Kiến Trúc Hệ Thống (Architecture & System Overview)

### C1: Dự án DevLearn được xây dựng dựa trên kiến trúc nào? Các thành phần giao tiếp với nhau như thế nào?
* **Trả lời:**
  * Dự án được xây dựng theo kiến trúc **Client-Server độc lập** (Decoupled Frontend & Backend):
    * **Frontend (Client):** Sử dụng Single Page Application (SPA) phát triển bằng React (Vite), quản lý trạng thái tập trung với Redux Toolkit và sử dụng Tailwind CSS để thiết kế giao diện. Giao tiếp với Server chủ yếu qua các HTTP requests RESTful API (sử dụng Axios) và WebSocket thời gian thực (Socket.io-client).
    * **Backend (Server):** Sử dụng Node.js & Express để định tuyến và xử lý các RESTful API. Hệ thống kết nối với cơ sở dữ liệu **MongoDB** (thông qua Mongoose ORM) để lưu trữ dữ liệu bền vững, và **Redis** đóng vai trò bộ nhớ đệm (Caching).
    * **Lưu trữ tài nguyên (Cloudflare R2):** Các file media như ảnh đại diện và video bài học được tải lên Cloudflare R2 thông qua SDK tương thích S3 của AWS.

---

## Phần 2: Luồng Xác Thực & Phân Quyền (Auth & Authorization Flow)

### C2: Quy trình Đăng ký tài khoản (Register) và Xác thực OTP diễn ra như thế nào trên hệ thống?
* **Trả lời:**
  1. **Bước 1 (Đăng ký):** Người dùng nhập thông tin (Email, mật khẩu, tên...) gửi lên API `/api/auth/register`. 
  2. **Bước 2 (Kiểm tra & Băm mật khẩu):** Server kiểm tra định dạng email và kiểm tra xem email đã tồn tại chưa. Sau đó băm mật khẩu bằng thuật toán `bcrypt` và lưu người dùng mới vào database với trạng thái `isVerified: false`.
  3. **Bước 3 (Tạo & Gửi OTP):** Hệ thống sinh ngẫu nhiên một mã OTP gồm 6 chữ số và tạo một bản ghi `OTP` trong cơ sở dữ liệu với thời gian hết hạn là 5 phút.
  4. **Bước 4 (Gửi Email):** Một tác vụ bất đồng bộ được gọi để gửi email chứa mã OTP đến người dùng thông qua thư viện `Nodemailer`. Việc chạy tác vụ này trong nền (background task) giúp giảm thiểu thời gian chờ (latency) của Client, tránh gặp lỗi gateway timeout.
  5. **Bước 5 (Xác thực):** Học viên nhập OTP gửi lên `/api/auth/verify-otp`. Server sẽ kiểm tra tính hợp lệ của mã OTP (chưa được sử dụng, chưa hết hạn). Nếu thành công, trường `isVerified` trong bảng `User` sẽ được chuyển thành `true` và đánh dấu mã OTP là đã sử dụng.

### C3: Hệ thống quản lý Đăng nhập (Login) và duy trì phiên hoạt động của người dùng như thế nào?
* **Trả lời:**
  * Hệ thống sử dụng cơ chế xác thực **Token-Based Authentication** với **JWT (JSON Web Token)**:
    1. Khi người dùng gửi credentials (Email và Password) đến `/api/auth/login`, server kiểm tra tài khoản có tồn tại, có bị khóa (`isBanned: true`), và đã xác thực OTP chưa.
    2. Nếu hợp lệ, server sẽ tạo ra một **Access Token** chứa các thông tin cơ bản của người dùng (ID, Email, Role) và ký số bằng `JWT_SECRET`.
    3. Trả token về cho Client. Client (React) sẽ lưu trữ Token này để đính kèm vào header `Authorization: Bearer <Token>` trong mọi API Request tiếp theo.
    4. Phía server sử dụng một Middleware tên là `authenticate` để giải mã, xác minh tính toàn vẹn của token, lấy ra thông tin định danh và đính kèm vào đối tượng `req.user` cho các route tiếp theo xử lý.

### C4: Luồng đăng nhập bằng Google (Google OAuth) hoạt động ra sao trong backend?
* **Trả lời:**
  1. Phía Frontend tích hợp Google SDK, người dùng click đăng nhập và nhận được một `idToken` từ Google.
  2. Frontend gửi `idToken` này lên API `/api/auth/google-login`.
  3. Ở Backend, `authService.js` sử dụng thư viện `google-auth-library` của Google để xác thực mã `idToken` này với `GOOGLE_CLIENT_ID` của dự án.
  4. Sau khi xác thực thành công, server sẽ nhận về thông tin người dùng từ Google (Email, tên, ảnh đại diện).
  5. Backend thực hiện cơ chế **"Upsert"**:
     * Kiểm tra xem email đó đã tồn tại trong DB chưa. Nếu có, liên kết mã Google ID vào tài khoản hiện tại và tự động kích hoạt `isVerified = true`.
     * Nếu chưa có, tạo tài khoản mới với vai trò "User" mặc định.
  6. Cuối cùng, Backend ký một JWT Token nội bộ của hệ thống và trả về cho Client để thiết lập phiên đăng nhập như bình thường.

---

## Phần 3: Luồng Giỏ Hàng & Thanh Toán (Cart, VNPAY & PayOS Flow)

### C5: Quy trình thanh toán khóa học được thực hiện như thế nào khi người dùng tiến hành Checkout?
* **Trả lời:**
  Luồng thanh toán được chia làm 3 giai đoạn chính: Khởi tạo giao dịch -> Thực hiện thanh toán tại cổng đối tác -> Xác nhận kết quả giao dịch.
  
  * **Giai đoạn 1: Khởi tạo giao dịch**
    1. Học viên chọn các khóa học cần thanh toán, chọn cổng thanh toán (VNPAY hoặc PayOS/VietQR) và mã giảm giá (nếu có), gửi request lên `/api/payment/create-url`.
    2. Server kiểm tra giá trị thực tế của các khóa học, kiểm tra điều kiện áp dụng của mã giảm giá thông qua `CouponService` để tính toán số tiền cuối cùng.
    3. Hệ thống tạo bản ghi `Order` với trạng thái ban đầu là `pending` và sinh mã tham chiếu giao dịch duy nhất (`txnRef`).
    4. Backend áp dụng **Strategy Pattern (Mẫu thiết kế Chiến lược)** qua `PaymentContext` để chọn đúng chiến lược thanh toán dựa trên lựa chọn của người dùng (`VNPayStrategy` hoặc `VietQRStrategy`).
    5. Chiến lược được chọn sẽ gọi API của cổng thanh toán tương ứng để tạo liên kết thanh toán (`checkoutUrl`) và lưu thông tin bổ sung vào đơn hàng. Server trả link này về cho Client.
  
  * **Giai đoạn 2: Thanh toán**
    * Client chuyển hướng học viên đến trang thanh toán của VNPAY (nhập thông tin thẻ/ứng dụng ngân hàng) hoặc hiển thị trang quét mã VietQR tĩnh/động của PayOS.

  * **Giai đoạn 3: Xác nhận & Kích hoạt khóa học**
    * Hệ thống sử dụng 2 cơ chế đồng thời để xác nhận trạng thái thanh toán nhằm đảm bảo trải nghiệm khách hàng tối ưu nhất:
      * **Webhook/IPN (Asynchronous - Bất đồng bộ):** Cổng thanh toán gọi trực tiếp về server API (`/api/payment/vnpay-ipn` hoặc `/api/payment/payos-webhook`). Đây là kênh chính thức và an toàn để cập nhật trạng thái đơn hàng trong DB kể cả khi học viên tắt trình duyệt.
      * **Redirect Return (Synchronous - Đồng bộ):** Khi thanh toán xong, đối tác điều hướng trình duyệt quay lại trang web của ta kèm theo các tham số kết quả. Trang `/payment-result` của React sẽ gọi API kiểm tra nhanh (`vnpay-return` hoặc `payos-return`) để xác thực chữ ký số của tham số và chủ động cập nhật trạng thái đơn hàng (nếu webhook chưa kịp chạy), giúp hiển thị thông báo thành công cho người dùng ngay lập tức.

### C6: Chi tiết cách thức xử lý đơn hàng thành công (processSuccessfulOrder) diễn ra như thế nào?
* **Trả lời:**
  Khi một đơn hàng được xác nhận thanh toán thành công (qua IPN hoặc Return URL), hàm xử lý `processSuccessfulOrder` thực hiện một chuỗi các nghiệp vụ sau một cách tuần tự:
  1. Cập nhật trạng thái đơn hàng `Order` thành `completed` và lưu vết dữ liệu thanh toán thực tế của đối tác.
  2. Nếu đơn hàng sử dụng mã giảm giá, tăng biến đếm số lượt đã sử dụng (`usedCount`) của Coupon đó.
  3. Tạo các bản ghi đăng ký khóa học `Enrollment` mới tương ứng cho người dùng để họ có quyền truy cập học tập.
  4. Tăng số lượng mua (`sales`) của từng khóa học tương ứng lên 1 đơn vị.
  5. Xóa các khóa học vừa mua khỏi giỏ hàng thực tế (`CartItem`) của học viên trong MongoDB.
  6. Xóa cache giỏ hàng của user và cache trang chủ lưu trên **Redis** (vì dữ liệu khóa học đã biến đổi, lượt mua thay đổi).
  7. Tạo thông báo trong DB và bắn một thông báo realtime qua **Socket.io** tới màn hình quản lý của Admin (`admin_room`).

---

## Phần 4: Luồng Học Tập & Xử Lý Video (HLS Video Streaming Flow)

### C7: Hệ thống xử lý video bài giảng như thế nào khi Giảng viên tải lên?
* **Trả lời:**
  Dự án tích hợp cơ chế tự động chuyển đổi định dạng **HLS (HTTP Live Streaming)** nhằm hỗ trợ truyền tải video mượt mà, hạn chế việc người dùng tải trực tiếp file gốc:
  1. Giảng viên chọn upload video bài học thông qua giao diện.
  2. Tại backend, server sử dụng thư viện `ffmpeg-static` và cơ chế tạo tiến trình con (`child_process.spawn`) để chạy công cụ chuyển đổi video:
     * File video gốc dạng buffer được lưu tạm thời vào đĩa cứng (`/temp`).
     * `ffmpeg` tiến hành phân mảnh video gốc thành một tệp danh sách phát (Playlist) `.m3u8` và các tệp phân mảnh video ngắn `.ts` (mỗi tệp dài khoảng 10 giây). Việc mã hóa sử dụng chuẩn codec hình ảnh `libx264` và âm thanh `aac`.
  3. Các tệp tin phân mảnh này được đọc trực tiếp dưới dạng luồng dữ liệu và tải lên **Cloudflare R2** dưới thư mục có tên ngẫu nhiên (ví dụ: `videos/hls-<timestamp>/`).
  4. Tệp video gốc và thư mục tạm trên ổ cứng server sẽ bị xóa bỏ ngay sau khi tải lên hoàn tất để giải phóng dung lượng bộ nhớ.
  5. Đường dẫn bài học lưu trong database sẽ trỏ về tệp tin danh sách phát chính, ví dụ: `/api/r2-file/videos/hls-<timestamp>/playlist.m3u8`.

### C8: Tại sao video bài học không tải trực tiếp từ Cloudflare R2 mà phải đi qua Proxy API (`/api/r2-file/...`) của Server?
* **Trả lời:**
  Việc stream qua Proxy API của backend mang lại các lợi ích quan trọng:
  1. **Ẩn thông tin lưu trữ thực tế:** Giúp bảo mật thông tin tài khoản Cloudflare R2, tránh lộ endpoint và Access Key trực tiếp ra phía client.
  2. **Hỗ trợ HTTP Range Requests (Seeking):** Đoạn mã API Proxy trong `server.js` đọc thủ công các header `Range` của trình duyệt yêu cầu (ví dụ: lấy từ byte thứ X đến byte Y của video), sau đó gửi lệnh `GetObjectCommand` kèm range tương ứng tới Cloudflare R2 để tải đúng phân đoạn dữ liệu cần thiết. Điều này cho phép học viên tua nhanh video mà không cần tải lại toàn bộ file.
  3. **Thiết lập Header linh hoạt:** Hỗ trợ trình duyệt nhận dạng đúng kiểu nội dung (`Content-Type: application/x-mpegURL` cho file playlist và `video/MP2T` cho các file phân mảnh `.ts`).

---

## Phần 5: Luồng Trò Chuyện & Trợ Lý Gemini AI (Realtime Chat & Gemini AI Flow)

### C9: Cơ chế Chat thời gian thực (Realtime Chat) giữa Học viên và Admin được tổ chức bằng Socket.io như thế nào?
* **Trả lời:**
  * Hệ thống chia phòng (Rooms) linh hoạt bằng các sự kiện kết nối:
    * **Với Học viên:** Khi truy cập khung chat, client kích hoạt sự kiện socket `join_user_room` gửi kèm `userId`. Backend đưa socket đó vào một phòng riêng biệt có tên dạng `user_${userId}`. Mọi tin nhắn trao đổi riêng tư của người dùng này sẽ chỉ được phân phối trong room này.
    * **Với Quản trị viên (Admin):** Màn hình dashboard chat của Admin gửi sự kiện `join_admin_room`. Tất cả các admin đang hoạt động sẽ được gom vào chung phòng `admin_room`.
  * **Khi gửi tin nhắn:**
    * Nếu Học viên nhắn tin: Socket gửi sự kiện `user_send_message` kèm nội dung. Server lưu tin nhắn vào MongoDB, đồng thời dùng lệnh `io.to("admin_room").emit(...)` để đẩy trực tiếp tin nhắn và thông báo tới toàn bộ các Admin đang online.
    * Nếu Admin trả lời: Socket gửi sự kiện `admin_send_message` kèm `toUserId`. Server lưu tin nhắn và đẩy ngược lại vào phòng riêng `user_${toUserId}` để hiển thị tức thời trên màn hình của học viên đó.

### C10: Trợ lý Gemini AI hoạt động khi nào và quy trình tích hợp diễn ra như thế nào?
* **Trả lời:**
  * **Kịch bản hoạt động:** Trợ lý ảo Gemini AI đóng vai trò hỗ trợ tự động chỉ khi **không có bất kỳ Admin nào trực tuyến** (offline) trong hệ thống.
  * **Quy trình hoạt động:**
    1. Khi học viên gửi tin nhắn lên (`user_send_message`), backend kiểm tra số lượng kết nối trong phòng `admin_room`.
    2. Nếu phòng `admin_room` không có kết nối nào (hoặc rỗng), backend phát tín hiệu `bot_typing` để hiển thị hiệu ứng "Trợ lý AI đang soạn tin nhắn..." trên màn hình của học viên.
    3. Backend truy vấn cơ sở dữ liệu để lấy ra **tối đa 10 tin nhắn gần nhất** của cuộc hội thoại để làm ngữ cảnh (Context) cho mô hình ngôn ngữ.
    4. Dữ liệu hội thoại được format lại theo đúng chuẩn Schema lịch sử của Gemini: `[{ role: 'user' | 'model', parts: [{ text: '...' }] }]`.
    5. Hàm `generateSupportResponse` gọi đến thư viện `@google/generative-ai` với model `gemini-2.5-flash` và hướng dẫn hệ thống (System Instruction) cụ thể (đóng vai trò là trợ lý DevLearn hỗ trợ bằng tiếng Việt lịch sự, từ chối các câu hỏi ngoài lề).
    6. Khi nhận được kết quả từ Gemini API, server lưu câu trả lời vào DB dưới danh nghĩa gửi từ "Trợ lý AI", tắt hiệu ứng soạn tin nhắn, và đẩy tin nhắn về phòng `user_${userId}` của học viên.

---

## Phần 6: Hệ Thống Caching & Đồng Bộ Dữ Liệu (Redis Caching & Invalidation Flow)

### C11: Cấu trúc bộ nhớ đệm Redis của dự án sử dụng cho các nghiệp vụ nào? Cách triển khai ra sao?
* **Trả lời:**
  Hệ thống sử dụng Redis làm bộ lưu trữ đệm tốc độ cao theo chiến lược **Cache-Aside Pattern** cho 2 nghiệp vụ chính:
  1. **Giỏ hàng của người dùng (User Cart):**
     * Để giảm tải việc truy vấn liên tục bảng `CartItem` trong MongoDB khi học viên duyệt trang, dữ liệu giỏ hàng được lưu đệm với khóa dạng `cart:${userId}` đi kèm thời gian sống (TTL) là 30 phút.
     * Khi người dùng truy cập trang giỏ hàng, server kiểm tra trên Redis. Nếu có dữ liệu (**Cache Hit**), hệ thống gia hạn thêm thời gian sống cho key và trả về ngay. Nếu chưa có (**Cache Miss**), server đọc DB, lưu lại cấu trúc gọn nhẹ vào Redis rồi mới trả dữ liệu về.
  2. **Dữ liệu trang chủ (Homepage Data):**
     * Danh sách khóa học bán chạy nhất, khóa học mới nhất, danh mục... được nén lại và cache dưới key `homepage_data` với TTL là 5 phút (300 giây). Giúp trang chủ tải cực kỳ nhanh mà không phải thực hiện các phép tính Aggregate nặng nề trên MongoDB.

### C12: Cơ chế "Invalidation" (Hủy cache) được thiết kế thế nào để tránh dữ liệu bị sai lệch?
* **Trả lời:**
  Để tránh tình trạng dữ liệu hiển thị lỗi thời (Stale data), hệ thống chủ động xóa (invalidate) cache ngay khi có các thao tác thay đổi trạng thái:
  * **Khi thêm/bớt sản phẩm trong giỏ hàng:** Gọi hàm `deleteCart(userId)` để xóa bỏ cache cũ trên Redis. Ở lần truy xuất giỏ hàng tiếp theo, server sẽ buộc phải đọc dữ liệu mới từ DB và thiết lập lại cache.
  * **Khi thanh toán đơn hàng thành công:** Gọi `deleteCart(userId)` để xóa sạch giỏ hàng đã thanh toán khỏi bộ nhớ đệm, đồng thời gọi `deleteHomepageCache()` để trang chủ cập nhật lại số lượng học viên đã mua (`sales`) của khóa học.
  * **Khi Giảng viên cập nhật khóa học/chương học:** Hệ thống tự động xóa cache trang chủ để đảm bảo các thay đổi về giá bán, tiêu đề hay trạng thái khóa học được phản ánh ngay lập tức.

---

## Phần 7: Các Tiện Ích Khác & Cron Jobs (Submissions, Announcements, Cleanup...)

### C13: Hệ thống gửi thông báo (Notifications) thời gian thực đến toàn bộ học viên trong khóa học như thế nào khi Giáo viên đăng thông báo mới?
* **Trả lời:**
  Quy trình được xử lý trong hàm `createAnnouncement` tại `teacherController.js`:
  1. Giáo viên tạo một thông báo đính kèm `courseId`.
  2. Server tìm tất cả các học viên đang có bản ghi đăng ký (`Enrollment`) của khóa học này.
  3. Tạo hàng loạt các bản ghi `Notification` lưu vào MongoDB.
  4. Sử dụng đối tượng Socket toàn cục (`global.io`), chạy một vòng lặp gửi thông báo realtime trực tiếp đến phòng riêng của từng học viên đang online (`io.to('user_' + studentId).emit('receive_notification', ...)`).

### C14: Job dọn dẹp đơn hàng "Pending" hoạt động như thế nào trên hệ thống?
* **Trả lời:**
  * **Mục đích:** Hạn chế rác cơ sở dữ liệu từ các giao dịch thanh toán bị hủy, bị bỏ dở giữa chừng.
  * **Cách thức:** Trong tệp tin `server.js`, có một hàm dọn dẹp tự động tên là `cleanPendingOrdersJob()`.
  * **Cơ chế chạy:**
    * Hàm này sử dụng câu lệnh `db.Order.deleteMany({ status: "pending", createdAt: { $lt: oneDayAgo } })` để xóa toàn bộ đơn hàng có trạng thái `pending` được tạo ra trước thời điểm hiện tại hơn 24 giờ.
    * Hàm được kích hoạt chạy ngay khi khởi động server Backend và được lập lịch chạy lặp lại đều đặn mỗi 1 giờ bằng hàm `setInterval`.
