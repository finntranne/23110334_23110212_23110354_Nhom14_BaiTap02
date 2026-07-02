/**
 * @file tests/admin.test.js
 * @description Kiểm thử tích hợp (Integration Tests) cho Module Quản trị viên.
 *
 * Các chức năng được kiểm thử:
 *  1. Dashboard thống kê
 *  2. Phê duyệt / Từ chối khóa học
 *  3. Quản lý mã giảm giá (Coupon)
 *  4. Quản lý đơn hàng
 *  5. Quản lý đánh giá
 *  6. Quản lý người dùng
 *  7. Chat hỗ trợ (API phía admin)
 */

const request = require("supertest");
// Import app test (KHÔNG gọi listen() để tránh lỗi EADDRINUSE)
const app = require("./app");
const { connectTestDB, seedTestData, cleanupTestDB } = require("./setup");

// ================================================================
//  THIẾT LẬP MÔI TRƯỜNG TEST
// ================================================================
let testData = {};

beforeAll(async () => {
  await connectTestDB();
  testData = await seedTestData();
});

afterAll(async () => {
  await cleanupTestDB();
});

// ================================================================
//  CHỨC NĂNG 1: DASHBOARD THỐNG KÊ
// ================================================================
describe("📊 Module Quản trị viên - Dashboard thống kê", () => {

  test("TC01 - Admin xem dashboard tổng quan thành công", async () => {
    const res = await request(app)
      .get("/api/stats/admin/dashboard")
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
    // Kiểm tra có dữ liệu thống kê cơ bản
    const data = res.body.data || res.body;
    expect(data).toBeDefined();
  });

  test("TC02 - Học viên thường truy cập dashboard admin bị từ chối (403)", async () => {
    await request(app)
      .get("/api/stats/admin/dashboard")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .expect(403);
  });

  test("TC03 - Truy cập dashboard khi chưa đăng nhập trả về 401", async () => {
    await request(app)
      .get("/api/stats/admin/dashboard")
      .expect(401);
  });

  test("TC04 - Admin xem biểu đồ doanh thu theo thời gian", async () => {
    const res = await request(app)
      .get("/api/stats/admin/revenue")
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
  });

  test("TC05 - Admin xem biểu đồ dòng tiền (cashflow)", async () => {
    const res = await request(app)
      .get("/api/stats/admin/cashflow")
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
  });

  test("TC06 - Admin xem biểu đồ khách hàng mới", async () => {
    const res = await request(app)
      .get("/api/stats/admin/new-customers")
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
  });

  test("TC07 - Admin xem danh sách sản phẩm bán chạy nhất", async () => {
    const res = await request(app)
      .get("/api/stats/admin/top-products")
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
  });
});

// ================================================================
//  CHỨC NĂNG 2: PHÊ DUYỆT / TỪ CHỐI KHÓA HỌC
// ================================================================
describe("✅ Module Quản trị viên - Phê duyệt / Từ chối khóa học", () => {

  test("TC08 - Admin xem tất cả khóa học để quản lý", async () => {
    const res = await request(app)
      .get("/api/course/admin/all")
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
    const courses = res.body.data || res.body.courses || res.body;
    expect(Array.isArray(courses) || typeof courses === "object").toBe(true);
  });

  test("TC09 - Học viên thường không thể xem danh sách quản lý khóa học (403)", async () => {
    await request(app)
      .get("/api/course/admin/all")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .expect(403);
  });

  test("TC10 - Admin phê duyệt một khóa học đang chờ duyệt", async () => {
    const pendingCourseId = testData.pendingCourse._id.toString();

    const res = await request(app)
      .put(`/api/course/admin/${pendingCourseId}`)
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .send({ approvalStatus: "approved" })
      .expect("Content-Type", /json/);

    expect([200, 201]).toContain(res.status);
    if (res.status === 200 || res.status === 201) {
      const updated = res.body.data || res.body.course || res.body;
      if (updated?.approvalStatus) {
        expect(updated.approvalStatus).toBe("approved");
      }
    }
  });

  test("TC11 - Admin từ chối một khóa học (status = rejected)", async () => {
    const approvedCourseId = testData.approvedCourse._id.toString();

    const res = await request(app)
      .put(`/api/course/admin/${approvedCourseId}`)
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .send({
        approvalStatus: "rejected",
        rejectionReason: "Nội dung khóa học chưa đủ chất lượng",
      })
      .expect("Content-Type", /json/);

    expect([200, 201]).toContain(res.status);
  });

  test("TC12 - Admin từ chối khóa học không cần thiết trả về lỗi", async () => {
    const fakeId = "000000000000000000000000";

    const res = await request(app)
      .put(`/api/course/admin/${fakeId}`)
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .send({ approvalStatus: "rejected" })
      .expect("Content-Type", /json/);

    expect([404, 400]).toContain(res.status);
  });

  test("TC13 - Học viên không thể phê duyệt khóa học (403)", async () => {
    const courseId = testData.pendingCourse._id.toString();

    await request(app)
      .put(`/api/course/admin/${courseId}`)
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({ approvalStatus: "approved" })
      .expect(403);
  });
});

// ================================================================
//  CHỨC NĂNG 3: QUẢN LÝ MÃ GIẢM GIÁ (COUPON)
// ================================================================
describe("🏷️  Module Quản trị viên - Quản lý mã giảm giá", () => {
  let newCouponId;

  test("TC14 - Admin xem danh sách tất cả mã giảm giá", async () => {
    const res = await request(app)
      .get("/api/admin/coupons")
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
    const coupons = res.body.data || res.body.coupons || res.body;
    expect(Array.isArray(coupons) || typeof coupons === "object").toBe(true);
  });

  test("TC15 - Học viên không thể xem danh sách mã giảm giá (403)", async () => {
    await request(app)
      .get("/api/admin/coupons")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .expect(403);
  });

  test("TC16 - Admin tạo mới mã giảm giá hợp lệ", async () => {
    const res = await request(app)
      .post("/api/admin/coupons")
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .send({
        code: "NEWTEST20",
        type: "percent",    // enum trong model: "percent" | "fixed"
        value: 20,
        minOrderAmount: 200000,
        maxUsage: 50,
        isActive: true,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      })
      .expect("Content-Type", /json/);

    expect([200, 201]).toContain(res.status);
    if (res.status === 200 || res.status === 201) {
      const coupon = res.body.data || res.body.coupon || res.body;
      newCouponId = coupon?._id || coupon?.id;
      expect(coupon).toBeDefined();
    }
  });

  test("TC17 - Admin tạo mã giảm giá trùng lặp trả về lỗi", async () => {
    const res = await request(app)
      .post("/api/admin/coupons")
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .send({
        code: "TESTCODE10", // Code đã tồn tại từ seed
        type: "percent",
        value: 15,
        minOrderAmount: 100000,
        maxUsage: 10,
        isActive: true,
      })
      .expect("Content-Type", /json/);

    // Phải trả về lỗi 400 hoặc 409 (Conflict)
    expect([400, 409]).toContain(res.status);
  });

  test("TC18 - Admin tạo mã giảm giá thiếu các trường bắt buộc trả về lỗi", async () => {
    const res = await request(app)
      .post("/api/admin/coupons")
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .send({
        // Thiếu code, discountType, discountValue
        maxUsage: 10,
      })
      .expect("Content-Type", /json/);

    expect([400, 422]).toContain(res.status);
  });

  test("TC19 - Admin cập nhật thông tin mã giảm giá", async () => {
    const couponId = testData.coupon._id.toString();

    const res = await request(app)
      .put(`/api/admin/coupons/${couponId}`)
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .send({
        discountValue: 15,
        maxUsage: 200,
        isActive: true,
      })
      .expect("Content-Type", /json/);

    expect([200, 201]).toContain(res.status);
  });

  test("TC20 - Admin vô hiệu hóa (deactivate) mã giảm giá", async () => {
    const couponId = testData.coupon._id.toString();

    const res = await request(app)
      .put(`/api/admin/coupons/${couponId}`)
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .send({ isActive: false })
      .expect("Content-Type", /json/);

    expect([200, 201]).toContain(res.status);
  });

  test("TC21 - Admin xóa mã giảm giá", async () => {
    // Dùng couponId mới được tạo trong TC16, hoặc fallback
    const idToDelete = newCouponId || testData.coupon._id.toString();

    const res = await request(app)
      .delete(`/api/admin/coupons/${idToDelete}`)
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/);

    expect([200, 204]).toContain(res.status);
  });

  test("TC22 - Admin xóa mã giảm giá không tồn tại trả về 404", async () => {
    const fakeId = "000000000000000000000001";

    const res = await request(app)
      .delete(`/api/admin/coupons/${fakeId}`)
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/);

    expect([404, 400]).toContain(res.status);
  });
});

// ================================================================
//  CHỨC NĂNG 4: QUẢN LÝ ĐƠN HÀNG
// ================================================================
describe("🛒 Module Quản trị viên - Quản lý đơn hàng", () => {

  test("TC23 - Admin xem danh sách tất cả đơn hàng", async () => {
    const res = await request(app)
      .get("/api/admin/orders")
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
    const orders = res.body.data || res.body.orders || res.body;
    expect(Array.isArray(orders) || typeof orders === "object").toBe(true);
  });

  test("TC24 - Học viên không thể xem danh sách đơn hàng tất cả (403)", async () => {
    await request(app)
      .get("/api/admin/orders")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .expect(403);
  });

  test("TC25 - Truy cập danh sách đơn hàng khi chưa đăng nhập trả về 401", async () => {
    await request(app)
      .get("/api/admin/orders")
      .expect(401);
  });

  test("TC26 - Admin lọc đơn hàng theo trạng thái (status)", async () => {
    const res = await request(app)
      .get("/api/admin/orders")
      .query({ status: "completed" })
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect(200);

    expect(res.body).toBeDefined();
  });

  test("TC27 - Admin cập nhật trạng thái đơn hàng", async () => {
    const orderId = testData.order._id.toString();

    const res = await request(app)
      .put(`/api/admin/orders/${orderId}/status`)
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .send({ status: "completed" })
      .expect("Content-Type", /json/);

    expect([200, 201]).toContain(res.status);
  });

  test("TC28 - Admin cập nhật trạng thái đơn hàng không tồn tại trả về 404", async () => {
    const fakeId = "000000000000000000000002";

    const res = await request(app)
      .put(`/api/admin/orders/${fakeId}/status`)
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .send({ status: "cancelled" })
      .expect("Content-Type", /json/);

    expect([404, 400]).toContain(res.status);
  });

  test("TC29 - Admin phân trang danh sách đơn hàng", async () => {
    const res = await request(app)
      .get("/api/admin/orders")
      .query({ page: 1, limit: 10 })
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect(200);

    expect(res.body).toBeDefined();
  });
});

// ================================================================
//  CHỨC NĂNG 5: QUẢN LÝ ĐÁNH GIÁ
// ================================================================
describe("⭐ Module Quản trị viên - Quản lý đánh giá", () => {

  test("TC30 - Admin xem tất cả đánh giá từ tất cả khóa học", async () => {
    const res = await request(app)
      .get("/api/review/admin/all")
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
    const reviews = res.body.data || res.body.reviews || res.body;
    expect(Array.isArray(reviews) || typeof reviews === "object").toBe(true);
  });

  test("TC31 - Học viên không thể xem tất cả đánh giá quản trị (403)", async () => {
    await request(app)
      .get("/api/review/admin/all")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .expect(403);
  });

  test("TC32 - Admin lọc đánh giá theo số sao (rating)", async () => {
    const res = await request(app)
      .get("/api/review/admin/all")
      .query({ rating: 5 })
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect(200);

    expect(res.body).toBeDefined();
  });

  test("TC33 - Admin xóa một đánh giá vi phạm", async () => {
    const reviewId = testData.review._id.toString();

    const res = await request(app)
      .delete(`/api/review/admin/${reviewId}`)
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/);

    expect([200, 204]).toContain(res.status);
  });

  test("TC34 - Admin xóa đánh giá không tồn tại trả về 404", async () => {
    const fakeId = "000000000000000000000003";

    const res = await request(app)
      .delete(`/api/review/admin/${fakeId}`)
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/);

    expect([404, 400]).toContain(res.status);
  });

  test("TC35 - Admin cảnh báo người dùng về đánh giá vi phạm", async () => {
    const reviewId = testData.review._id.toString();

    const res = await request(app)
      .post(`/api/review/admin/${reviewId}/warn`)
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .send({ reason: "Đánh giá chứa nội dung không phù hợp" })
      .expect("Content-Type", /json/);

    // 200 OK hoặc 404 nếu review đã bị xóa trong TC33
    expect([200, 201, 404]).toContain(res.status);
  });

  test("TC36 - Học viên không thể xóa đánh giá của người khác qua admin route (403)", async () => {
    const reviewId = testData.review._id.toString();

    await request(app)
      .delete(`/api/review/admin/${reviewId}`)
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .expect(403);
  });
});

// ================================================================
//  CHỨC NĂNG 6: QUẢN LÝ NGƯỜI DÙNG
// ================================================================
describe("👥 Module Quản trị viên - Quản lý người dùng", () => {

  test("TC37 - Admin xem danh sách tất cả người dùng", async () => {
    const res = await request(app)
      .get("/api/admin/users")
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
    const users = res.body.data || res.body.users || res.body;
    expect(Array.isArray(users) || typeof users === "object").toBe(true);
  });

  test("TC38 - Học viên không thể xem danh sách người dùng (403)", async () => {
    await request(app)
      .get("/api/admin/users")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .expect(403);
  });

  test("TC39 - Truy cập danh sách người dùng khi chưa đăng nhập trả về 401", async () => {
    await request(app)
      .get("/api/admin/users")
      .expect(401);
  });

  test("TC40 - Admin tìm kiếm người dùng theo tên hoặc email", async () => {
    const res = await request(app)
      .get("/api/admin/users")
      .query({ search: "student_test" })
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect(200);

    expect(res.body).toBeDefined();
  });

  test("TC41 - Admin cấm (ban) một người dùng", async () => {
    const studentId = testData.student._id.toString();

    const res = await request(app)
      .put(`/api/admin/users/${studentId}/ban`)
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .send({ reason: "Vi phạm điều khoản sử dụng" })
      .expect("Content-Type", /json/);

    expect([200, 201]).toContain(res.status);
    if (res.status === 200 || res.status === 201) {
      const user = res.body.data || res.body.user || res.body;
      // Kiểm tra trạng thái ban nếu API trả về
      if (user?.isActive !== undefined) {
        expect(user.isActive).toBe(false);
      }
    }
  });

  test("TC42 - Admin bỏ cấm (unban) một người dùng", async () => {
    const studentId = testData.student._id.toString();

    const res = await request(app)
      .put(`/api/admin/users/${studentId}/unban`)
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/);

    expect([200, 201]).toContain(res.status);
    if (res.status === 200 || res.status === 201) {
      const user = res.body.data || res.body.user || res.body;
      if (user?.isActive !== undefined) {
        expect(user.isActive).toBe(true);
      }
    }
  });

  test("TC43 - Admin cấm người dùng không tồn tại trả về 404", async () => {
    const fakeId = "000000000000000000000004";

    const res = await request(app)
      .put(`/api/admin/users/${fakeId}/ban`)
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/);

    expect([404, 400]).toContain(res.status);
  });

  test("TC44 - Admin phân trang danh sách người dùng", async () => {
    const res = await request(app)
      .get("/api/admin/users")
      .query({ page: 1, limit: 10 })
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect(200);

    expect(res.body).toBeDefined();
  });
});

// ================================================================
//  CHỨC NĂNG 7: CHAT HỖ TRỢ (HTTP API PHÍA ADMIN)
// ================================================================
describe("💬 Module Quản trị viên - Chat hỗ trợ", () => {

  test("TC45 - Admin xem lịch sử tin nhắn của một học viên", async () => {
    const studentId = testData.student._id.toString();

    const res = await request(app)
      .get("/api/admin/chat/messages")
      .query({ userId: studentId })
      .set("Authorization", `Bearer ${testData.adminToken}`)
      .expect("Content-Type", /json/);

    // 200 nếu có messages; endpoint có thể trả về mảng rỗng nếu chưa có tin nhắn
    expect([200]).toContain(res.status);
    expect(res.body).toBeDefined();
  });

  test("TC46 - Học viên không thể xem chat messages của admin (403)", async () => {
    await request(app)
      .get("/api/admin/chat/messages")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .expect(403);
  });

  test("TC47 - Truy cập chat khi chưa đăng nhập trả về 401", async () => {
    await request(app)
      .get("/api/admin/chat/messages")
      .expect(401);
  });
});

// ================================================================
//  KIỂM THỬ BẢO MẬT CHUNG
// ================================================================
describe("🔒 Kiểm thử bảo mật - Phân quyền và xác thực", () => {

  test("TC48 - Học viên không thể truy cập bất kỳ route admin nào", async () => {
    const adminRoutes = [
      { method: "get", path: "/api/stats/admin/dashboard" },
      { method: "get", path: "/api/admin/coupons" },
      { method: "get", path: "/api/admin/orders" },
      { method: "get", path: "/api/admin/users" },
      { method: "get", path: "/api/review/admin/all" },
    ];

    for (const route of adminRoutes) {
      const res = await request(app)
        [route.method](route.path)
        .set("Authorization", `Bearer ${testData.studentToken}`);

      expect(res.status).toBe(403);
    }
  });

  test("TC49 - Token giả mạo (invalid JWT) bị từ chối (401)", async () => {
    const fakeToken = "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.fake.fake";

    await request(app)
      .get("/api/stats/admin/dashboard")
      .set("Authorization", fakeToken)
      .expect(401);
  });

  test("TC50 - Token hết hạn bị từ chối (401)", async () => {
    const jwt = require("jsonwebtoken");
    const secret = process.env.JWT_SECRET || "test_jwt_secret_key";
    const expiredToken = jwt.sign(
      { id: testData.admin._id.toString(), role: "admin" },
      secret,
      { expiresIn: "-1s" } // Đã hết hạn ngay lập tức
    );

    await request(app)
      .get("/api/stats/admin/dashboard")
      .set("Authorization", `Bearer ${expiredToken}`)
      .expect(401);
  });
});
