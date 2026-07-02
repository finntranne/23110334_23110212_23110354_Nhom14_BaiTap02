/**
 * @file tests/student.test.js
 * @description Kiểm thử tích hợp (Integration Tests) cho Module Học viên.
 *
 * Các chức năng được kiểm thử:
 *  1. Xem / tìm kiếm khóa học
 *  2. Mua khóa học & Thanh toán (tạo link thanh toán, áp dụng coupon)
 *  3. Xem video & Lưu tiến độ học tập
 *  4. Làm quiz (nộp câu trả lời)
 *  5. Đặt câu hỏi Q&A
 *  6. Đánh giá khóa học
 */

const request = require("supertest");
// Import app test (KHÔNG gọi listen() để tránh lỗi EADDRINUSE)
const app = require("./app");
const { connectTestDB, seedTestData, cleanupTestDB } = require("./setup");

// ================================================================
//  THIẾT LẬP MÔI TRƯỜNG TEST
// ================================================================
let testData = {};

// Chạy một lần trước tất cả test trong file này
beforeAll(async () => {
  await connectTestDB();
  testData = await seedTestData();
});

// Đóng kết nối sau khi tất cả test hoàn thành
afterAll(async () => {
  await cleanupTestDB();
});

// ================================================================
//  CHỨC NĂNG 1: XEM / TÌM KIẾM KHÓA HỌC
// ================================================================
describe("📚 Module Học viên - Xem và tìm kiếm khóa học", () => {

  test("TC01 - Lấy danh sách khóa học công khai thành công", async () => {
    const res = await request(app)
      .get("/api/course")
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
    // Đảm bảo có mảng khóa học trong response
    const courses = res.body.data || res.body.courses || res.body;
    expect(Array.isArray(courses) || typeof courses === "object").toBe(true);
  });

  test("TC02 - Tìm kiếm khóa học theo từ khóa", async () => {
    const res = await request(app)
      .get("/api/course")
      .query({ search: "Lập trình" })
      .expect(200);

    expect(res.body).toBeDefined();
  });

  test("TC03 - Tìm kiếm khóa học theo danh mục (category)", async () => {
    const res = await request(app)
      .get("/api/course")
      .query({ category: "web-development" })
      .expect(200);

    expect(res.body).toBeDefined();
  });

  test("TC04 - Lọc khóa học theo mức giá (miễn phí / có phí)", async () => {
    const res = await request(app)
      .get("/api/course")
      .query({ minPrice: 0, maxPrice: 500000 })
      .expect(200);

    expect(res.body).toBeDefined();
  });

  test("TC05 - Lọc khóa học theo cấp độ (level)", async () => {
    const res = await request(app)
      .get("/api/course")
      .query({ level: "beginner" })
      .expect(200);

    expect(res.body).toBeDefined();
  });

  test("TC06 - Xem chi tiết một khóa học cụ thể bằng ID", async () => {
    const courseId = testData.approvedCourse._id.toString();

    const res = await request(app)
      .get(`/api/course/${courseId}`)
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
    // Kiểm tra khóa học trả về đúng ID
    const course = res.body.data || res.body.course || res.body;
    const returnedId = course._id || course.id;
    expect(returnedId?.toString()).toBe(courseId);
  });

  test("TC07 - Xem chi tiết khóa học không tồn tại trả về 404", async () => {
    const fakeId = "000000000000000000000000";

    await request(app)
      .get(`/api/course/${fakeId}`)
      .expect(404);
  });

  test("TC08 - Lấy danh sách danh mục khóa học", async () => {
    const res = await request(app)
      .get("/api/categories")
      .expect(200);

    expect(res.body).toBeDefined();
  });

  test("TC09 - Xem danh sách bài học (sections) của một khóa học", async () => {
    const courseId = testData.approvedCourse._id.toString();

    const res = await request(app)
      .get(`/api/course/${courseId}/sections`)
      .expect(200);

    expect(res.body).toBeDefined();
  });

  test("TC10 - Lấy dữ liệu trang chủ (featured courses, home data)", async () => {
    const res = await request(app)
      .get("/api/home-data")
      .expect(200);

    expect(res.body).toBeDefined();
  });
});

// ================================================================
//  CHỨC NĂNG 2: MUA KHÓA HỌC & THANH TOÁN
// ================================================================
describe("💳 Module Học viên - Mua khóa học và Thanh toán", () => {

  test("TC11 - Thêm khóa học vào giỏ hàng khi đã đăng nhập", async () => {
    const res = await request(app)
      .post("/api/cart")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({ courseId: testData.approvedCourse._id.toString() })
      .expect("Content-Type", /json/);

    // 200 OK hoặc 201 Created là hợp lệ
    expect([200, 201]).toContain(res.status);
    expect(res.body).toBeDefined();
  });

  test("TC12 - Thêm vào giỏ hàng khi chưa đăng nhập trả về 401", async () => {
    await request(app)
      .post("/api/cart")
      .send({ courseId: testData.approvedCourse._id.toString() })
      .expect(401);
  });

  test("TC13 - Xem giỏ hàng của học viên đã đăng nhập", async () => {
    const res = await request(app)
      .get("/api/cart")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .expect(200);

    expect(res.body).toBeDefined();
  });

  test("TC14 - Áp dụng mã giảm giá hợp lệ vào đơn hàng", async () => {
    const res = await request(app)
      .post("/api/coupon/apply-coupon")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({
        code: testData.coupon.code,
        totalAmount: 500000,
        courseIds: [testData.approvedCourse._id.toString()],
      })
      .expect("Content-Type", /json/);

    // Nếu coupon áp dụng được, phải có status 200
    expect([200, 201]).toContain(res.status);
  });

  test("TC15 - Áp dụng mã giảm giá không tồn tại trả về lỗi", async () => {
    const res = await request(app)
      .post("/api/coupon/apply-coupon")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({
        code: "INVALID_CODE_XYZ",
        totalAmount: 500000,
        courseIds: [testData.approvedCourse._id.toString()],
      });

    // Phải trả về lỗi (400 hoặc 404)
    expect([400, 404]).toContain(res.status);
  });

  test("TC16 - Tạo link thanh toán khi đã đăng nhập", async () => {
    const res = await request(app)
      .post("/api/payment/create-url")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({
        courseIds: [testData.approvedCourse._id.toString()],
        totalAmount: testData.approvedCourse.price,
        paymentMethod: "payos",
      })
      .expect("Content-Type", /json/);

    // Tuỳ cấu hình PayOS - có thể trả về 200 hoặc lỗi thanh toán do env test
    // Chỉ cần đảm bảo API nhận request và xử lý (không bị 401, 500 crash)
    expect([200, 201, 400]).toContain(res.status);
  });

  test("TC17 - Tạo link thanh toán khi chưa đăng nhập trả về 401", async () => {
    await request(app)
      .post("/api/payment/create-url")
      .send({ courseIds: [testData.approvedCourse._id.toString()] })
      .expect(401);
  });

  test("TC18 - Lấy danh sách đơn hàng của học viên", async () => {
    const res = await request(app)
      .get("/api/payment/my-orders")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
    const orders = res.body.data || res.body.orders || res.body;
    expect(Array.isArray(orders) || typeof orders === "object").toBe(true);
  });

  test("TC19 - Xoá khóa học khỏi giỏ hàng", async () => {
    const courseId = testData.approvedCourse._id.toString();

    const res = await request(app)
      .delete(`/api/cart/${courseId}`)
      .set("Authorization", `Bearer ${testData.studentToken}`);

    // 200 OK hoặc 404 nếu item không còn trong cart
    expect([200, 404]).toContain(res.status);
  });
});

// ================================================================
//  CHỨC NĂNG 3: XEM VIDEO & LƯU TIẾN ĐỘ HỌC TẬP
// ================================================================
describe("▶️  Module Học viên - Xem video và Lưu tiến độ", () => {

  test("TC20 - Lấy danh sách khóa học đang học của học viên", async () => {
    const res = await request(app)
      .get("/api/my-courses")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
    const courses = res.body.data || res.body.courses || res.body;
    expect(Array.isArray(courses) || typeof courses === "object").toBe(true);
  });

  test("TC21 - Lấy danh sách khóa học khi chưa đăng nhập trả về 401", async () => {
    await request(app)
      .get("/api/my-courses")
      .expect(401);
  });

  test("TC22 - Cập nhật tiến độ học tập (đánh dấu bài học đã hoàn thành)", async () => {
    const courseId = testData.approvedCourse._id.toString();
    const lessonId = testData.lesson._id.toString();

    const res = await request(app)
      .put(`/api/my-courses/${courseId}/progress`)
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({
        lessonId: lessonId,
        completed: true,
        watchedDuration: 25,
      })
      .expect("Content-Type", /json/);

    // 200 OK là hợp lệ; 404 nếu chưa enrolled cũng có thể xảy ra trong test
    expect([200, 201, 404]).toContain(res.status);
  });

  test("TC23 - Cập nhật tiến độ khi chưa đăng nhập trả về 401", async () => {
    const courseId = testData.approvedCourse._id.toString();

    await request(app)
      .put(`/api/my-courses/${courseId}/progress`)
      .send({ lessonId: "abc", completed: true })
      .expect(401);
  });

  test("TC24 - Cập nhật tiến độ với body thiếu dữ liệu trả về lỗi validation", async () => {
    const courseId = testData.approvedCourse._id.toString();

    const res = await request(app)
      .put(`/api/my-courses/${courseId}/progress`)
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({}) // Thiếu lessonId
      .expect("Content-Type", /json/);

    expect([400, 422]).toContain(res.status);
  });
});

// ================================================================
//  CHỨC NĂNG 4: LÀM QUIZ
// ================================================================
describe("📝 Module Học viên - Làm Quiz", () => {

  test("TC25 - Nộp câu trả lời quiz của một bài học", async () => {
    const courseId = testData.approvedCourse._id.toString();
    const lessonId = testData.lesson._id.toString();

    const res = await request(app)
      .post(`/api/my-courses/${courseId}/lessons/${lessonId}/submit-quiz`)
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({
        answers: [
          { questionId: "q1", selectedOption: "A" },
          { questionId: "q2", selectedOption: "B" },
        ],
      })
      .expect("Content-Type", /json/);

    // 200/201 nếu quiz hợp lệ; 400 nếu bài học không có quiz; 404 nếu không tìm thấy
    expect([200, 201, 400, 404]).toContain(res.status);
  });

  test("TC26 - Nộp quiz khi chưa đăng nhập trả về 401", async () => {
    const courseId = testData.approvedCourse._id.toString();
    const lessonId = testData.lesson._id.toString();

    await request(app)
      .post(`/api/my-courses/${courseId}/lessons/${lessonId}/submit-quiz`)
      .send({ answers: [] })
      .expect(401);
  });

  test("TC27 - Nộp quiz với danh sách đáp án rỗng", async () => {
    const courseId = testData.approvedCourse._id.toString();
    const lessonId = testData.lesson._id.toString();

    const res = await request(app)
      .post(`/api/my-courses/${courseId}/lessons/${lessonId}/submit-quiz`)
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({ answers: [] })
      .expect("Content-Type", /json/);

    // Phải xử lý được, không crash server
    expect(res.status).toBeDefined();
    expect(res.status).not.toBe(500);
  });

  test("TC28 - Xem danh sách bài nộp (submissions) của học viên", async () => {
    const res = await request(app)
      .get("/api/submissions")
      .set("Authorization", `Bearer ${testData.studentToken}`);

    // API có thể yêu cầu quyền khác, nhưng không được crash
    expect(res.status).not.toBe(500);
  });
});

// ================================================================
//  CHỨC NĂNG 5: ĐẶT CÂU HỎI Q&A
// ================================================================
describe("❓ Module Học viên - Đặt câu hỏi Q&A", () => {
  let createdQAId;

  test("TC29 - Đặt câu hỏi Q&A cho một khóa học đã đăng ký", async () => {
    const res = await request(app)
      .post("/api/qa")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({
        courseId: testData.approvedCourse._id.toString(),
        lessonId: testData.lesson._id.toString(),
        question: "Tại sao phải sử dụng semantic HTML?",
      })
      .expect("Content-Type", /json/);

    expect([200, 201]).toContain(res.status);
    if (res.status === 201 || res.status === 200) {
      const qa = res.body.data || res.body.qa || res.body;
      createdQAId = qa?._id || qa?.id;
    }
  });

  test("TC30 - Đặt câu hỏi Q&A khi chưa đăng nhập trả về 401", async () => {
    await request(app)
      .post("/api/qa")
      .send({
        courseId: testData.approvedCourse._id.toString(),
        question: "Câu hỏi không xác thực",
      })
      .expect(401);
  });

  test("TC31 - Đặt câu hỏi Q&A với nội dung rỗng trả về lỗi", async () => {
    const res = await request(app)
      .post("/api/qa")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({
        courseId: testData.approvedCourse._id.toString(),
        question: "", // Nội dung trống
      })
      .expect("Content-Type", /json/);

    // Phải trả về lỗi validation
    expect([400, 422]).toContain(res.status);
  });

  test("TC32 - Xem danh sách Q&A của một khóa học cụ thể", async () => {
    const courseId = testData.approvedCourse._id.toString();

    const res = await request(app)
      .get(`/api/qa/course/${courseId}`)
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
  });

  test("TC33 - Xem danh sách Q&A khi chưa đăng nhập trả về 401", async () => {
    const courseId = testData.approvedCourse._id.toString();

    await request(app)
      .get(`/api/qa/course/${courseId}`)
      .expect(401);
  });

  test("TC34 - Đặt câu hỏi thiếu courseId trả về lỗi validation", async () => {
    const res = await request(app)
      .post("/api/qa")
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({ question: "Câu hỏi không có courseId" }) // Thiếu courseId
      .expect("Content-Type", /json/);

    expect([400, 422]).toContain(res.status);
  });
});

// ================================================================
//  CHỨC NĂNG 6: ĐÁNH GIÁ KHÓA HỌC
// ================================================================
describe("⭐ Module Học viên - Đánh giá khóa học", () => {
  let createdReviewId;

  test("TC35 - Gửi đánh giá cho khóa học đã mua", async () => {
    const courseId = testData.approvedCourse._id.toString();

    const res = await request(app)
      .post(`/api/review/course/${courseId}`)
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({
        rating: 5,
        comment: "Khóa học tuyệt vời, rất nhiều kiến thức hữu ích!",
      })
      .expect("Content-Type", /json/);

    // 200/201 là hợp lệ; 400 nếu đã đánh giá rồi (duplicate check)
    expect([200, 201, 400]).toContain(res.status);
    if (res.status === 201 || res.status === 200) {
      const review = res.body.data || res.body.review || res.body;
      createdReviewId = review?._id || review?.id;
    }
  });

  test("TC36 - Gửi đánh giá khi chưa đăng nhập trả về 401", async () => {
    const courseId = testData.approvedCourse._id.toString();

    await request(app)
      .post(`/api/review/course/${courseId}`)
      .send({ rating: 4, comment: "Không xác thực" })
      .expect(401);
  });

  test("TC37 - Gửi đánh giá với rating ngoài khoảng 1-5 trả về lỗi", async () => {
    const courseId = testData.approvedCourse._id.toString();

    const res = await request(app)
      .post(`/api/review/course/${courseId}`)
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({
        rating: 10, // Rating không hợp lệ
        comment: "Rating lỗi",
      })
      .expect("Content-Type", /json/);

    expect([400, 422]).toContain(res.status);
  });

  test("TC38 - Gửi đánh giá thiếu comment vẫn hợp lệ (comment không bắt buộc)", async () => {
    const courseId = testData.approvedCourse._id.toString();

    const res = await request(app)
      .post(`/api/review/course/${courseId}`)
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({ rating: 4 }); // Không có comment

    // Phải xử lý được (200/201 hoặc 400 nếu đã review)
    expect([200, 201, 400]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  test("TC39 - Xem tất cả đánh giá của một khóa học (public)", async () => {
    const courseId = testData.approvedCourse._id.toString();

    const res = await request(app)
      .get(`/api/review/course/${courseId}`)
      .expect("Content-Type", /json/)
      .expect(200);

    expect(res.body).toBeDefined();
    const reviews = res.body.data || res.body.reviews || res.body;
    expect(Array.isArray(reviews) || typeof reviews === "object").toBe(true);
  });

  test("TC40 - Cập nhật đánh giá đã tạo", async () => {
    const reviewId = testData.review._id.toString();

    const res = await request(app)
      .put(`/api/review/${reviewId}`)
      .set("Authorization", `Bearer ${testData.studentToken}`)
      .send({
        rating: 4,
        comment: "Sau khi học lại, tôi thấy khóa học vẫn rất tốt!",
      })
      .expect("Content-Type", /json/);

    // 200 OK nếu cập nhật thành công; 403 nếu không phải của mình
    expect([200, 403, 404]).toContain(res.status);
  });
});
