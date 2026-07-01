const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const db = require("./models");
const Category = require("./models/category");

async function updateDb() {
  try {
    console.log("🔄 Connecting to Database...");
    await db.connectDB();
    console.log("🟢 Connected successfully.");

    // 1. Update existing courses: Replace "Zoom" with "Google Meet" in titles/descriptions
    console.log("📝 Updating existing courses...");
    const coursesToUpdate = await db.Course.find({});
    let updatedCount = 0;
    for (const course of coursesToUpdate) {
      let changed = false;
      let newTitle = course.title;
      let newDescription = course.description;

      if (course.title && course.title.includes("Zoom")) {
        newTitle = course.title.replace(/Zoom/g, "Google Meet");
        changed = true;
      }
      if (course.description && course.description.includes("Zoom")) {
        newDescription = course.description.replace(/Zoom/g, "Google Meet");
        changed = true;
      }

      if (changed) {
        course.title = newTitle;
        course.description = newDescription;
        await course.save();
        updatedCount++;
        console.log(`✓ Updated course: "${newTitle}"`);
      }
    }
    console.log(`✓ Updated ${updatedCount} courses.`);

    // 2. Fetch categories and teachers to assign for new courses
    const catFrontend = await Category.findOne({ slug: "lap-trinh-frontend" });
    const catBackend = await Category.findOne({ slug: "lap-trinh-backend" });
    const catMobile = await Category.findOne({ slug: "lap-trinh-di-dong" });
    const catData = await Category.findOne({ slug: "khoa-hoc-du-lieu" });

    const roleTeacher = await db.Role.findOne({ name: "Teacher" });
    const teacher1 = await db.User.findOne({ roleId: roleTeacher._id });
    const teacher2 = await db.User.findOne({ roleId: roleTeacher._id }).skip(1) || teacher1;

    if (!catFrontend || !catBackend || !teacher1) {
      console.log("⚠️ Categories or teachers are missing. Please run 'node src/seed.js' first.");
      process.exit(1);
    }

    // 3. Define new professional courses to insert
    console.log("📚 Checking and adding new professional courses...");
    const newCourses = [
      {
        title: "Lập trình Next.js 14 & React Server Components đỉnh cao",
        description: "Học xây dựng ứng dụng web tối ưu SEO, Server-side Rendering, App Router mới nhất cùng Google Meet Live.",
        slug: "nextjs-14-react-server-components-dinh-cao",
        originalPrice: 1600000,
        discountPercent: 15,
        teacherId: teacher1._id,
        categoryId: catFrontend._id,
        level: "Advanced",
        type: "zoom", // Google Meet Live
        approvalStatus: "approved",
        status: "published",
        views: 450,
        sales: 56,
        thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=60",
        startDate: new Date("2026-08-01"),
        endDate: new Date("2026-10-01"),
        schedule: "Thứ 2, 4, 6 từ 19h30 - 21h30"
      },
      {
        title: "Lập trình Modern JavaScript ES6+ và TypeScript thực chiến",
        description: "Nắm vững cốt lõi JavaScript hiện đại, cơ chế bất đồng bộ, lập trình hướng đối tượng và cách áp dụng TypeScript vào dự án lớn.",
        slug: "javascript-modern-es6-typescript-thuc-chien",
        originalPrice: 950000,
        discountPercent: 10,
        teacherId: teacher1._id,
        categoryId: catFrontend._id,
        level: "Beginner",
        type: "video",
        approvalStatus: "approved",
        status: "published",
        views: 180,
        sales: 32,
        thumbnail: "https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?w=800&auto=format&fit=crop&q=60"
      },
      {
        title: "Xây dựng hệ thống Microservices với NestJS, Docker & Kafka",
        description: "Thiết kế hệ thống phân tán, xử lý hàng triệu transaction, giao tiếp event-driven và quản lý CI/CD chuyên nghiệp.",
        slug: "xay-dung-microservices-nestjs-docker-kafka",
        originalPrice: 2500000,
        discountPercent: 20,
        teacherId: teacher2._id,
        categoryId: catBackend._id,
        level: "Advanced",
        type: "video",
        approvalStatus: "approved",
        status: "published",
        views: 520,
        sales: 47,
        thumbnail: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&auto=format&fit=crop&q=60"
      },
      {
        title: "Lập trình Web Backend hiệu năng cao với Golang",
        description: "Học cú pháp Go, Concurrency (Goroutine/Channel), tối ưu database PostgreSQL và triển khai Google Meet Live cùng Mentor.",
        slug: "web-backend-hieu-nang-cao-golang",
        originalPrice: 1900000,
        discountPercent: 25,
        teacherId: teacher2._id,
        categoryId: catBackend._id,
        level: "Intermediate",
        type: "zoom", // Google Meet Live
        approvalStatus: "approved",
        status: "published",
        views: 290,
        sales: 28,
        thumbnail: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=60",
        startDate: new Date("2026-08-15"),
        endDate: new Date("2026-10-15"),
        schedule: "Thứ 3, 5, 7 từ 20h00 - 22h00"
      },
      {
        title: "Lập trình iOS Native chuyên nghiệp với Swift & SwiftUI",
        description: "Làm chủ ngôn ngữ Swift, thiết kế UI hiện đại với SwiftUI, kiến trúc MVVM và xuất bản ứng dụng lên App Store.",
        slug: "lap-trinh-ios-native-swift-swiftui",
        originalPrice: 2100000,
        discountPercent: 15,
        teacherId: teacher2._id,
        categoryId: catMobile._id,
        level: "Intermediate",
        type: "video",
        approvalStatus: "approved",
        status: "published",
        views: 235,
        sales: 14,
        thumbnail: "https://images.unsplash.com/photo-1563206767-5b18f218e8de?w=800&auto=format&fit=crop&q=60"
      },
      {
        title: "Trí tuệ nhân tạo (AI) và Học sâu (Deep Learning) ứng dụng",
        description: "Xây dựng các mạng nơ-ron nhân tạo với TensorFlow, xử lý ngôn ngữ tự nhiên (NLP) và nhận diện hình ảnh.",
        slug: "tri-tue-nhan-tao-ai-deep-learning",
        originalPrice: 2800000,
        discountPercent: 30,
        teacherId: teacher2._id,
        categoryId: catData._id,
        level: "Advanced",
        type: "video",
        approvalStatus: "approved",
        status: "published",
        views: 310,
        sales: 19,
        thumbnail: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60"
      },
      {
        title: "Lập trình Vue.js 3 thực chiến & Composition API",
        description: "Làm chủ Vue 3, Pinia, Vue Router, và Vite để xây dựng giao diện người dùng tối ưu.",
        slug: "vuejs-3-composition-api",
        originalPrice: 1100000,
        discountPercent: 15,
        teacherId: teacher1._id,
        categoryId: catFrontend._id,
        level: "Beginner",
        type: "video",
        approvalStatus: "approved",
        status: "published",
        views: 145,
        sales: 21,
        thumbnail: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&auto=format&fit=crop&q=60"
      },
      {
        title: "Thiết kế giao diện ứng dụng Web với Tailwind CSS nâng cao",
        description: "Học các kỹ thuật xây dựng giao diện responsive, dark mode, animations và tạo design system tùy biến.",
        slug: "tailwind-css-nang-cao",
        originalPrice: 750000,
        discountPercent: 10,
        teacherId: teacher1._id,
        categoryId: catFrontend._id,
        level: "Beginner",
        type: "video",
        approvalStatus: "approved",
        status: "published",
        views: 290,
        sales: 58,
        thumbnail: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&auto=format&fit=crop&q=60"
      },
      {
        title: "Lập trình Angular từ cơ bản đến xây dựng Enterprise App",
        description: "Tìm hiểu RxJS, Dependency Injection, State Management, và phát triển ứng dụng quy mô lớn cùng Google Meet Live.",
        slug: "angular-enterprise-app",
        originalPrice: 2000000,
        discountPercent: 20,
        teacherId: teacher1._id,
        categoryId: catFrontend._id,
        level: "Advanced",
        type: "zoom",
        approvalStatus: "approved",
        status: "published",
        views: 210,
        sales: 12,
        thumbnail: "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800&auto=format&fit=crop&q=60",
        startDate: new Date("2026-09-01"),
        endDate: new Date("2026-11-01"),
        schedule: "Thứ 2, 4, 6 từ 19h00 - 21h00"
      },
      {
        title: "Lập trình Java Spring Boot & Microservices thực chiến",
        description: "Làm chủ Spring Boot, Spring Security, JPA/Hibernate, Kafka và cấu trúc dự án chuẩn Enterprise với Google Meet Live.",
        slug: "spring-boot-microservices-thuc-chien",
        originalPrice: 2400000,
        discountPercent: 15,
        teacherId: teacher1._id,
        categoryId: catBackend._id,
        level: "Advanced",
        type: "zoom",
        approvalStatus: "approved",
        status: "published",
        views: 390,
        sales: 45,
        thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=60",
        startDate: new Date("2026-09-10"),
        endDate: new Date("2026-12-10"),
        schedule: "Thứ 3, 5, 7 từ 19h30 - 21h30"
      },
      {
        title: "Xây dựng RESTful API bảo mật cao với ASP.NET Core",
        description: "Học Entity Framework Core, JWT, Clean Architecture, CQRS pattern, và bảo mật hệ thống web tối tân.",
        slug: "aspnet-core-restful-api",
        originalPrice: 1750000,
        discountPercent: 20,
        teacherId: teacher2._id,
        categoryId: catBackend._id,
        level: "Intermediate",
        type: "video",
        approvalStatus: "approved",
        status: "published",
        views: 180,
        sales: 27,
        thumbnail: "https://images.unsplash.com/photo-1629654297299-c8506221ca97?w=800&auto=format&fit=crop&q=60"
      },
      {
        title: "Tối ưu hóa Database PostgreSQL và MongoDB trong dự án lớn",
        description: "Kỹ thuật đánh index nâng cao, tối ưu câu lệnh query, sharding, replication và xử lý tải cao cho hệ thống.",
        slug: "toi-uu-database-postgresql-mongodb",
        originalPrice: 1500000,
        discountPercent: 10,
        teacherId: teacher2._id,
        categoryId: catBackend._id,
        level: "Advanced",
        type: "video",
        approvalStatus: "approved",
        status: "published",
        views: 320,
        sales: 49,
        thumbnail: "https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=800&auto=format&fit=crop&q=60"
      },
      {
        title: "Lập trình di động React Native từ số 0 đến deploy Store",
        description: "Xây dựng ứng dụng iOS/Android hiệu năng cao từ một codebase duy nhất với JavaScript/TypeScript cực mượt.",
        slug: "react-native-tu-co-ban",
        originalPrice: 1800000,
        discountPercent: 25,
        teacherId: teacher2._id,
        categoryId: catMobile._id,
        level: "Intermediate",
        type: "video",
        approvalStatus: "approved",
        status: "published",
        views: 290,
        sales: 22,
        thumbnail: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=60"
      },
      {
        title: "Lập trình Android Native nâng cao với Kotlin & Jetpack Compose",
        description: "Làm chủ Kotlin Coroutines, Room Database, Retrofit và xây dựng UI khai báo hiện đại cùng Google Meet Live.",
        slug: "android-kotlin-jetpack-compose",
        originalPrice: 2200000,
        discountPercent: 15,
        teacherId: teacher2._id,
        categoryId: catMobile._id,
        level: "Advanced",
        type: "zoom",
        approvalStatus: "approved",
        status: "published",
        views: 195,
        sales: 11,
        thumbnail: "https://images.unsplash.com/photo-1607799279861-4dd421887fb3?w=800&auto=format&fit=crop&q=60",
        startDate: new Date("2026-09-15"),
        endDate: new Date("2026-11-15"),
        schedule: "Thứ 7, Chủ Nhật từ 18h00 - 20h00"
      },
      {
        title: "Phân tích dữ liệu kinh doanh với SQL và Power BI",
        description: "Học cách viết truy vấn SQL phức tạp, chuẩn hóa dữ liệu và xây dựng dashboard báo cáo trực quan sinh động.",
        slug: "sql-powerbi-data-analysis",
        originalPrice: 1200000,
        discountPercent: 10,
        teacherId: teacher2._id,
        categoryId: catData._id,
        level: "Beginner",
        type: "video",
        approvalStatus: "approved",
        status: "published",
        views: 410,
        sales: 82,
        thumbnail: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=60"
      },
      {
        title: "Kỹ sư dữ liệu (Data Engineering) với Python, Spark và Airflow",
        description: "Xây dựng ETL pipeline, xử lý dữ liệu lớn (Big Data) và quản lý quy trình tự động hóa workflow hiệu quả.",
        slug: "data-engineering-spark-airflow",
        originalPrice: 2600000,
        discountPercent: 20,
        teacherId: teacher2._id,
        categoryId: catData._id,
        level: "Advanced",
        type: "video",
        approvalStatus: "approved",
        status: "published",
        views: 275,
        sales: 31,
        thumbnail: "https://images.unsplash.com/photo-1504868584819-f8e8b4b6d7e3?w=800&auto=format&fit=crop&q=60"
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

    let newInserted = 0;
    for (let i = 0; i < newCourses.length; i++) {
      const c = newCourses[i];
      const exists = await db.Course.findOne({ title: c.title });
      if (!exists) {
        if (c.thumbnail && c.thumbnail.startsWith("http")) {
          const r2Key = await uploadExternalImageToR2(c.thumbnail, i + 1);
          c.thumbnail = r2Key;
        }
        const course = await db.Course.create(c);
        newInserted++;
        console.log(`✓ Added new course: "${c.title}"`);

        // Create default sections and lessons for this course to make it functional
        const sec1 = await db.Section.create({
          title: "Chương 1: Giới thiệu khóa học và tổng quan",
          courseId: course._id
        });
        const sec2 = await db.Section.create({
          title: "Chương 2: Kiến thức thực hành cốt lõi",
          courseId: course._id
        });

        await db.Lesson.create({
          title: "1.1 Giới thiệu lộ trình học tập",
          videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
          duration: "06:12",
          isPreview: true,
          sectionId: sec1._id
        });
        await db.Lesson.create({
          title: "1.2 Setup môi trường làm việc",
          videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
          duration: "12:45",
          isPreview: false,
          sectionId: sec1._id
        });
        await db.Lesson.create({
          title: "2.1 Bắt đầu project thực tế đầu tiên",
          videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
          duration: "20:30",
          isPreview: false,
          sectionId: sec2._id
        });
      }
    }
    console.log(`✓ Inserted ${newInserted} new professional courses.`);

    // 4. Clear Redis Cache
    console.log("🧹 Clearing Redis cache...");
    const redisService = require("./services/redisService");
    await redisService.deleteHomepageCache();
    console.log("✓ Redis cache cleared.");

    console.log("\n🚀 DATABASE UPDATE COMPLETED SUCCESSFULLY!");
    process.exit(0);
  } catch (error) {
    console.error("🔴 DATABASE UPDATE FAILED:", error);
    process.exit(1);
  }
}

updateDb();
