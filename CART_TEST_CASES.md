# CART TEST CASES - Learning Platform (Frontend)

---

## TEST CASE: CART_001

**Test Case ID:** CART_001  
**Test Case Description:** Thêm khóa học vào giỏ hàng  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 10/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Người dùng đã đăng nhập thành công vào hệ thống |
| 2   | Giỏ hàng hiện tại không có khóa học nào hoặc khóa học cần thêm chưa có trong giỏ |
| 3   | Truy cập vào trang chi tiết khóa học (Course Detail Page) |
| 4   | Khóa học chưa được đăng ký (không phải "Đã mua") |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Tên khóa học: "ReactJS Cơ Bản" |
| 2   | Giá: 299,000đ |
| 3   | URL trang: `/courses/reactjs-co-ban` |

---

### Test Scenario
**Kiểm tra chức năng thêm khóa học vào giỏ hàng từ trang Chi tiết Khóa học**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Mở trang chi tiết khóa học | Trang load thành công, hiển thị thông tin khóa học | Như mong đợi | Pass |
| 2 | Nhấn nút "Thêm vào giỏ hàng" (nút viền xanh, dòng dưới) | Hiển thị toast "Đã thêm vào giỏ hàng" (màu xanh) | Như mong đợi | Pass |
| 3 | Người dùng được quay lại trang đó (không chuyển hướng) | Trang chi tiết vẫn hiển thị, toast tự biến mất sau 3s | Như mong đợi | Pass |
| 4 | Kiểm tra icon giỏ hàng trên navbar | Icon giỏ hàng hiển thị số lượng item mới (+1) | Như mong đợi | Pass |
| 5 | Truy cập trang giỏ hàng (/cart) | Khóa học "ReactJS Cơ Bản" xuất hiện trong danh sách | Như mong đợi | Pass |
| 6 | Kiểm tra thông tin hiển thị của item | Hiển thị: Thumbnail, Tiêu đề, Giá (299,000đ), nút xóa (Trash icon) | Như mong đợi | Pass |

---

## TEST CASE: CART_002

**Test Case ID:** CART_002  
**Test Case Description:** Thêm khóa học đã có trong giỏ  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 10/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Người dùng đã đăng nhập thành công |
| 2   | Khóa học "ReactJS Cơ Bản" đã tồn tại trong giỏ hàng |
| 3   | Người dùng quay lại trang chi tiết khóa học "ReactJS Cơ Bản" |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Tên khóa học: "ReactJS Cơ Bản" (đã có trong giỏ) |
| 2   | Giá: 299,000đ |
| 3   | URL trang: `/courses/reactjs-co-ban` |

---

### Test Scenario
**Kiểm tra hệ thống khi người dùng cố gắng thêm khóa học đã tồn tại trong giỏ**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Kiểm tra nút "Thêm vào giỏ hàng" | Nút vẫn hiển thị bình thường (có thể nhấn được) | Như mong đợi | Pass |
| 2 | Nhấn nút "Thêm vào giỏ hàng" lần thứ 2 | Hiển thị toast lỗi "Lỗi khi thêm vào giỏ hàng" (màu đỏ) | Như mong đợi | Pass |
| 3 | Kiểm tra lại giỏ hàng | Vẫn chỉ 1 item "ReactJS Cơ Bản" trong giỏ (không duplicate) | Như mong đợi | Pass |
| 4 | Kiểm tra số lượng item trên icon giỏ | Số lượng không thay đổi | Như mong đợi | Pass |

---

## TEST CASE: CART_003

**Test Case ID:** CART_003  
**Test Case Description:** Xóa khóa học khỏi giỏ hàng  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 10/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Người dùng đã đăng nhập thành công |
| 2   | Giỏ hàng có ít nhất một khóa học |
| 3   | Đang xem trang Giỏ hàng (/cart) |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Giỏ hàng có 2-3 khóa học |
| 2   | Khóa học cần xóa: "ReactJS Cơ Bản" (299,000đ) |
| 3   | URL trang: `/cart` |

---

### Test Scenario
**Kiểm tra chức năng xóa khóa học khỏi giỏ hàng**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Nhấn icon Trash (xóa) bên cạnh khóa học "ReactJS Cơ Bản" | Hiển thị dialog xác nhận hoặc xóa ngay lập tức | Như mong đợi | Pass |
| 2 | Xác nhận xóa (nếu có dialog) | Khóa học biến mất khỏi danh sách | Như mong đợi | Pass |
| 3 | Kiểm tra toast thông báo | Hiển thị "Xóa khỏi giỏ hàng thành công" (màu xanh) | Như mong đợi | Pass |
| 4 | Kiểm tra số lượng khóa học | Số lượng giảm từ 3 xuống 2 | Như mong đợi | Pass |
| 5 | Kiểm tra tổng tiền | Tóm tắt đơn hàng cập nhật, tổng tiền giảm đi | Như mong đợi | Pass |
| 6 | Refresh trang (F5) | Khóa học vẫn không có trong giỏ (persistent) | Như mong đợi | Pass |

---

## TEST CASE: CART_004

**Test Case ID:** CART_004  
**Test Case Description:** Xem giỏ hàng  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 10/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Người dùng đã đăng nhập thành công |
| 2   | Giỏ hàng có ít nhất 2-3 khóa học |
| 3   | Các khóa học có giá khác nhau (để test tính toán tổng) |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Khóa học 1: "ReactJS Cơ Bản" - 299,000đ (giá gốc 500,000, giảm 40%) |
| 2   | Khóa học 2: "Python Advanced" - 399,000đ (giá gốc 600,000, giảm 33%) |
| 3   | Khóa học 3: "NodeJS Backend" - 349,000đ (giá gốc 450,000, giảm 22%) |
| 4   | URL trang: `/cart` |

---

### Test Scenario
**Kiểm tra chức năng xem chi tiết giỏ hàng với dữ liệu đầy đủ**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Truy cập trang giỏ hàng | Trang tải thành công, hiển thị header "Giỏ hàng của bạn" với icon shopping cart | Như mong đợi | Pass |
| 2 | Kiểm tra danh sách sản phẩm | Hiển thị 3 khóa học với: thumbnail, tiêu đề, mô tả ngắn, giá, nút xóa | Như mong đợi | Pass |
| 3 | Kiểm tra hiển thị giá | Giá hiển thị: 299,000đ, 399,000đ, 349,000đ (đã tính giảm giá) | Như mong đợi | Pass |
| 4 | Kiểm tra checkbox select | Mỗi item có checkbox, mặc định tất cả được chọn | Như mong đợi | Pass |
| 5 | Kiểm tra tóm tắt đơn hàng | Hiển thị: "Khóa học đã chọn: 3", "Tổng tiền: 1,047,000đ" | Như mong đợi | Pass |
| 6 | Bỏ chọn 1 khóa học (ReactJS) | Checkbox được bỏ chọn, tóm tắt cập nhật: "Khóa học đã chọn: 2", "Tổng tiền: 748,000đ" | Như mong đợi | Pass |
| 7 | Chọn lại khóa học đó | Checkbox được chọn lại, tóm tắt cập nhật: "Khóa học đã chọn: 3", "Tổng tiền: 1,047,000đ" | Như mong đợi | Pass |
| 8 | Kiểm tra nút "Thanh toán" | Nút có màu xanh/blue, có thể nhấn (enabled) | Như mong đợi | Pass |

---

## TEST CASE: CART_005

**Test Case ID:** CART_005  
**Test Case Description:** Giỏ hàng rỗng  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 10/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Người dùng đã đăng nhập thành công |
| 2   | Giỏ hàng hiện tại không có khóa học nào (hoặc đã xóa hết) |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Giỏ hàng: rỗng (0 khóa học) |
| 2   | URL trang: `/cart` |

---

### Test Scenario
**Kiểm tra giao diện khi giỏ hàng rỗng**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Truy cập trang giỏ hàng khi giỏ rỗng | Trang tải thành công | Như mong đợi | Pass |
| 2 | Kiểm tra nội dung hiển thị | Hiển thị icon Shopping cart lớn, tiêu đề "Giỏ hàng đang trống" | Như mong đợi | Pass |
| 3 | Kiểm tra thông báo | Hiển thị thông báo "Bạn chưa thêm khóa học nào vào giỏ hàng." (màu xám) | Như mong đợi | Pass |
| 4 | Kiểm tra nút CTA | Có nút "Khám phá khóa học" (nền xanh đậm), nhấn được | Như mong đợi | Pass |
| 5 | Nhấn nút "Khám phá khóa học" | Chuyển hướng đến trang danh sách khóa học (/courses) | Như mong đợi | Pass |
| 6 | Quay lại /cart | Vẫn hiển thị giỏ hàng rỗng | Như mong đợi | Pass |

---

## Additional Edge Cases

### CART_006: Nút "Thanh toán" bị disable khi không chọn khóa học

| Step # | Step Details | Expected Results | Pass |
|--------|--------------|------------------|------|
| 1 | Giỏ hàng có khóa học, bỏ chọn tất cả items | Tất cả checkbox bị bỏ chọn | Pass |
| 2 | Kiểm tra nút "Thanh toán" | Nút bị disable (màu xám, không thể nhấn) | Pass |
| 3 | Kiểm tra dữ liệu tóm tắt | "Khóa học đã chọn: 0", "Tổng tiền: 0đ" | Pass |
| 4 | Chọn lại ít nhất 1 khóa học | Nút "Thanh toán" enable (có thể nhấn) | Pass |

### CART_007: Quay lại trang chủ từ giỏ hàng rỗng

| Step # | Step Details | Expected Results | Pass |
|--------|--------------|------------------|------|
| 1 | Ở trang giỏ hàng rỗng, nhấn "Quay về trang chủ" (link ở header) | Chuyển hướng về trang chủ (/) | Pass |
| 2 | Kiểm tra icon giỏ hàng ở navbar | Vẫn hiển thị đúng (0 hoặc rỗng) | Pass |

### CART_008: Thumbnail khóa học hiển thị đúng

| Step # | Step Details | Expected Results | Pass |
|--------|--------------|------------------|------|
| 1 | Mở giỏ hàng có khóa học | Thumbnail khóa học hiển thị ảnh đúng | Pass |
| 2 | Nếu thumbnail không có | Hiển thị placeholder (placehold.co/100x100) | Pass |
| 3 | Kiểm tra kích thước ảnh | Ảnh có kích thước cố định (w-28 h-20 ~ 112px x 80px) | Pass |

### CART_009: Responsive design - Mobile view

| Step # | Step Details | Expected Results | Pass |
|--------|--------------|------------------|------|
| 1 | Xem trang giỏ hàng trên mobile (< 768px) | Danh sách item chiếm full width | Pass |
| 2 | Kiểm tra tóm tắt đơn hàng | Tóm tắt hiển thị ở dưới danh sách (không sticky) | Pass |
| 3 | Scroll để xem các item | Danh sách cuộn mượt, không có lỗi layout | Pass |

### CART_010: Nhấn nút "Thanh toán"

| Step # | Step Details | Expected Results | Pass |
|--------|--------------|------------------|------|
| 1 | Giỏ hàng có 2-3 khóa học được chọn, nhấn "Thanh toán" | Hiển thị Modal "Chọn phương thức thanh toán" | Pass |
| 2 | Kiểm tra các tùy chọn thanh toán | Hiển thị "VNPay" và/hoặc "Ví điện tử" (nếu có) | Pass |
| 3 | Chọn phương thức và nhấn xác nhận | Chuyển hướng đến trang thanh toán | Pass |

### CART_011: Xóa tất cả item khi giỏ có nhiều khóa học

| Step # | Step Details | Expected Results | Pass |
|--------|--------------|------------------|------|
| 1 | Giỏ hàng có 5 khóa học | Hiển thị 5 dòng sản phẩm | Pass |
| 2 | Xóa 4 khóa học liên tiếp | Mỗi lần xóa, danh sách cập nhật | Pass |
| 3 | Xóa khóa học cuối cùng | Giỏ chuyển sang trạng thái rỗng (như CART_005) | Pass |

---

## Notes:
- Frontend sử dụng React + Redux (cartSlice)
- Toast notifications xuất hiện tự động sau 3 giây
- Giỏ hàng được lưu server-side (Backend MongoDB)
- Checkout xóa items khỏi giỏ và tạo Enrollment
- Tất cả items mặc định được chọn khi load trang
- Giá hiển thị đã tính chiết khấu: price = originalPrice × (1 - discountPercent/100)
- Nút "Thêm vào giỏ hàng" ở Course Detail nhấn xong sẽ không chuyển hướng
- Nút "Đăng ký ngay" ở Course Detail nhấn xong sẽ chuyển hướng đến /cart

