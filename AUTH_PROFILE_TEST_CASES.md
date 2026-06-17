# AUTH & PROFILE TEST CASES - Learning Platform (Frontend)

---

## PART 1: FORGOT PASSWORD (FP)

---

## TEST CASE: FP_001

**Test Case ID:** FP_001  
**Test Case Description:** Gửi OTP đặt lại mật khẩu thành công  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Truy cập trang Quên mật khẩu (/forgot-password) |
| 2   | Email người dùng tồn tại trong hệ thống |
| 3   | Kết nối email hoạt động bình thường |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Email: test@gmail.com (email hợp lệ và tồn tại) |
| 2   | URL trang: `/forgot-password` |

---

### Test Scenario
**Kiểm tra chức năng gửi OTP để đặt lại mật khẩu**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Truy cập trang Quên mật khẩu | Trang hiển thị form với tiêu đề "Quên mật khẩu?" | Như mong đợi | Pass |
| 2 | Kiểm tra nội dung form | Có trường Email, nút "Gửi OTP" | Như mong đợi | Pass |
| 3 | Nhập email hợp lệ: test@gmail.com | Email được nhập vào trường input | Như mong đợi | Pass |
| 4 | Nhấn nút "Gửi OTP" | Nút có trạng thái loading (loading spinner, text "Gửi OTP..." hoặc disabled) | Như mong đợi | Pass |
| 5 | Chờ phản hồi từ server | Backend trả về success response, frontend chuyển sang bước "otp" | Như mong đợi | Pass |
| 6 | Kiểm tra form mới | Hiển thị form nhập OTP với tiêu đề "Xác minh OTP" | Như mong đợi | Pass |
| 7 | Kiểm tra email trong backend | Email được lưu vào localStorage (hoặc Redux state) | Như mong đợi | Pass |
| 8 | Kiểm tra OTP được gửi | Backend ghi log OTP được gửi hoặc kiểm tra email | Như mong đợi | Pass |

---

## TEST CASE: FP_002

**Test Case ID:** FP_002  
**Test Case Description:** Email không tồn tại  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Ở trang Quên mật khẩu (/forgot-password) |
| 2   | Email cần test: notexist@gmail.com (không tồn tại trong hệ thống) |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Email: notexist@gmail.com |
| 2   | URL trang: `/forgot-password` |

---

### Test Scenario
**Kiểm tra hệ thống khi email không tồn tại**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Nhập email: notexist@gmail.com | Email được nhập vào trường | Như mong đợi | Pass |
| 2 | Nhấn nút "Gửi OTP" | Nút show loading state | Như mong đợi | Pass |
| 3 | Chờ phản hồi từ server | Backend trả về lỗi (email không tồn tại) | Như mong đợi | Pass |
| 4 | Kiểm tra error message | Hiển thị message: "Email không tồn tại trong hệ thống" (hoặc tương tự) | Như mong đợi | Pass |
| 5 | Kiểm tra form | Form không chuyển sang bước OTP, vẫn ở bước email | Như mong đợi | Pass |
| 6 | Người dùng có thể nhập lại | Có thể xóa email cũ và nhập email mới | Như mong đợi | Pass |

---

## TEST CASE: FP_003

**Test Case ID:** FP_003  
**Test Case Description:** Kiểm tra định dạng Email  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Ở trang Quên mật khẩu |
| 2   | Client-side validation có bật |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Email không hợp lệ: "testemailcom" |
| 2   | Email không hợp lệ: "test@.com" |
| 3   | Email không hợp lệ: "test@email" |
| 4   | Email hợp lệ: "test@email.com" |

---

### Test Scenario
**Kiểm tra validation định dạng email**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Nhập email: "testemailcom" | Email được nhập | Như mong đợi | Pass |
| 2 | Nhấn "Gửi OTP" | Hiển thị error message: "Email không hợp lệ" (frontend validation) | Như mong đợi | Pass |
| 3 | Nhập email: "test@.com" | Email được nhập | Như mong đợi | Pass |
| 4 | Nhấn "Gửi OTP" | Hiển thị error message: "Email không hợp lệ" | Như mong đợi | Pass |
| 5 | Nhập email: "test@email.com" | Email được nhập | Như mong đợi | Pass |
| 6 | Nhấn "Gửi OTP" | Không có error, tiếp tục process (hoặc hiển thị lỗi backend nếu email không tồn tại) | Như mong đợi | Pass |

---

## TEST CASE: FP_004

**Test Case ID:** FP_004  
**Test Case Description:** Kiểm tra trường Email bắt buộc  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Ở trang Quên mật khẩu |
| 2   | Trường Email trống |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Email: "" (trống) |

---

### Test Scenario
**Kiểm tra validation khi trường Email bắt buộc**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Trường Email để trống | Trường input không có dữ liệu | Như mong đợi | Pass |
| 2 | Nhấn "Gửi OTP" | Hiển thị error message: "Vui lòng nhập email" | Như mong đợi | Pass |
| 3 | Nút "Gửi OTP" không được gửi request | Không gọi API (request không được gửi) | Như mong đợi | Pass |

---

## PART 2: FORGOT PASSWORD OTP VERIFICATION (FPOTP)

---

## TEST CASE: FPOTP_001

**Test Case ID:** FPOTP_001  
**Test Case Description:** Xác thực OTP hợp lệ  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Người dùng đã gửi OTP thành công (ở bước FP_001) |
| 2   | OTP còn hạn (trong 5 phút) |
| 3   | Ở trang xác minh OTP |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | OTP: "123456" (OTP hợp lệ được gửi về email) |
| 2   | Email: test@gmail.com |

---

### Test Scenario
**Kiểm tra chức năng xác thực OTP hợp lệ**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Form hiển thị | Hiển thị 6 ô input cho OTP hoặc 1 input text | Như mong đợi | Pass |
| 2 | Nhập OTP: "123456" | OTP được nhập vào, có thể nhập qua 6 ô riêng biệt hoặc input chung | Như mong đợi | Pass |
| 3 | Nhấn "Xác minh" | Nút show loading state, gửi request xác minh OTP | Như mong đợi | Pass |
| 4 | Backend kiểm tra OTP | Backend xác thực OTP hợp lệ, lưu userId vào state | Như mong đợi | Pass |
| 5 | Chuyển sang bước Reset Password | Form chuyển sang "Đặt lại mật khẩu" với các trường mật khẩu | Như mong đợi | Pass |
| 6 | Kiểm tra flow | Không có error, tiếp tục quá trình đặt lại mật khẩu | Như mong đợi | Pass |

---

## TEST CASE: FPOTP_002

**Test Case ID:** FPOTP_002  
**Test Case Description:** Xác thực OTP không chính xác  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Người dùng ở trang xác minh OTP |
| 2   | OTP đã được gửi |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | OTP sai: "999999" (OTP không chính xác) |
| 2   | OTP đúng: "123456" |

---

### Test Scenario
**Kiểm tra hệ thống khi nhập OTP không chính xác**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Nhập OTP sai: "999999" | OTP được nhập vào | Như mong đợi | Pass |
| 2 | Nhấn "Xác minh" | Nút show loading state, gửi request | Như mong đợi | Pass |
| 3 | Backend kiểm tra OTP | Backend trả về lỗi: "OTP không chính xác" | Như mong đợi | Pass |
| 4 | Hiển thị error message | Bên dưới form hiển thị error (red box): "OTP không chính xác" | Như mong đợi | Pass |
| 5 | Form không chuyển bước | Vẫn ở trang xác minh OTP, không chuyển sang Reset Password | Như mong đợi | Pass |
| 6 | Người dùng có thể nhập lại | Có thể xóa OTP sai và nhập OTP đúng | Như mong đợi | Pass |

---

## TEST CASE: FPOTP_003

**Test Case ID:** FPOTP_003  
**Test Case Description:** Xác thực OTP hết hạn  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | OTP được gửi lần đầu (5 phút trước) |
| 2   | OTP đã hết hạn |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | OTP: "123456" (OTP hết hạn) |
| 2   | Thời gian hết hạn: > 5 phút |

---

### Test Scenario
**Kiểm tra hệ thống khi OTP hết hạn**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Chờ quá 5 phút (hoặc simulate) | OTP hết hạn trong backend | Như mong đợi | Pass |
| 2 | Nhập OTP cũ | OTP được nhập vào | Như mong đợi | Pass |
| 3 | Nhấn "Xác minh" | Gửi request xác minh | Như mong đợi | Pass |
| 4 | Backend kiểm tra | Backend trả về lỗi: "OTP hết hạn, vui lòng gửi OTP mới" | Như mong đợi | Pass |
| 5 | Hiển thị error message | Bên dưới form hiển thị error: "OTP hết hạn" | Như mong đợi | Pass |
| 6 | Có nút "Gửi lại OTP" | Hiển thị nút để gửi OTP mới, nhấn được | Như mong đợi | Pass |
| 7 | Nhấn "Gửi lại OTP" | Quay lại bước email hoặc gửi OTP mới | Như mong đợi | Pass |

---

## TEST CASE: FPOTP_004

**Test Case ID:** FPOTP_004  
**Test Case Description:** Bỏ trống OTP  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Ở trang xác minh OTP |
| 2   | Trường OTP trống |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | OTP: "" (trống) |

---

### Test Scenario
**Kiểm tra validation khi bỏ trống OTP**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Trường OTP để trống | Không nhập dữ liệu | Như mong đợi | Pass |
| 2 | Nhấn "Xác minh" | Hiển thị error message: "Vui lòng nhập OTP" | Như mong đợi | Pass |
| 3 | Không gửi request | API không được gọi | Như mong đợi | Pass |

---

## TEST CASE: FPOTP_005

**Test Case ID:** FPOTP_005  
**Test Case Description:** Kiểm tra nút "Gửi lại OTP" trong thời gian chờ  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Vừa gửi OTP (countdown timer bắt đầu từ 5 phút) |
| 2   | Timer còn > 0 giây |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Thời gian chờ: 300 giây (5 phút) |

---

### Test Scenario
**Kiểm tra trạng thái nút "Gửi lại OTP" khi timer còn chạy**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Trang OTP vừa hiển thị | Có nút "Gửi lại OTP" nhưng disabled (màu xám, không thể nhấn) | Như mong đợi | Pass |
| 2 | Kiểm tra countdown timer | Hiển thị countdown: "4:59", "4:58"... | Như mong đợi | Pass |
| 3 | Timer đang chạy | Mỗi giây giảm đi 1 | Như mong đợi | Pass |
| 4 | Cố gắng nhấn "Gửi lại OTP" | Nút không có hiệu ứng, không gửi request | Như mong đợi | Pass |
| 5 | Kiểm tra text nút | Hiển thị: "Gửi lại OTP trong 4:59" hoặc "Disabled" | Như mong đợi | Pass |

---

## TEST CASE: FPOTP_006

**Test Case ID:** FPOTP_006  
**Test Case Description:** Kiểm tra bộ đếm OTP khi tải lại trang  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Vừa gửi OTP, timer đang chạy (ví dụ: 3:45 còn lại) |
| 2   | Đang ở trang xác minh OTP |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Thời gian: ~3:45 giây đã trôi qua |

---

### Test Scenario
**Kiểm tra timer được khôi phục khi reload trang**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Trang OTP đang hiển thị, timer = 3:45 | Timer đang chạy bình thường | Như mong đợi | Pass |
| 2 | Nhấn F5 (reload trang) | Trang reload, Redux state hoặc localStorage được khôi phục | Như mong đợi | Pass |
| 3 | Kiểm tra form OTP | Form OTP hiển thị lại | Như mong đợi | Pass |
| 4 | Kiểm tra timer | Timer phục hồi giá trị gần 3:45 (có thể ±1-2 giây) | Như mong đợi | Pass |
| 5 | Nút "Gửi lại OTP" vẫn disabled | Vì timer chưa hết | Như mong đợi | Pass |

---

## PART 3: RESET PASSWORD (RESET)

---

## TEST CASE: RESET_001

**Test Case ID:** RESET_001  
**Test Case Description:** Đặt mật khẩu mới thành công  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Đã xác minh OTP thành công (FPOTP_001) |
| 2   | Ở trang Reset Password |
| 3   | Có mật khẩu mới hợp lệ |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Mật khẩu mới: "NewPass123!" (có 8+ ký tự, chữ hoa, chữ thường, số) |
| 2   | Xác nhận mật khẩu: "NewPass123!" |

---

### Test Scenario
**Kiểm tra chức năng đặt mật khẩu mới thành công**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Form Reset Password hiển thị | Có 2 trường: "Mật khẩu mới", "Xác nhận mật khẩu", nút "Đặt lại mật khẩu" | Như mong đợi | Pass |
| 2 | Nhập mật khẩu mới: "NewPass123!" | Mật khẩu được nhập, hiển thị * (ẩn mật khẩu mặc định) | Như mong đợi | Pass |
| 3 | Kiểm tra password strength hint | Hiển thị gợi ý: "Phải chứa: 8+ ký tự, chữ hoa, chữ thường, số" | Như mong đợi | Pass |
| 4 | Nhập xác nhận mật khẩu: "NewPass123!" | Mật khẩu được nhập | Như mong đợi | Pass |
| 5 | Nhấn "Đặt lại mật khẩu" | Nút show loading state, gửi request | Như mong đợi | Pass |
| 6 | Backend xác thực | Backend kiểm tra OTP, lưu mật khẩu mới, trả về success | Như mong đợi | Pass |
| 7 | Chuyển sang trang Success | Hiển thị: checkmark icon, "Thành công!", "Bạn có thể đăng nhập với mật khẩu mới" | Như mong đợi | Pass |
| 8 | Kiểm tra mật khẩu trong backend | Mật khẩu được hash và lưu vào DB | Như mong đợi | Pass |

---

## TEST CASE: RESET_002

**Test Case ID:** RESET_002  
**Test Case Description:** Kiểm tra các trường bắt buộc  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Ở trang Reset Password |
| 2   | Các trường để trống |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Mật khẩu mới: "" (trống) |
| 2   | Xác nhận mật khẩu: "" (trống) |

---

### Test Scenario
**Kiểm tra validation khi bỏ trống các trường bắt buộc**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Không nhập dữ liệu vào trường "Mật khẩu mới" | Trường để trống | Như mong đợi | Pass |
| 2 | Nhấn "Đặt lại mật khẩu" | Hiển thị error: "Vui lòng nhập mật khẩu mới" | Như mong đợi | Pass |
| 3 | Không gửi request | API không được gọi | Như mong đợi | Pass |
| 4 | Chỉ nhập "Mật khẩu mới", bỏ trống "Xác nhận" | Trường Xác nhận để trống | Như mong đợi | Pass |
| 5 | Nhấn "Đặt lại mật khẩu" | Hiển thị error: "Vui lòng nhập xác nhận mật khẩu" | Như mong đợi | Pass |

---

## TEST CASE: RESET_003

**Test Case ID:** RESET_003  
**Test Case Description:** Kiểm tra độ mạnh mật khẩu  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Ở trang Reset Password |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Mật khẩu yếu: "pass" (< 8 ký tự, không có chữ hoa, số) |
| 2   | Mật khẩu yếu: "password" (8+ ký tự nhưng không có chữ hoa, số) |
| 3   | Mật khẩu yếu: "Password" (không có số) |
| 4   | Mật khẩu mạnh: "NewPass123!" |

---

### Test Scenario
**Kiểm tra validation độ mạnh mật khẩu**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Nhập mật khẩu: "pass" | Mật khẩu được nhập | Như mong đợi | Pass |
| 2 | Nhấn "Đặt lại mật khẩu" | Hiển thị error: "Mật khẩu phải chứa: ít nhất 8 ký tự, 1 chữ hoa, 1 chữ thường, 1 chữ số" | Như mong đợi | Pass |
| 3 | Nhập mật khẩu: "password" | Mật khẩu được nhập | Như mong đợi | Pass |
| 4 | Nhấn "Đặt lại mật khẩu" | Hiển thị error: "Mật khẩu phải chứa: 1 chữ hoa, 1 chữ số" | Như mong đợi | Pass |
| 5 | Nhập mật khẩu: "Password" | Mật khẩu được nhập | Như mong đợi | Pass |
| 6 | Nhấn "Đặt lại mật khẩu" | Hiển thị error: "Mật khẩu phải chứa: 1 chữ số" | Như mong đợi | Pass |
| 7 | Nhập mật khẩu: "NewPass123!" | Mật khẩu được nhập (hoặc hiển thị checkmark nếu có real-time validation) | Như mong đợi | Pass |
| 8 | Nhấn "Đặt lại mật khẩu" | Không có error (nếu các trường hợp khác hợp lệ) | Như mong đợi | Pass |

---

## TEST CASE: RESET_004

**Test Case ID:** RESET_004  
**Test Case Description:** Kiểm tra xác nhận mật khẩu  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Ở trang Reset Password |
| 2   | Mật khẩu mới và xác nhận mật khẩu không khớp |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Mật khẩu mới: "NewPass123!" |
| 2   | Xác nhận mật khẩu: "NewPass124!" (khác 1 ký tự) |

---

### Test Scenario
**Kiểm tra validation xác nhận mật khẩu không khớp**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Nhập mật khẩu mới: "NewPass123!" | Mật khẩu được nhập | Như mong đợi | Pass |
| 2 | Nhập xác nhận: "NewPass124!" (khác) | Xác nhận mật khẩu được nhập | Như mong đợi | Pass |
| 3 | Nhấn "Đặt lại mật khẩu" | Hiển thị error: "Mật khẩu không khớp" | Như mong đợi | Pass |
| 4 | Sửa xác nhận mật khẩu thành: "NewPass123!" | Xác nhận được cập nhật | Như mong đợi | Pass |
| 5 | Nhấn "Đặt lại mật khẩu" | Không có error, tiếp tục xử lý | Như mong đợi | Pass |

---

## TEST CASE: RESET_005

**Test Case ID:** RESET_005  
**Test Case Description:** Không cho phép sử dụng mật khẩu cũ  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Ở trang Reset Password (đang trong forgot password flow) |
| 2   | Có thông tin mật khẩu cũ từ backend |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Mật khẩu cũ: "OldPass123!" |
| 2   | Mật khẩu mới: "OldPass123!" (sử dụng lại mật khẩu cũ) |

---

### Test Scenario
**Kiểm tra validation khi sử dụng lại mật khẩu cũ**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Nhập mật khẩu mới: "OldPass123!" (mật khẩu cũ) | Mật khẩu được nhập | Như mong đợi | Pass |
| 2 | Nhập xác nhận: "OldPass123!" | Xác nhận được nhập | Như mong đợi | Pass |
| 3 | Nhấn "Đặt lại mật khẩu" | Gửi request tới backend, backend kiểm tra | Như mong đợi | Pass |
| 4 | Backend so sánh mật khẩu | Backend trả về error: "Mật khẩu mới không được trùng với mật khẩu cũ" | Như mong đợi | Pass |
| 5 | Hiển thị error message | Bên dưới form hiển thị error (red box) | Như mong đợi | Pass |
| 6 | Người dùng nhập mật khẩu mới khác | Ví dụ: "NewPass456!" | Như mong đợi | Pass |
| 7 | Nhấn "Đặt lại mật khẩu" lần 2 | Request gửi đi, mật khẩu được cập nhật thành công | Như mong đợi | Pass |

---

## PART 4: PROFILE

---

## TEST CASE: PROFILE_001

**Test Case ID:** PROFILE_001  
**Test Case Description:** Xem thông tin cá nhân  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Người dùng đã đăng nhập thành công |
| 2   | Truy cập trang Profile (/profile) |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | URL: `/profile` |
| 2   | User: test@gmail.com (đã đăng nhập) |

---

### Test Scenario
**Kiểm tra chức năng xem thông tin cá nhân**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Truy cập trang Profile | Trang tải, hiển thị loading spinner | Như mong đợi | Pass |
| 2 | Chờ tải dữ liệu | Gọi API GET /api/profile, backend trả về dữ liệu user | Như mong đợi | Pass |
| 3 | Kiểm tra ProfileCard | Hiển thị thông tin: Ảnh đại diện, Tên, Email, Số điện thoại, Địa chỉ | Như mong đợi | Pass |
| 4 | Kiểm tra dữ liệu | Các thông tin hiển thị đúng với dữ liệu trong DB | Như mong đợi | Pass |
| 5 | Kiểm tra nút chỉnh sửa | Có nút "Chỉnh sửa" để mở modal | Như mong đợi | Pass |
| 6 | Kiểm tra nút đổi mật khẩu | Có nút "Đổi mật khẩu" | Như mong đợi | Pass |

---

## TEST CASE: PROFILE_002

**Test Case ID:** PROFILE_002  
**Test Case Description:** Cập nhật họ tên  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Ở trang Profile |
| 2   | Mở EditProfileModal |
| 3   | Có trường "Họ tên" |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Tên cũ: "Nguyễn Văn A" |
| 2   | Tên mới: "Trần Văn B" |

---

### Test Scenario
**Kiểm tra chức năng cập nhật họ tên**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Nhấn nút "Chỉnh sửa" | Mở modal EditProfileModal | Như mong đợi | Pass |
| 2 | Kiểm tra form | Hiển thị trường "Họ tên" với giá trị: "Nguyễn Văn A" | Như mong đợi | Pass |
| 3 | Xóa tên cũ | Tên được xóa sạch | Như mong đợi | Pass |
| 4 | Nhập tên mới: "Trần Văn B" | Tên mới được nhập | Như mong đợi | Pass |
| 5 | Nhấn "Lưu" | Nút show loading, gửi request PATCH /api/profile/name | Như mong đợi | Pass |
| 6 | Backend cập nhật | Backend lưu tên mới vào DB | Như mong đợi | Pass |
| 7 | Hiển thị thành công | Toast success: "Cập nhật thành công", modal đóng | Như mong đợi | Pass |
| 8 | Kiểm tra ProfileCard | Tên trên ProfileCard cập nhật thành "Trần Văn B" | Như mong đợi | Pass |
| 9 | Refresh trang | Tên vẫn là "Trần Văn B" (persistent) | Như mong đợi | Pass |

---

## TEST CASE: PROFILE_003

**Test Case ID:** PROFILE_003  
**Test Case Description:** Cập nhật ảnh đại diện  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Ở trang Profile |
| 2   | Mở EditProfileModal |
| 3   | Có trường upload ảnh |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | File ảnh: profile.jpg (2MB, định dạng PNG/JPG hợp lệ) |

---

### Test Scenario
**Kiểm tra chức năng cập nhật ảnh đại diện**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Nhấn nút "Chỉnh sửa" | Mở modal EditProfileModal | Như mong đợi | Pass |
| 2 | Kiểm tra trường ảnh | Có trường upload hoặc choose file button | Như mong đợi | Pass |
| 3 | Nhấn chọn file | File chooser dialog mở | Như mong đợi | Pass |
| 4 | Chọn file: profile.jpg | File được chọn | Như mong đợi | Pass |
| 5 | Kiểm tra preview | Preview ảnh được hiển thị hoặc filename hiển thị | Như mong đợi | Pass |
| 6 | Nhấn "Lưu" | Gửi request multipart/form-data tới /api/profile | Như mong đợi | Pass |
| 7 | Backend lưu ảnh | Ảnh được upload lên server (S3/R2/disk) | Như mong đợi | Pass |
| 8 | Hiển thị thành công | Toast success, modal đóng | Như mong đợi | Pass |
| 9 | Kiểm tra ProfileCard | Ảnh đại diện được cập nhật | Như mong đợi | Pass |

---

## TEST CASE: PROFILE_004

**Test Case ID:** PROFILE_004  
**Test Case Description:** Cập nhật email  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Ở trang Profile |
| 2   | Mở EditProfileModal |
| 3   | Email cũ: test@gmail.com |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Email mới: newemail@gmail.com |
| 2   | Email không hợp lệ: "notanemail" |
| 3   | Email đã tồn tại: existing@gmail.com |

---

### Test Scenario
**Kiểm tra chức năng cập nhật email**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Nhấn "Chỉnh sửa" | Modal mở, hiển thị trường Email | Như mong đợi | Pass |
| 2 | Email hiện tại | Hiển thị: "test@gmail.com" | Như mong đợi | Pass |
| 3 | Sửa email thành: "newemail@gmail.com" | Email được nhập | Như mong đợi | Pass |
| 4 | Nhấn "Lưu" | Gửi request cập nhật | Như mong đợi | Pass |
| 5 | Backend xác nhận email | Backend kiểm tra email hợp lệ và chưa tồn tại | Như mong đợi | Pass |
| 6 | Cập nhật thành công | Toast success, email được cập nhật | Như mong đợi | Pass |
| 7 | Test email không hợp lệ | Nhập: "notanemail", nhấn "Lưu" | Như mong đợi | Pass |
| 8 | Hiển thị error | Error message: "Email không hợp lệ" | Như mong đợi | Pass |
| 9 | Test email tồn tại | Nhập email đã tồn tại của user khác, nhấn "Lưu" | Như mong đợi | Pass |
| 10 | Hiển thị error | Error message: "Email này đã được sử dụng" | Như mong đợi | Pass |

---

## TEST CASE: PROFILE_005

**Test Case ID:** PROFILE_005  
**Test Case Description:** Đổi mật khẩu  
**Created By:** Team QA  
**Reviewed By:** -  
**Version:** 1.0  
**Date Tested:** 15/06/2026  
**Test Case Status:** Pass/Fail/Not executed/Suspended/Crashed  

---

### QA Tester's Log
**Status:** Đã hoàn thành

---

### Prerequisites:
| S # | Prerequisites |
|-----|---------------|
| 1   | Ở trang Profile |
| 2   | Người dùng biết mật khẩu hiện tại |

### Test Data:
| S # | Test Data |
|-----|-----------|
| 1   | Mật khẩu hiện tại: "OldPass123!" |
| 2   | Mật khẩu mới: "NewPass456!" (khác mật khẩu cũ) |
| 3   | Xác nhận: "NewPass456!" |

---

### Test Scenario
**Kiểm tra chức năng đổi mật khẩu**

| Step # | Step Details | Expected Results | Actual Results | Pass / Fail / Not executed / Suspended / Crashed |
|--------|--------------|------------------|-----------------|---------------------------------------------------|
| 1 | Nhấn nút "Đổi mật khẩu" | Modal mở với 3 trường: Mật khẩu hiện tại, Mật khẩu mới, Xác nhận | Như mong đợi | Pass |
| 2 | Nhập mật khẩu hiện tại: "OldPass123!" | Mật khẩu được nhập (ẩn dưới dạng *) | Như mong đợi | Pass |
| 3 | Nhập mật khẩu mới: "NewPass456!" | Mật khẩu mới được nhập | Như mong đợi | Pass |
| 4 | Nhập xác nhận: "NewPass456!" | Xác nhận được nhập | Như mong đợi | Pass |
| 5 | Nhấn "Lưu" | Nút show loading, gửi request tới backend | Như mong đợi | Pass |
| 6 | Backend xác thực | Backend kiểm tra mật khẩu hiện tại, so sánh với DB | Như mong đợi | Pass |
| 7 | Cập nhật mật khẩu | Mật khẩu mới được hash và lưu vào DB | Như mong đợi | Pass |
| 8 | Hiển thị thành công | Toast success: "Đổi mật khẩu thành công", modal đóng | Như mong đợi | Pass |
| 9 | Test mật khẩu cũ sai | Nhập mật khẩu hiện tại sai, nhấn "Lưu" | Như mong đợi | Pass |
| 10 | Hiển thị error | Toast error: "Mật khẩu hiện tại không chính xác" | Như mong đợi | Pass |
| 11 | Test login với mật khẩu mới | Logout, login với email + mật khẩu mới "NewPass456!" | Như mong đợi | Pass |
| 12 | Đăng nhập thành công | Login thành công với mật khẩu mới | Như mong đợi | Pass |

---

## Additional Edge Cases & Notes

### PROFILE_006: Validation các trường bắt buộc

| Step # | Step Details | Expected Results | Pass |
|--------|--------------|------------------|------|
| 1 | Mở modal, bỏ trống trường "Họ tên" | Trường không có dữ liệu | Pass |
| 2 | Nhấn "Lưu" | Error message: "Tên phải có ít nhất 2 ký tự" | Pass |

### PROFILE_007: Cập nhật thông tin đồng thời

| Step # | Step Details | Expected Results | Pass |
|--------|--------------|------------------|------|
| 1 | Mở 2 tab cùng lúc và cập nhật thông tin | Các cập nhật được ghi nhận | Pass |
| 2 | Refresh tab khác | Thông tin được sync từ server | Pass |

### PROFILE_008: Test timeout khi update profile

| Step # | Step Details | Expected Results | Pass |
|--------|--------------|------------------|------|
| 1 | Gửi request update profile nhưng network chậm | Loading state hiển thị | Pass |
| 2 | Chờ timeout (> 30s) | Hiển thị error: "Kết nối hết thời gian chờ" | Pass |

---

## Summary Notes:
- **Frontend validation:** Kiểm tra định dạng, độ mạnh mật khẩu, trường bắt buộc
- **Backend validation:** Kiểm tra trùng lặp email, OTP hết hạn, mật khẩu cũ
- **Toast notifications:** Tất cả hành động thành công/thất bại đều có toast thông báo
- **Error handling:** Các lỗi từ backend được hiển thị trong modal/form
- **State persistence:** Dữ liệu được lưu trong Redux/localStorage
- **API endpoints:**
  - POST /api/auth/send-password-reset-otp (gửi OTP)
  - POST /api/auth/verify-password-reset-otp (xác minh OTP)
  - POST /api/auth/reset-password (đặt lại mật khẩu)
  - GET /api/profile (lấy thông tin)
  - PATCH /api/profile/name, /profile/phone, /profile/address (cập nhật)
  - PATCH /api/profile/change-password (đổi mật khẩu)

