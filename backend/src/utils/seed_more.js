const db = require("../models");

const seedMoreCourses = async () => {
  try {
    const count = await db.Course.count();
    console.log(`◇ Current database course count: ${count}`);

    const allCourses = [
      {
        id: 1,
        title: "Backend NodeJS 2026",
        description: "54 bài · Khai giảng 22/05/2026. Lịch học: T2, T4, T6 · 21h – 23h.",
        price: 7200000.00,
        slug: "backend-nodejs-2026",
        thumbnail: "thumbnail1.png",
        status: "published",
        type: "video",
        category: "Backend",
        rating: 4.8,
        reviewCount: 92,
        isFeatured: true,
        sales: 245,
        views: 1245
      },
      {
        id: 2,
        title: "Fullstack Web 2026",
        description: "92 bài · Khai giảng 04/04/2026. Lịch học: T3, T5, T7 · 19h – 21h.",
        price: 12800000.00,
        slug: "fullstack-web-2026",
        thumbnail: "thumbnail2.png",
        status: "published",
        type: "zoom",
        category: "Web",
        rating: 5.0,
        reviewCount: 154,
        isFeatured: true,
        sales: 432,
        views: 2890
      },
      {
        id: 3,
        title: "C++ Cơ bản → Nâng cao",
        description: "40 bài · Tự học · Có OJ. Học bất cứ lúc nào.",
        price: 2850000.00,
        slug: "cpp-co-ban-nang-cao",
        thumbnail: "thumbnail3.png",
        status: "published",
        type: "video",
        category: "C++",
        rating: 4.7,
        reviewCount: 88,
        isFeatured: false,
        sales: 189,
        views: 940
      },
      {
        id: 4,
        title: "Java Hướng Đối Tượng",
        description: "40 bài · Khai giảng 25/05/2026. Lịch học: T3, T5, T6 · 21h – 23h.",
        price: 3000000.00,
        slug: "java-huong-doi-tuong",
        thumbnail: "thumbnail4.png",
        status: "published",
        type: "zoom",
        category: "Java",
        rating: 4.6,
        reviewCount: 45,
        isFeatured: false,
        sales: 98,
        views: 520
      },
      {
        id: 5,
        title: "Cơ Sở Dữ Liệu & SQL",
        description: "26 bài · Tự học · Có OJ. Học bất cứ lúc nào.",
        price: 2700000.00,
        slug: "co-so-du-lieu-sql",
        thumbnail: "thumbnail5.png",
        status: "published",
        type: "video",
        category: "Backend",
        rating: 4.9,
        reviewCount: 110,
        isFeatured: true,
        sales: 310,
        views: 1890
      },
      {
        id: 6,
        title: "Lập Trình Python AI/ML",
        description: "48 bài · Khai giảng 10/06/2026. Lịch học: T2, T4, T6 · 19h – 21h.",
        price: 5200000.00,
        slug: "lap-trinh-python-ai-ml",
        thumbnail: "thumbnail6.png",
        status: "published",
        type: "zoom",
        category: "Python",
        rating: 4.8,
        reviewCount: 76,
        isFeatured: false,
        sales: 156,
        views: 890
      },
      {
        id: 7,
        title: "ReactJS Từ Đầu",
        description: "35 bài · Tự học · Có bài tập. Học bất cứ lúc nào.",
        price: 3100000.00,
        slug: "reactjs-tu-dau",
        thumbnail: "thumbnail7.png",
        status: "published",
        type: "video",
        category: "Web",
        rating: 4.9,
        reviewCount: 125,
        isFeatured: true,
        sales: 289,
        views: 1750
      },
      {
        id: 8,
        title: "DevOps & Docker",
        description: "30 bài · Khai giảng 15/06/2026. Lịch học: T3, T6 · 20h – 22h.",
        price: 4800000.00,
        slug: "devops-docker",
        thumbnail: "thumbnail8.png",
        status: "published",
        type: "zoom",
        category: "Backend",
        rating: 4.5,
        reviewCount: 38,
        isFeatured: false,
        sales: 78,
        views: 430
      },
      {
        id: 9,
        title: "Frontend VueJS 2026",
        description: "32 bài · Khai giảng 28/05/2026. Lịch học: T3, T5 · 19h – 21h.",
        price: 4500000.00,
        slug: "frontend-vuejs-2026",
        thumbnail: "thumbnail1.png",
        status: "published",
        type: "zoom",
        category: "Web",
        rating: 4.4,
        reviewCount: 22,
        isFeatured: false,
        sales: 54,
        views: 310
      },
      {
        id: 10,
        title: "Lập Trình Go Cơ Bản",
        description: "30 bài · Tự học · Có OJ. Học bất cứ lúc nào.",
        price: 2900000.00,
        slug: "lap-trinh-go-co-ban",
        thumbnail: "thumbnail3.png",
        status: "published",
        type: "video",
        category: "Backend",
        rating: 4.8,
        reviewCount: 57,
        isFeatured: true,
        sales: 112,
        views: 650
      },
      {
        id: 11,
        title: "Cấu Trúc Dữ Liệu & Giải Thuật",
        description: "60 bài · Khai giảng 02/06/2026. Lịch học: T2, T4, T6 · 18h – 20h.",
        price: 5500000.00,
        slug: "cau-truc-du-lieu-giai-thuat",
        thumbnail: "thumbnail5.png",
        status: "published",
        type: "zoom",
        category: "C++",
        rating: 4.9,
        reviewCount: 167,
        isFeatured: true,
        sales: 380,
        views: 2100
      },
      {
        id: 12,
        title: "UI/UX Design Figma",
        description: "24 bài · Tự học · Có bài tập. Học bất cứ lúc nào.",
        price: 3200000.00,
        slug: "ui-ux-design-figma",
        thumbnail: "thumbnail7.png",
        status: "published",
        type: "video",
        category: "Design",
        rating: 4.7,
        reviewCount: 63,
        isFeatured: false,
        sales: 142,
        views: 780
      }
    ];

    console.log("◇ Starting to seed courses...");
    for (const course of allCourses) {
      await db.Course.findOrCreate({
        where: { id: course.id },
        defaults: course
      });
    }
    console.log("✓ Seeding all 12 courses completed successfully!");
  } catch (error) {
    console.error("❌ Error seeding courses:", error);
  }
};

module.exports = { seedMoreCourses };
