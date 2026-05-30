const db = require("../models");
const CategoryModel = require("../models/category");

const seedMoreCourses = async () => {
  try {
    console.log("  🔌 [Seed] Đang kết nối tới MongoDB...");
    await db.connectDB();
    console.log("  🧹 [Seed] Đang dọn dẹp cơ sở dữ liệu cũ...");
    await Promise.all([
      CategoryModel.deleteMany({}),
      db.Role.deleteMany({}),
      db.User.deleteMany({}),
      db.Course.deleteMany({}),
      db.Section.deleteMany({}),
      db.Lesson.deleteMany({}),
      db.Review.deleteMany({}),
      db.CourseObjective.deleteMany({}),
      db.CourseOutcome.deleteMany({}),
      db.CourseReason.deleteMany({}),
      db.CourseTarget.deleteMany({}),
      db.Cart.deleteMany({}),
      db.CartItem.deleteMany({}),
      db.Notification.deleteMany({})
    ]);
    console.log("  ✓ [Seed] Dọn dẹp thành công!");

    // 1. SEED CATEGORIES
    console.log("  📥 [Seed] Khởi tạo dữ liệu Categories...");
    const categoryData = [
      { id: 1, name: "Backend", slug: "backend", description: "Lập trình phía máy chủ và cơ sở dữ liệu" },
      { id: 2, name: "Web", slug: "web", description: "Lập trình Front-end và Full-stack Web" },
      { id: 3, name: "C++", slug: "cpp", description: "Lập trình hệ thống và cấu trúc dữ liệu với C++" },
      { id: 4, name: "Java", slug: "java", description: "Lập trình hướng đối tượng với Java" },
      { id: 5, name: "Python", slug: "python", description: "Lập trình Python, Khoa học dữ liệu và AI/ML" },
      { id: 6, name: "Design", slug: "design", description: "Thiết kế giao diện người dùng UI/UX Figma" }
    ];
    const categoryMap = {}; // mapping: oldId -> new ObjectId
    for (const cat of categoryData) {
      const created = await CategoryModel.create({
        name: cat.name,
        slug: cat.slug,
        description: cat.description
      });
      categoryMap[cat.id] = created._id;
    }
    console.log("  ✓ [Seed] Hoàn tất seed Categories!");

    // 2. SEED ROLES
    console.log("  📥 [Seed] Khởi tạo dữ liệu Roles...");
    const roleData = [
      { id: 1, name: "Admin" },
      { id: 2, name: "User" }
    ];
    const roleMap = {};
    for (const r of roleData) {
      const created = await db.Role.create({
        name: r.name
      });
      roleMap[r.id] = created._id;
    }
    console.log("  ✓ [Seed] Hoàn tất seed Roles!");

    // 3. SEED USERS
    console.log("  📥 [Seed] Khởi tạo dữ liệu Users...");
    const userData = [
      {
        id: 1,
        email: "nthau.91nvt@gmail.com",
        password: "$2b$10$kOKJQnT8bjmV5Vp38DvbJ.nHdf5XRHvdnwQu1nL9wjp7rTG5ZtAue",
        fullName: "Nguyễn Văn Trường",
        address: "123 Main Street, Ho Chi Minh City, Vietnam",
        phoneNumber: "0912345678",
        gender: true,
        image: null,
        isVerified: true,
        roleId: 1
      },
      {
        id: 2,
        email: "user1@example.com",
        password: "$2b$10$kOKJQnT8bjmV5Vp38DvbJ.nHdf5XRHvdnwQu1nL9wjp7rTG5ZtAue",
        fullName: "John Doe",
        address: "456 Oak Avenue, Ha Noi, Vietnam",
        phoneNumber: "0987654321",
        gender: true,
        image: null,
        isVerified: true,
        roleId: 2
      },
      {
        id: 3,
        email: "user2@example.com",
        password: "$2b$10$kOKJQnT8bjmV5Vp38DvbJ.nHdf5XRHvdnwQu1nL9wjp7rTG5ZtAue",
        fullName: "Jane Smith",
        address: "789 Pine Road, Da Nang, Vietnam",
        phoneNumber: "0901234567",
        gender: false,
        image: null,
        isVerified: true,
        roleId: 2
      },
      {
        id: 4,
        email: "user3@example.com",
        password: "$2b$10$kOKJQnT8bjmV5Vp38DvbJ.nHdf5XRHvdnwQu1nL9wjp7rTG5ZtAue",
        fullName: "Michael Johnson",
        address: "321 Elm Street, Can Tho, Vietnam",
        phoneNumber: "0923456789",
        gender: true,
        image: null,
        isVerified: true,
        roleId: 2
      },
      {
        id: 5,
        email: "user4@example.com",
        password: "$2b$10$kOKJQnT8bjmV5Vp38DvbJ.nHdf5XRHvdnwQu1nL9wjp7rTG5ZtAue",
        fullName: "Sarah Williams",
        address: "654 Maple Drive, Hai Phong, Vietnam",
        phoneNumber: "0934567890",
        gender: false,
        image: null,
        isVerified: true,
        roleId: 2
      },
      {
        id: 6,
        email: "user5@example.com",
        password: "$2b$10$kOKJQnT8bjmV5Vp38DvbJ.nHdf5XRHvdnwQu1nL9wjp7rTG5ZtAue",
        fullName: "David Brown",
        address: "987 Cedar Lane, Ho Chi Minh City, Vietnam",
        phoneNumber: "0945678901",
        gender: true,
        image: null,
        isVerified: true,
        roleId: 2
      },
      {
        id: 7,
        email: "user6@example.com",
        password: "$2b$10$kOKJQnT8bjmV5Vp38DvbJ.nHdf5XRHvdnwQu1nL9wjp7rTG5ZtAue",
        fullName: "Emily Davis",
        address: "111 Birch Street, Ha Noi, Vietnam",
        phoneNumber: "0956789012",
        gender: false,
        image: null,
        isVerified: true,
        roleId: 2
      }
    ];
    const userMap = {};
    for (const u of userData) {
      const created = await db.User.create({
        email: u.email,
        password: u.password,
        fullName: u.fullName,
        address: u.address,
        phoneNumber: u.phoneNumber,
        gender: u.gender,
        image: u.image,
        isVerified: u.isVerified,
        roleId: roleMap[u.roleId]
      });
      userMap[u.id] = created._id;
    }
    console.log("  ✓ [Seed] Hoàn tất seed Users!");

    // 4. SEED COURSES
    console.log("  📥 [Seed] Khởi tạo dữ liệu Courses...");
    const courseData = [
      {
        id: 1,
        title: "Backend NodeJS 2026",
        description: "54 bài · Khai giảng 22/05/2026. Lịch học: T2, T4, T6 · 21h – 23h.",
        overview: "Khóa học hoàn chỉnh về Backend NodeJS từ cơ bản đến nâng cao. Bạn sẽ học cách xây dựng RESTful API, quản lý cơ sở dữ liệu, xử lý lỗi và triển khai ứng dụng.",
        originalPrice: 8500000.00,
        discountPercent: 15,
        slug: "backend-nodejs-2026",
        thumbnail: "thumbnail1.png",
        status: "published",
        type: "video",
        categoryId: 1,
        tags: ["NodeJS", "Backend", "RESTful API"],
        startDate: new Date("2026-05-22"),
        endDate: null,
        schedule: "T2, T4, T6 · 21h - 23h",
        isFeatured: true,
        views: 1245
      },
      {
        id: 2,
        title: "Fullstack Web 2026",
        description: "92 bài · Khai giảng 04/04/2026. Lịch học: T3, T5, T7 · 19h – 21h.",
        overview: "Khóa học toàn diện về Fullstack Web Development. Học cách xây dựng các ứng dụng web hoàn chỉnh với Frontend (HTML, CSS, JavaScript, React) và Backend (Node.js, Express, MongoDB).",
        originalPrice: 15000000.00,
        discountPercent: 15,
        slug: "fullstack-web-2026",
        thumbnail: "thumbnail2.png",
        status: "published",
        type: "zoom",
        categoryId: 2,
        tags: ["HTML", "CSS", "JS", "React", "NodeJS", "Fullstack"],
        startDate: new Date("2026-04-04"),
        endDate: new Date("2026-07-04"),
        schedule: "T3, T5, T7 · 19h - 21h",
        isFeatured: true,
        views: 2890
      },
      {
        id: 3,
        title: "C++ Cơ bản → Nâng cao",
        description: "40 bài · Tự học · Có OJ. Học bất cứ lúc nào.",
        overview: "Học lập trình C++ từ những kiến thức cơ bản nhất đến những kỹ năng nâng cao. Bạn sẽ hiểu rõ về con trỏ, quản lý bộ nhớ, STL và áp dụng vào giải quyết các bài toán phức tạp.",
        originalPrice: 3500000.00,
        discountPercent: 18,
        slug: "cpp-co-ban-nang-cao",
        thumbnail: "thumbnail3.png",
        status: "published",
        type: "video",
        categoryId: 3,
        tags: ["C++", "OJ", "Algorithms"],
        startDate: null,
        endDate: null,
        schedule: "Tự học - Bất cứ lúc nào",
        isFeatured: false,
        views: 940
      },
      {
        id: 4,
        title: "Java Hướng Đối Tượng",
        description: "40 bài · Khai giảng 25/05/2026. Lịch học: T3, T5, T6 · 21h – 23h.",
        overview: "Nắm vững các nguyên lý Lập trình Hướng Đối Tượng (OOP) thông qua Java. Bạn sẽ học về Class, Inheritance, Polymorphism, và cách áp dụng chúng vào các dự án thực tế.",
        originalPrice: 3800000.00,
        discountPercent: 21,
        slug: "java-huong-doi-tuong",
        thumbnail: "thumbnail4.png",
        status: "published",
        type: "zoom",
        categoryId: 4,
        tags: ["Java", "OOP"],
        startDate: new Date("2026-05-25"),
        endDate: new Date("2026-08-25"),
        schedule: "T3, T5, T6 · 21h - 23h",
        isFeatured: false,
        views: 520
      },
      {
        id: 5,
        title: "Cơ Sở Dữ Liệu & SQL",
        description: "26 bài · Tự học · Có OJ. Học bất cứ lúc nào.",
        overview: "Khóa học về Cơ Sở Dữ Liệu Quan Hệ và SQL. Từ các khái niệm cơ bản như bảng, khóa chính, khóa ngoài đến các truy vấn phức tạp và tối ưu hóa hiệu suất.",
        originalPrice: 3200000.00,
        discountPercent: 15,
        slug: "co-so-du-lieu-sql",
        thumbnail: "thumbnail5.png",
        status: "published",
        type: "video",
        categoryId: 1,
        tags: ["Database", "SQL", "MySQL"],
        startDate: null,
        endDate: null,
        schedule: "Tự học - Bất cứ lúc nào",
        isFeatured: true,
        views: 1890
      },
      {
        id: 6,
        title: "Lập Trình Python AI/ML",
        description: "48 bài · Khai giảng 10/06/2026. Lịch học: T2, T4, T6 · 19h – 21h.",
        overview: "Tìm hiểu về Machine Learning và Artificial Intelligence với Python. Bạn sẽ học các thư viện như NumPy, Pandas, Scikit-learn, TensorFlow và áp dụng vào các dự án thực tế.",
        originalPrice: 6000000.00,
        discountPercent: 13,
        slug: "lap-trinh-python-ai-ml",
        thumbnail: "thumbnail6.png",
        status: "published",
        type: "zoom",
        categoryId: 5,
        tags: ["Python", "AI", "Machine Learning"],
        startDate: new Date("2026-06-10"),
        endDate: new Date("2026-09-10"),
        schedule: "T2, T4, T6 · 19h - 21h",
        isFeatured: false,
        views: 890
      },
      {
        id: 7,
        title: "ReactJS Từ Đầu",
        description: "35 bài · Tự học · Có bài tập. Học bất cứ lúc nào.",
        overview: "Trở thành Frontend Developer giỏi với ReactJS. Bạn sẽ học Components, Hooks, State Management, Routing và cách xây dựng các Single Page Application (SPA) chuyên nghiệp.",
        originalPrice: 3800000.00,
        discountPercent: 18,
        slug: "reactjs-tu-dau",
        thumbnail: "thumbnail7.png",
        status: "published",
        type: "video",
        categoryId: 2,
        tags: ["ReactJS", "Frontend", "Single Page Application"],
        startDate: null,
        endDate: null,
        schedule: "Tự học - Bất cứ lúc nào",
        isFeatured: true,
        views: 1750
      },
      {
        id: 8,
        title: "DevOps & Docker",
        description: "30 bài · Khai giảng 15/06/2026. Lịch học: T3, T6 · 20h – 22h.",
        overview: "Nắm vững kỹ năng DevOps hiện đại. Học cách containerize ứng dụng với Docker, triển khai trên Kubernetes, và xây dựng CI/CD pipeline tự động.",
        originalPrice: 5500000.00,
        discountPercent: 12,
        slug: "devops-docker",
        thumbnail: "thumbnail8.png",
        status: "published",
        type: "zoom",
        categoryId: 1,
        tags: ["DevOps", "Docker", "Kubernetes", "CI/CD"],
        startDate: new Date("2026-06-15"),
        endDate: new Date("2026-09-15"),
        schedule: "T3, T6 · 20h - 22h",
        isFeatured: false,
        views: 430
      },
      {
        id: 9,
        title: "Frontend VueJS 2026",
        description: "32 bài · Khai giảng 28/05/2026. Lịch học: T3, T5 · 19h – 21h.",
        overview: "Khóa học VueJS hoàn hảo từ cơ bản đến nâng cao để làm chủ framework Vue và xây dựng các website động tốc độ cao.",
        originalPrice: 5000000.00,
        discountPercent: 10,
        slug: "frontend-vuejs-2026",
        thumbnail: "thumbnail1.png",
        status: "published",
        type: "zoom",
        categoryId: 2,
        tags: ["VueJS", "Frontend"],
        startDate: new Date("2026-05-28"),
        endDate: new Date("2026-08-28"),
        schedule: "T3, T5 · 19h – 21h",
        isFeatured: false,
        views: 310
      },
      {
        id: 10,
        title: "Lập Trình Go Cơ Bản",
        description: "30 bài · Tự học · Có OJ. Học bất cứ lúc nào.",
        overview: "Khóa học Go (Golang) lập trình hiệu năng cao cho ứng dụng cloud-native.",
        originalPrice: 3500000.00,
        discountPercent: 17,
        slug: "lap-trinh-go-co-ban",
        thumbnail: "thumbnail3.png",
        status: "published",
        type: "video",
        categoryId: 1,
        tags: ["Golang", "Go", "Cloud Native"],
        startDate: null,
        endDate: null,
        schedule: "Tự học - Bất cứ lúc nào",
        isFeatured: true,
        views: 650
      },
      {
        id: 11,
        title: "Cấu Trúc Dữ Liệu & Giải Thuật",
        description: "60 bài · Khai giảng 02/06/2026. Lịch học: T2, T4, T6 · 18h – 20h.",
        overview: "Nắm chắc nền tảng giải thuật và tối ưu mã nguồn để vượt qua các kỳ phỏng vấn Big Tech.",
        originalPrice: 6500000.00,
        discountPercent: 15,
        slug: "cau-truc-du-lieu-giai-thuat",
        thumbnail: "thumbnail5.png",
        status: "published",
        type: "zoom",
        categoryId: 3,
        tags: ["Data Structures", "Algorithms"],
        startDate: new Date("2026-06-02"),
        endDate: new Date("2026-09-02"),
        schedule: "T2, T4, T6 · 18h – 20h",
        isFeatured: true,
        views: 2100
      },
      {
        id: 12,
        title: "UI/UX Design Figma",
        description: "24 bài · Tự học · Có bài tập. Học bất cứ lúc nào.",
        overview: "Học thiết kế giao diện ứng dụng và website chuyên nghiệp với Figma từ số 0.",
        originalPrice: 4000000.00,
        discountPercent: 20,
        slug: "ui-ux-design-figma",
        thumbnail: "thumbnail7.png",
        status: "published",
        type: "video",
        categoryId: 6,
        tags: ["UI/UX", "Figma", "Design"],
        startDate: null,
        endDate: null,
        schedule: "Tự học - Bất cứ lúc nào",
        isFeatured: false,
        views: 780
      }
    ];
    const courseMap = {};
    for (const c of courseData) {
      const created = await db.Course.create({
        title: c.title,
        description: c.description,
        overview: c.overview,
        originalPrice: c.originalPrice,
        discountPercent: c.discountPercent,
        slug: c.slug,
        thumbnail: c.thumbnail,
        status: c.status,
        type: c.type,
        categoryId: categoryMap[c.categoryId],
        tags: c.tags,
        startDate: c.startDate,
        endDate: c.endDate,
        schedule: c.schedule,
        isFeatured: c.isFeatured,
        views: c.views
      });
      courseMap[c.id] = created._id;
    }
    console.log("  ✓ [Seed] Hoàn tất seed Courses!");

    // 5. SEED SECTIONS
    console.log("  📥 [Seed] Khởi tạo dữ liệu Sections...");
    const sectionData = [
      { id: 1, courseId: 1, title: "Giới thiệu Node.js và cài đặt", orderIndex: 1 },
      { id: 2, courseId: 1, title: "JavaScript Async/Await và Promise", orderIndex: 2 },
      { id: 3, courseId: 1, title: "Express.js cơ bản", orderIndex: 3 },
      { id: 4, courseId: 1, title: "Xây dựng RESTful API", orderIndex: 4 },
      { id: 5, courseId: 1, title: "Middleware và xác thực", orderIndex: 5 },
      { id: 6, courseId: 1, title: "Kết nối Database", orderIndex: 6 },

      { id: 7, courseId: 2, title: "HTML & CSS Cơ bản", orderIndex: 1 },
      { id: 8, courseId: 2, title: "JavaScript từ Zero", orderIndex: 2 },
      { id: 9, courseId: 2, title: "React Fundamentals", orderIndex: 3 },
      { id: 10, courseId: 2, title: "State Management với Redux", orderIndex: 4 },
      { id: 11, courseId: 2, title: "Backend API Development", orderIndex: 5 },
      { id: 12, courseId: 2, title: "Deployment & Best Practices", orderIndex: 6 },

      { id: 13, courseId: 3, title: "Cú pháp C++ cơ bản", orderIndex: 1 },
      { id: 14, courseId: 3, title: "Con trỏ và bộ nhớ", orderIndex: 2 },
      { id: 15, courseId: 3, title: "OOP trong C++", orderIndex: 3 },
      { id: 16, courseId: 3, title: "Standard Template Library", orderIndex: 4 },

      { id: 17, courseId: 4, title: "Giới thiệu Java và cài đặt", orderIndex: 1 },
      { id: 18, courseId: 4, title: "Class, Object và OOP Concepts", orderIndex: 2 },
      { id: 19, courseId: 4, title: "Inheritance và Polymorphism", orderIndex: 3 },
      { id: 20, courseId: 4, title: "Exception Handling", orderIndex: 4 },

      { id: 21, courseId: 5, title: "Giới thiệu Cơ sở Dữ liệu", orderIndex: 1 },
      { id: 22, courseId: 5, title: "SQL SELECT và WHERE", orderIndex: 2 },
      { id: 23, courseId: 5, title: "JOIN và Subqueries", orderIndex: 3 },
      { id: 24, courseId: 5, title: "Indexes và Optimization", orderIndex: 4 },

      { id: 25, courseId: 6, title: "Python Cơ bản cho ML", orderIndex: 1 },
      { id: 26, courseId: 6, title: "NumPy và Pandas", orderIndex: 2 },
      { id: 27, courseId: 6, title: "Data Visualization", orderIndex: 3 },
      { id: 28, courseId: 6, title: "Scikit-learn Basics", orderIndex: 4 },
      { id: 29, courseId: 6, title: "Deep Learning với TensorFlow", orderIndex: 5 },

      { id: 31, courseId: 7, title: "React Hooks", orderIndex: 1 },
      { id: 32, courseId: 7, title: "Component Patterns", orderIndex: 2 },
      { id: 33, courseId: 7, title: "Context API & State Management", orderIndex: 3 },
      { id: 34, courseId: 7, title: "Routing & Navigation", orderIndex: 4 },

      { id: 35, courseId: 8, title: "Docker Fundamentals", orderIndex: 1 },
      { id: 36, courseId: 8, title: "Container Orchestration", orderIndex: 2 },
      { id: 37, courseId: 8, title: "CI/CD Pipelines", orderIndex: 3 }
    ];
    const sectionMap = {};
    for (const s of sectionData) {
      const created = await db.Section.create({
        courseId: courseMap[s.courseId],
        title: s.title,
        orderIndex: s.orderIndex
      });
      sectionMap[s.id] = created._id;
    }
    console.log("  ✓ [Seed] Hoàn tất seed Sections!");

    // 6. SEED LESSONS
    console.log("  📥 [Seed] Khởi tạo dữ liệu Lessons...");
    const lessonData = [
      { id: 1, sectionId: 1, title: "Node.js là gì?", lessonType: "video", videoUrl: "https://example.com/nodejs-intro.mp4", content: "Giới thiệu Node.js, Event Loop, và tại sao nó phổ biến", duration: 15, isPreview: true, orderIndex: 1 },
      { id: 2, sectionId: 1, title: "Cài đặt Node.js và npm", lessonType: "article", videoUrl: null, content: "Hướng dẫn chi tiết cài đặt Node.js trên Windows, Mac, Linux", duration: 10, isPreview: true, orderIndex: 2 },
      { id: 3, sectionId: 1, title: "Hello World với Node.js", lessonType: "video", videoUrl: "https://example.com/hello-world.mp4", content: "Viết chương trình Hello World đầu tiên", duration: 8, isPreview: true, orderIndex: 3 },
      { id: 4, sectionId: 1, title: "Module và require()", lessonType: "video", videoUrl: "https://example.com/modules.mp4", content: "Tìm hiểu về module system trong Node.js", duration: 20, isPreview: false, orderIndex: 4 },

      { id: 5, sectionId: 2, title: "Javascript đồng bộ & bất đồng bộ", lessonType: "video", videoUrl: "https://example.com/sync-async.mp4", content: "Phân biệt cơ chế xử lý của JS", duration: 18, isPreview: false, orderIndex: 1 },
      { id: 6, sectionId: 2, title: "Callbacks và Callback Hell", lessonType: "video", videoUrl: "https://example.com/callbacks.mp4", content: "Vấn đề của callbacks lồng nhau", duration: 15, isPreview: false, orderIndex: 2 },
      { id: 7, sectionId: 2, title: "Tìm hiểu sâu về Promises", lessonType: "video", videoUrl: "https://example.com/promises.mp4", content: "Sử dụng Promise giải quyết Callback Hell", duration: 22, isPreview: false, orderIndex: 3 },
      { id: 8, sectionId: 2, title: "Làm chủ Async/Await", lessonType: "video", videoUrl: "https://example.com/async-await.mp4", content: "Cú pháp async/await hiện đại và tối ưu", duration: 25, isPreview: false, orderIndex: 4 },

      { id: 9, sectionId: 7, title: "HTML5 Semantic Elements", lessonType: "video", videoUrl: "https://example.com/html5.mp4", content: "Cách viết HTML chuẩn SEO", duration: 12, isPreview: true, orderIndex: 1 },
      { id: 10, sectionId: 7, title: "CSS Flexbox toàn diện", lessonType: "video", videoUrl: "https://example.com/flexbox.mp4", content: "Căn chỉnh bố cục dễ dàng với Flexbox", duration: 18, isPreview: true, orderIndex: 2 },
      { id: 11, sectionId: 7, title: "Responsive Web Design với Media Queries", lessonType: "video", videoUrl: "https://example.com/responsive.mp4", content: "Làm website chạy tốt trên Mobile/Tablet", duration: 22, isPreview: false, orderIndex: 3 }
    ];
    for (const l of lessonData) {
      await db.Lesson.create({
        sectionId: sectionMap[l.sectionId],
        title: l.title,
        lessonType: l.lessonType,
        videoUrl: l.videoUrl,
        content: l.content,
        duration: l.duration,
        isPreview: l.isPreview,
        orderIndex: l.orderIndex
      });
    }
    console.log("  ✓ [Seed] Hoàn tất seed Lessons!");

    // 7. SEED REVIEWS
    console.log("  📥 [Seed] Khởi tạo dữ liệu Reviews...");
    const reviewData = [
      { courseId: 1, userId: 2, rating: 5, comment: "Khóa học rất chất lượng, giảng viên dạy dễ hiểu và thực tế!" },
      { courseId: 1, userId: 3, rating: 4, comment: "Kiến thức bài bản, phù hợp với người đi làm." },
      { courseId: 2, userId: 4, rating: 5, comment: "Dạy đầy đủ từ Front-end tới Back-end. Support rất nhiệt tình." },
      { courseId: 2, userId: 5, rating: 5, comment: "Khóa học Web tốt nhất mình từng học qua." },
      { courseId: 3, userId: 2, rating: 4, comment: "OJ nhiều bài tập thử thách, giúp tư duy lập trình tăng rõ rệt." },
      { courseId: 3, userId: 6, rating: 5, comment: "Giảng viên giải thích sâu về vùng nhớ cực hay." },
      { courseId: 4, userId: 3, rating: 4, comment: "Dạy OOP rất kỹ, có tính ứng dụng thực tế." },
      { courseId: 5, userId: 4, rating: 5, comment: "Hiểu sâu về index và tối ưu truy vấn." },
      { courseId: 6, userId: 5, rating: 5, comment: "Bài toán thực tế, thư viện cập nhật." }
    ];
    for (const r of reviewData) {
      await db.Review.create({
        courseId: courseMap[r.courseId],
        userId: userMap[r.userId],
        rating: r.rating,
        comment: r.comment
      });
    }
    console.log("  ✓ [Seed] Hoàn tất seed Reviews!");

    // 8. SEED COURSE OBJECTIVES
    console.log("  📥 [Seed] Khởi tạo dữ liệu Course Objectives...");
    const objectiveData = [
      { courseId: 1, content: "Nắm vững kiến thức nền tảng của Node.js và kiến trúc bất đồng bộ", orderIndex: 1 },
      { courseId: 1, content: "Xây dựng RESTful API chuyên nghiệp với Express.js và MongoDB", orderIndex: 2 },
      { courseId: 1, content: "Hiểu sâu về xác thực người dùng sử dụng JWT, Cookie và Middleware", orderIndex: 3 },
      { courseId: 2, content: "Làm chủ trọn bộ kỹ năng từ HTML, CSS, ReactJS đến Node.js và MongoDB", orderIndex: 1 },
      { courseId: 2, content: "Xây dựng và deploy các ứng dụng Fullstack hoàn chỉnh", orderIndex: 2 },
      { courseId: 3, content: "Làm chủ cú pháp và các tính năng cốt lõi của ngôn ngữ C++", orderIndex: 1 },
      { courseId: 3, content: "Hiểu sâu về giải thuật cấu trúc dữ liệu cơ bản và nâng cao", orderIndex: 2 }
    ];
    for (const obj of objectiveData) {
      await db.CourseObjective.create({
        courseId: courseMap[obj.courseId],
        content: obj.content,
        orderIndex: obj.orderIndex
      });
    }
    console.log("  ✓ [Seed] Hoàn tất seed Course Objectives!");

    // 9. SEED COURSE OUTCOMES
    console.log("  📥 [Seed] Khởi tạo dữ liệu Course Outcomes...");
    const outcomeData = [
      { courseId: 1, content: "Tự tay thiết kế và phát triển RESTful API từ đầu", orderIndex: 1 },
      { courseId: 1, content: "Nắm giữ tư duy hệ thống phân tán và bảo mật API tốt", orderIndex: 2 },
      { courseId: 2, content: "Trở thành lập trình viên Fullstack tự tin apply công việc hấp dẫn", orderIndex: 1 },
      { courseId: 2, content: "Đủ khả năng tự build sản phẩm phần mềm SaaS hoàn chỉnh", orderIndex: 2 },
      { courseId: 3, content: "Giải quyết tốt các bài toán OJ phức tạp và phỏng vấn CNTT", orderIndex: 1 }
    ];
    for (const o of outcomeData) {
      await db.CourseOutcome.create({
        courseId: courseMap[o.courseId],
        content: o.content,
        orderIndex: o.orderIndex
      });
    }
    console.log("  ✓ [Seed] Hoàn tất seed Course Outcomes!");

    // 10. SEED COURSE REASONS
    console.log("  📥 [Seed] Khởi tạo dữ liệu Course Reasons...");
    const reasonData = [
      { courseId: 1, content: "NodeJS là framework backend phổ biến hàng đầu thế giới", orderIndex: 1 },
      { courseId: 1, content: "Cơ hội việc làm rộng mở, mức lương cạnh tranh", orderIndex: 2 },
      { courseId: 2, content: "Học 1 khóa được cả Frontend và Backend cực kỳ tiết kiệm", orderIndex: 1 },
      { courseId: 2, content: "Tạo lợi thế cạnh tranh vượt trội khi ứng tuyển", orderIndex: 2 },
      { courseId: 3, content: "C++ giúp hiểu sâu cơ chế hoạt động của máy tính", orderIndex: 1 },
      { courseId: 3, content: "Làm bàn đạp vững chắc để học bất kỳ ngôn ngữ nào khác", orderIndex: 2 },
      { courseId: 4, content: "Java vẫn là ngôn ngữ được dùng nhiều trong doanh nghiệp", orderIndex: 1 },
      { courseId: 4, content: "OOP là kiến thức cốt lõi mà mọi dev phải biết", orderIndex: 2 },
      { courseId: 5, content: "Dữ liệu là tài sản quý giá của mọi công ty", orderIndex: 1 },
      { courseId: 5, content: "Kỹ năng SQL được đánh giá cao trong các cuộc phỏng vấn", orderIndex: 2 },
      { courseId: 6, content: "AI/ML là tương lai và cơ hội việc lớn", orderIndex: 1 },
      { courseId: 6, content: "Python là ngôn ngữ #1 cho Data Science & ML", orderIndex: 2 },
      { courseId: 7, content: "React là thư viện frontend được yêu thích nhất thế giới", orderIndex: 1 },
      { courseId: 7, content: "Nhu cầu Frontend Developer rất cao", orderIndex: 2 },
      { courseId: 8, content: "DevOps Engineer có mức lương cao và cơ hội việc tốt", orderIndex: 1 },
      { courseId: 8, content: "Mọi công ty tech đều cần DevOps", orderIndex: 2 }
    ];
    for (const r of reasonData) {
      await db.CourseReason.create({
        courseId: courseMap[r.courseId],
        content: r.content,
        orderIndex: r.orderIndex
      });
    }
    console.log("  ✓ [Seed] Hoàn tất seed Course Reasons!");

    // 11. SEED COURSE TARGETS
    console.log("  📥 [Seed] Khởi tạo dữ liệu Course Targets...");
    const targetData = [
      { courseId: 1, content: "Sinh viên muốn trở thành Backend Developer", orderIndex: 1 },
      { courseId: 1, content: "Người mới bắt đầu nhưng đã biết JavaScript cơ bản", orderIndex: 2 },
      { courseId: 1, content: "Lập trình viên muốn học Node.js", orderIndex: 3 },
      { courseId: 2, content: "Sinh viên muốn trở thành Fullstack Developer", orderIndex: 1 },
      { courseId: 2, content: "Người mới hoàn toàn bắt đầu từ web development", orderIndex: 2 },
      { courseId: 2, content: "Dev muốn nâng cao kỹ năng từ frontend lên fullstack", orderIndex: 3 },
      { courseId: 3, content: "Sinh viên ngành CNTT cần nắm chắc C++", orderIndex: 1 },
      { courseId: 3, content: "Người muốn tham gia Olympic Tin học", orderIndex: 2 },
      { courseId: 3, content: "Dev muốn học game development", orderIndex: 3 },
      { courseId: 4, content: "Sinh viên Java cần nắm chắc OOP", orderIndex: 1 },
      { courseId: 4, content: "Người muốn xin việc Java Developer", orderIndex: 2 },
      { courseId: 5, content: "Ai muốn hiểu sâu về cơ sở dữ liệu", orderIndex: 1 },
      { courseId: 5, content: "Backend Developer cần SQL thành thạo", orderIndex: 2 },
      { courseId: 6, content: "Sinh viên muốn tìm hiểu về AI/ML", orderIndex: 1 },
      { courseId: 6, content: "Data Scientist hoặc ML Engineer muốn phát triển", orderIndex: 2 },
      { courseId: 7, content: "Sinh viên hoặc dev muốn học React", orderIndex: 1 },
      { courseId: 7, content: "Frontend Developer muốn nâng cao kỹ năng", orderIndex: 2 },
      { courseId: 8, content: "Backend/DevOps Engineer muốn học DevOps", orderIndex: 1 },
      { courseId: 8, content: "Ai quan tâm đến deployment và infrastructure", orderIndex: 2 }
    ];
    for (const t of targetData) {
      await db.CourseTarget.create({
        courseId: courseMap[t.courseId],
        content: t.content,
        orderIndex: t.orderIndex
      });
    }
    console.log("  ✓ [Seed] Hoàn tất seed Course Targets!");

    console.log("  🟢 [MongoDB Atlas] Hoàn tất đồng bộ toàn bộ cơ sở dữ liệu mẫu thành công!");
  } catch (error) {
    console.error("  🔴 [Seed] Lỗi khi seed dữ liệu mẫu:", error);
  }
};

module.exports = { seedMoreCourses };

if (require.main === module) {
  seedMoreCourses()
    .then(() => {
      console.log("  🔌 [Seed] Đang đóng kết nối MongoDB...");
      db.mongoose.connection.close();
      console.log("  👋 [Seed] Hết!");
      process.exit(0);
    })
    .catch((err) => {
      console.error("  🔴 [Seed] Lỗi nghiêm trọng:", err);
      process.exit(1);
    });
}
