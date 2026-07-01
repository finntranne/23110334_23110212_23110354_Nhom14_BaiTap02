const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const db = require("./models");
const Category = require("./models/category");
const { hashPassword } = require("./utils/passwordService");

async function seed() {
  try {
    console.log("🔄 Connecting to Database...");
    await db.connectDB();
    console.log("🟢 Connected successfully.");

    // 1. Clean existing records
    console.log("🧹 Cleaning old data...");
    await Promise.all([
      db.User.deleteMany({}),
      db.Role.deleteMany({}),
      Category.deleteMany({}),
      db.Course.deleteMany({}),
      db.Section.deleteMany({}),
      db.Lesson.deleteMany({}),
      db.Review.deleteMany({}),
      db.Enrollment.deleteMany({}),
      db.Order.deleteMany({}),
      db.Cart.deleteMany({}),
      db.CartItem.deleteMany({})
    ]);
    console.log("✓ Cleaning done.");

    // 2. Hash default password
    const defaultHashedPassword = await hashPassword("Password123!");

    // 3. Create Roles
    console.log("🔑 Creating roles...");
    const roleAdmin = await db.Role.create({ name: "Admin" });
    const roleTeacher = await db.Role.create({ name: "Teacher" });
    const roleUser = await db.Role.create({ name: "User" });
    console.log("✓ Roles created.");

    // 4. Create Users
    console.log("👥 Creating users...");
    const adminUser = await db.User.create({
      fullName: "Đoàn Admin UTE Tech",
      email: "admin@utetech.edu.vn",
      password: defaultHashedPassword,
      roleId: roleAdmin._id,
      isVerified: true,
      image: "https://api.dicebear.com/7.x/adventurer/svg?seed=admin"
    });

    const teacher1 = await db.User.create({
      fullName: "TS. Nguyễn Văn A",
      email: "teacher1@utetech.edu.vn",
      password: defaultHashedPassword,
      roleId: roleTeacher._id,
      isVerified: true,
      image: "https://api.dicebear.com/7.x/adventurer/svg?seed=teacher1"
    });

    const teacher2 = await db.User.create({
      fullName: "ThS. Trần Thị B",
      email: "teacher2@utetech.edu.vn",
      password: defaultHashedPassword,
      roleId: roleTeacher._id,
      isVerified: true,
      image: "https://api.dicebear.com/7.x/adventurer/svg?seed=teacher2"
    });

    const student1 = await db.User.create({
      fullName: "Lê Văn Học Viên 1",
      email: "student1@utetech.edu.vn",
      password: defaultHashedPassword,
      roleId: roleUser._id,
      isVerified: true,
      image: "https://api.dicebear.com/7.x/adventurer/svg?seed=student1"
    });

    const student2 = await db.User.create({
      fullName: "Phạm Thị Học Viên 2",
      email: "student2@utetech.edu.vn",
      password: defaultHashedPassword,
      roleId: roleUser._id,
      isVerified: true,
      image: "https://api.dicebear.com/7.x/adventurer/svg?seed=student2"
    });
    console.log("✓ Users created.");

    // 4. Create Categories
    console.log("🏷️ Creating categories...");
    const catFrontend = await Category.create({ name: "Lập trình Frontend", slug: "lap-trinh-frontend" });
    const catBackend = await Category.create({ name: "Lập trình Backend", slug: "lap-trinh-backend" });
    const catMobile = await Category.create({ name: "Lập trình Di Động", slug: "lap-trinh-di-dong" });
    const catData = await Category.create({ name: "Khoa học Dữ liệu", slug: "khoa-hoc-du-lieu" });
    console.log("✓ Categories created.");

    // 5. Create Courses
    console.log("📚 Creating courses...");
    const coursesData = [
      {
        title: "Khóa học React.js Pro toàn diện từ cơ bản đến nâng cao",
        description: "Làm chủ React 18, React Hooks, Redux Toolkit, React Router v6 và xây dựng 3 dự án thực tế cực khủng.",
        slug: "reactjs-pro-toan-dien",
        originalPrice: 1200000,
        discountPercent: 20,
        teacherId: teacher1._id,
        categoryId: catFrontend._id,
        level: "All levels",
        type: "video",
        approvalStatus: "approved",
        status: "published",
        views: 125,
        sales: 24,
        thumbnail: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&auto=format&fit=crop&q=60"
      },
      {
        title: "Xây dựng Web API Restful chuyên nghiệp với Node.js & Express",
        description: "Học thiết kế hệ thống API bảo mật, xác thực JWT, tối ưu MongoDB, caching Redis và triển khai Docker.",
        slug: "web-api-restful-nodejs-express",
        originalPrice: 1500000,
        discountPercent: 15,
        teacherId: teacher1._id,
        categoryId: catBackend._id,
        level: "Intermediate",
        type: "video",
        approvalStatus: "approved",
        status: "published",
        views: 240,
        sales: 42,
        thumbnail: "https://images.unsplash.com/photo-1510915228340-29c85a43dcfe?w=800&auto=format&fit=crop&q=60"
      },
      {
        title: "Lập trình di động đa nền tảng Flutter toàn tập 2026",
        description: "Học Dart, thiết kế UI/UX đẹp mắt với Flutter, kết nối Firebase, quản lý State với Bloc và phát hành lên Google Play/App Store.",
        slug: "lap-trinh-di-dong-flutter",
        originalPrice: 1800000,
        discountPercent: 30,
        teacherId: teacher2._id,
        categoryId: catMobile._id,
        level: "All levels",
        type: "video",
        approvalStatus: "approved",
        status: "published",
        views: 310,
        sales: 18,
        thumbnail: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=800&auto=format&fit=crop&q=60"
      },
      {
        title: "Khoa học Dữ liệu & Học máy Python thực chiến",
        description: "Làm chủ Numpy, Pandas, Matplotlib, Seaborn, xây dựng các mô hình Machine Learning với Scikit-learn và Deep Learning cơ bản.",
        slug: "khoa-hoc-du-lieu-python",
        originalPrice: 2200000,
        discountPercent: 25,
        teacherId: teacher2._id,
        categoryId: catData._id,
        level: "Advanced",
        type: "video",
        approvalStatus: "approved",
        status: "published",
        views: 95,
        sales: 8,
        thumbnail: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=60"
      }
    ];

    const { uploadToR2 } = require("./services/uploadService");

    async function uploadExternalImageToR2(url, index) {
      try {
        console.log(`📥 Downloading image for course ${index}...`);
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        
        const fileName = `course-thumbnail-${index}-${Date.now()}.jpg`;
        const uploadResult = await uploadToR2(buffer, fileName, "image/jpeg", "courses", true);
        if (uploadResult.success) {
          console.log(`✓ Uploaded thumbnail ${index} to R2:`, uploadResult.fileName);
          return uploadResult.fileName; // Save key/filename in the database
        } else {
          console.error(`❌ Failed to upload thumbnail ${index} to R2:`, uploadResult.error);
          return url; // Fallback to Unsplash URL
        }
      } catch (error) {
        console.error(`❌ Error processing thumbnail ${index}:`, error.message);
        return url; // Fallback to Unsplash URL
      }
    }

    const createdCourses = [];
    for (let i = 0; i < coursesData.length; i++) {
      const c = coursesData[i];
      if (c.thumbnail && c.thumbnail.startsWith("http")) {
        const r2Key = await uploadExternalImageToR2(c.thumbnail, i + 1);
        c.thumbnail = r2Key;
      }
      const course = await db.Course.create(c);
      createdCourses.push(course);
    }
    console.log(`✓ ${createdCourses.length} Courses created.`);

    // 6. Create Sections & Lessons
    console.log("📖 Creating sections & lessons...");
    for (const course of createdCourses) {
      // Create 2 sections per course
      const sec1 = await db.Section.create({
        title: "Chương 1: Giới thiệu và thiết lập môi trường",
        courseId: course._id
      });
      const sec2 = await db.Section.create({
        title: "Chương 2: Kiến thức nền tảng và bài học cốt lõi",
        courseId: course._id
      });

      // Lessons for Section 1
      await db.Lesson.create({
        title: "1.1 Giới thiệu tổng quan lộ trình học tập",
        videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
        duration: "05:30",
        isPreview: true,
        sectionId: sec1._id
      });
      await db.Lesson.create({
        title: "1.2 Hướng dẫn cài đặt các công cụ cần thiết",
        videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
        duration: "10:15",
        isPreview: false,
        sectionId: sec1._id
      });

      // Lessons for Section 2
      await db.Lesson.create({
        title: "2.1 Bắt đầu dự án thực hành đầu tiên",
        videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
        duration: "15:45",
        isPreview: false,
        sectionId: sec2._id
      });
      await db.Lesson.create({
        title: "2.2 Giải thích các khái niệm quan trọng",
        videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
        duration: "12:20",
        isPreview: false,
        sectionId: sec2._id
      });
    }
    console.log("✓ Sections & Lessons created.");

    // 7. Create Reviews
    console.log("⭐ Creating reviews...");
    const reviewsData = [
      {
        courseId: createdCourses[0]._id,
        userId: student1._id,
        rating: 5,
        comment: "Khóa học React.js cực kỳ hay, thầy giảng dễ hiểu, ví dụ thực hành phong phú."
      },
      {
        courseId: createdCourses[0]._id,
        userId: student2._id,
        rating: 4,
        comment: "Khóa học rất đầy đủ kiến thức, tuy nhiên phần sau hơi nhanh một chút nhưng vẫn dễ tiếp thu."
      },
      {
        courseId: createdCourses[1]._id,
        userId: student1._id,
        rating: 5,
        comment: "Node.js dạy rất bài bản, chất lượng API chuyên nghiệp, bảo mật tốt."
      },
      {
        courseId: createdCourses[2]._id,
        userId: student2._id,
        rating: 5,
        comment: "Cô B giảng rất tận tâm, Flutter code mượt mà, ứng dụng chạy rất đẹp."
      }
    ];

    for (const r of reviewsData) {
      await db.Review.create(r);
    }
    console.log("✓ Reviews created.");

    // 8. Create Enrollments for students
    console.log("🎓 Enrolling students...");
    await db.Enrollment.create({
      userId: student1._id,
      courseId: createdCourses[0]._id,
      progress: 50,
      completedLessons: 2
    });
    await db.Enrollment.create({
      userId: student1._id,
      courseId: createdCourses[1]._id,
      progress: 0,
      completedLessons: 0
    });
    await db.Enrollment.create({
      userId: student2._id,
      courseId: createdCourses[2]._id,
      progress: 25,
      completedLessons: 1
    });
    console.log("✓ Enrollments created.");

    // Clear Redis Cache
    console.log("🧹 Clearing Redis cache...");
    const redisService = require("./services/redisService");
    await redisService.deleteHomepageCache();
    console.log("✓ Redis cache cleared.");

    console.log("\n🚀 DATABASE SEEDING COMPLETED SUCCESSFULLY!");
    console.log("------------------------------------------");
    console.log(`🔑 Đăng nhập Admin:   admin@utetech.edu.vn / Password123!`);
    console.log(`🔑 Đăng nhập Giáo viên: teacher1@utetech.edu.vn / Password123!`);
    console.log(`🔑 Đăng nhập Học viên: student1@utetech.edu.vn / Password123!`);
    console.log("------------------------------------------");
    
    process.exit(0);
  } catch (error) {
    console.error("🔴 DATABASE SEEDING FAILED:", error);
    process.exit(1);
  }
}

seed();
