import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import { Link } from "react-router-dom";
import { fetchCourses, fetchFeaturedCourses } from "../services/courseAPI";
import HorizontalCourseSlider from "../components/HorizontalCourseSlider";
import CourseCard from "../components/courses/CourseCard";
import { Navbar, Footer } from "../components/common";

// === STATIC UI DATA ===
const MOCK_STATS = [
  { id: 1, num: "6.000+", label: "Học viên đồng hành", icon: "👥" },
  { id: 2, num: "60+", label: "Khóa học chất lượng", icon: "📚" },
  { id: 3, num: "300+", label: "Bài tập thuật toán", icon: "💻" },
  { id: 4, num: "80.000+", label: "Học viên tin tưởng", icon: "🌟" },
];

const MOCK_CATEGORIES = [
  { id: 1, title: "Khóa Học Zoom", count: "12 Khóa Học", icon: "💻", desc: "Học trực tiếp cùng Mentor", link: "/courses", color: "from-[#FFEAEB] to-[#FFF1F2] text-primary border-[#FFE2E4]" },
  { id: 2, title: "Khóa Học Video", count: "8 Khóa Học", icon: "📹", desc: "Tự học chủ động linh hoạt", link: "/courses", color: "from-[#E6F1FC] to-[#F0F7FF] text-[#185FA5] border-[#D0E6FC]" },
  { id: 3, title: "Blog Lập Trình", count: "1000+ Bài Viết", icon: "✍️", desc: "Chia sẻ kiến thức bổ ích", link: "/blogs", color: "from-[#EAF7EE] to-[#F1FAF4] text-[#2D9D53] border-[#D2EFE0]" },
  { id: 4, title: "Web Chấm Bài (OJ)", count: "Chấm tự động", icon: "🤖", desc: "Luyện code chuẩn Hackerrank", link: "http://oj.28tech.com.vn/", color: "from-[#F3E8FF] to-[#FAF5FF] text-[#8B5CF6] border-[#E9D5FF]" },
  { id: 5, title: "Fanpage Facebook", count: "57K+ Follower", icon: "👥", desc: "Cập nhật thông tin nhanh nhất", link: "https://www.facebook.com/28TechAndEdu", color: "from-[#E8F2FE] to-[#F3F8FF] text-[#1877F2] border-[#D0E4FC]" },
  { id: 6, title: "Kênh Youtube", count: "108K+ Sub", icon: "📺", desc: "Video bài giảng hoàn toàn miễn phí", link: "https://www.youtube.com/28tech_", color: "from-[#FFEBEB] to-[#FFF2F2] text-[#FF0000] border-[#FFD2D2]" }
];

const MOCK_REASONS = [
  {
    id: 1,
    title: "Học đi đôi với hành",
    desc: "Học viên được thực hành code trực tiếp trên hệ thống chấm bài tự động Online Judge với hàng ngàn bài tập từ cơ bản đến nâng cao."
  },
  {
    id: 2,
    title: "Hỗ trợ học tập 24/7",
    desc: "Đội ngũ Mentor và giảng viên luôn túc trực hỗ trợ giải đáp mọi thắc mắc của học viên trong suốt quá trình tham gia khóa học."
  },
  {
    id: 3,
    title: "Lộ trình đào tạo bài bản",
    desc: "Các khóa học được thiết kế theo lộ trình chuẩn hóa, giúp học viên dễ dàng nắm bắt kiến thức và phát triển kỹ năng nhanh chóng."
  }
];

const renderStars = (rating) => {
  const count = Math.min(5, Math.max(0, Math.round(Number(rating || 5))));
  return (
    <div className="inline-flex gap-[2px]">
      {[...Array(5)].map((_, i) => (
        <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill={i < count ? "#EF9F27" : "none"} stroke="#EF9F27" strokeWidth="2" style={{ verticalAlign: 'middle' }}>
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </div>
  );
};

const parseCourseDetails = (course) => {
  let lessonCount = course.lessonCount || 40;
  if (course.description && course.description.includes("bài")) {
    const match = course.description.match(/(\d+)\s*bài/);
    if (match) lessonCount = match[1];
  }

  let startDate = "Linh hoạt";
  if (course.startDate) {
    startDate = new Date(course.startDate).toLocaleDateString("vi-VN");
  } else if (course.description && course.description.includes("Khai giảng")) {
    const match = course.description.match(/Khai giảng\s*([\d/]+)/);
    if (match) startDate = match[1];
  }

  let scheduleDays = "Linh hoạt (Video)";
  if (course.schedule) {
    const parts = course.schedule.split("·");
    let daysRaw = parts[0]?.trim() || "";
    scheduleDays = daysRaw
      .replace(/\bT2\b/g, "Thứ 2")
      .replace(/\bT3\b/g, "Thứ 3")
      .replace(/\bT4\b/g, "Thứ 4")
      .replace(/\bT5\b/g, "Thứ 5")
      .replace(/\bT6\b/g, "Thứ 6")
      .replace(/\bT7\b/g, "Thứ 7")
      .replace(/\bCN\b/g, "Chủ Nhật");
  } else if (course.description && course.description.includes("Lịch học")) {
    const match = course.description.match(/Lịch học:\s*([^·]+)/);
    if (match) {
      scheduleDays = match[1].trim()
        .replace(/\bT2\b/g, "Thứ 2")
        .replace(/\bT3\b/g, "Thứ 3")
        .replace(/\bT4\b/g, "Thứ 4")
        .replace(/\bT5\b/g, "Thứ 5")
        .replace(/\bT6\b/g, "Thứ 6")
        .replace(/\bT7\b/g, "Thứ 7")
        .replace(/\bCN\b/g, "Chủ Nhật");
    }
  }

  let classHours = "Tự học";
  if (course.schedule && course.schedule.includes("·")) {
    classHours = course.schedule.split("·")[1]?.trim() || "Tự học";
  } else if (course.description && course.description.includes("·")) {
    const parts = course.description.split("·");
    const lastPart = parts[parts.length - 1]?.trim() || "";
    if (lastPart.includes("h")) {
      classHours = lastPart.replace(/\.$/, "").trim();
    }
  }

  return { lessonCount, startDate, scheduleDays, classHours };
};

const HomePage = () => {
  const { user } = useSelector((state) => state.auth);
  const isBanned = user?.isBanned === true;
  const [featuredCourses, setFeaturedCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(true);

  const [bestSelling, setBestSelling] = useState([]);
  const [mostViewed, setMostViewed] = useState([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);

  const [consultPhone, setConsultPhone] = useState("");
  const [consultPhoneBottom, setConsultPhoneBottom] = useState("");
  const [isSubmittingConsult, setIsSubmittingConsult] = useState(false);

  const handleConsultSubmit = (e) => {
    e.preventDefault();
    if (!consultPhone) return;
    setIsSubmittingConsult(true);
    setTimeout(() => {
      setIsSubmittingConsult(false);
      setConsultPhone("");
      alert("Gửi yêu cầu tư vấn thành công! UTE Tech sẽ liên hệ với bạn qua số điện thoại này trong thời gian sớm nhất.");
    }, 1000);
  };

  const handleConsultSubmitBottom = (e) => {
    e.preventDefault();
    if (!consultPhoneBottom) return;
    setIsSubmittingConsult(true);
    setTimeout(() => {
      setIsSubmittingConsult(false);
      setConsultPhoneBottom("");
      alert("Gửi yêu cầu tư vấn thành công! UTE Tech sẽ liên hệ với bạn qua số điện thoại này trong thời gian sớm nhất.");
    }, 1000);
  };

  useEffect(() => {
    const loadFeaturedCourses = async () => {
      setLoadingCourses(true);
      try {
        const res = await fetchCourses({ page: 1, limit: 6, sort: "popular" });
        if (res.data && res.data.data && res.data.data.courses) {
          setFeaturedCourses(res.data.data.courses);
        }
      } catch (err) {
        console.error("Error fetching featured courses:", err);
      } finally {
        setLoadingCourses(false);
      }
    };
    loadFeaturedCourses();
  }, []);

  useEffect(() => {
    const loadFeaturedAndPopular = async () => {
      setLoadingFeatured(true);
      try {
        const res = await fetchFeaturedCourses();
        if (res.data && res.data.success && res.data.data) {
          setBestSelling(res.data.data.bestSelling || []);
          setMostViewed(res.data.data.mostViewed || []);
        }
      } catch (err) {
        console.error("Error fetching featured/popular courses:", err);
      } finally {
        setLoadingFeatured(false);
      }
    };
    loadFeaturedAndPopular();
  }, []);

  useEffect(() => {
    const fetchReviewsData = async () => {
      setLoadingReviews(true);
      try {
        const response = await axios.get("http://localhost:3000/api/home-data");
        if (response.data.success) {
          const dbReviews = response.data.data.reviews;
          if (dbReviews && dbReviews.length > 0) {
            setReviews(dbReviews.map((r, index) => {
              const userObj = r.User || {};
              let name = "Học viên UTE";
              if (userObj.firstName && userObj.lastName) {
                name = `${userObj.lastName} ${userObj.firstName}`;
              } else if (userObj.full_name) {
                name = userObj.full_name;
              } else if (userObj.fullName) {
                name = userObj.fullName;
              } else if (userObj.email) {
                const emailName = userObj.email.split('@')[0];
                name = emailName.charAt(0).toUpperCase() + emailName.slice(1);
              }
              const avatar = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
              return {
                id: r.id,
                text: `"${r.comment}"`,
                stars: "★".repeat(r.rating || 5) + "☆".repeat(5 - (r.rating || 5)),
                name: name,
                avatar: avatar,
                avatarBg: "#ff4f5a",
                role: "Sinh viên CNTT"
              };
            }));
          }
        }
      } catch (error) {
        console.error("Error fetching reviews data:", error);
      } finally {
        setLoadingReviews(false);
      }
    };
    fetchReviewsData();
  }, []);

  return (
    <div className="font-[Be_Vietnam_Pro,sans-serif] bg-[#f8fafc] text-[#1e293b] w-full min-h-screen overflow-x-hidden">

      <Navbar />

      {/* ── HERO ── */}
      <section className="relative overflow-hidden bg-[#0f172a] text-white px-16 pt-20 pb-28 max-md:px-8 max-md:pt-16 max-md:pb-16 max-sm:px-6 max-sm:pt-12 border-b border-[rgba(255,255,255,0.05)]">
        {/* Abstract background graphics */}
        <div className="absolute inset-0 pointer-events-none opacity-40" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.03) 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>
        <div className="absolute top-1/4 right-1/4 w-[350px] h-[350px] bg-[#ff4f5a] rounded-full filter blur-[150px] opacity-10 pointer-events-none"></div>
        <div className="absolute bottom-1/4 left-1/4 w-[300px] h-[300px] bg-[#38bdf8] rounded-full filter blur-[130px] opacity-10 pointer-events-none"></div>

        <div className="max-w-7xl mx-auto flex items-center justify-between gap-16 max-sm:flex-col relative z-10">
          <div className="flex-[1.2] max-sm:text-center">
            <div className="inline-block text-[11px] font-bold text-[#ff4f5a] bg-[rgba(255,79,90,0.1)] border border-[rgba(255,79,90,0.2)] rounded-[30px] px-3.5 py-1 tracking-[2px] uppercase mb-[18px]">
              UTE Tech — Become A Better Developer
            </div>
            <h1 className="text-[46px] max-md:text-[38px] max-sm:text-[30px] font-extrabold text-white leading-[1.2] mb-5 tracking-tight">
              Nền Tảng Đào Tạo Lập Trình<br />
              <span className="bg-gradient-to-r from-[#ff4f5a] to-[#ff858d] bg-clip-text text-transparent">Chất Lượng Cao</span><br />
              Cùng Cộng Đồng UTE
            </h1>
            <p className="text-[16px] text-[#94a3b8] leading-[1.8] mb-9 max-w-[580px] max-sm:mx-auto">
              Chúng tôi cung cấp lộ trình bài bản học lập trình thực chiến cùng hệ thống chấm bài tự động Online Judge, giúp sinh viên IT và cộng đồng phát triển năng lực tư duy thuật toán vượt trội.
            </p>
            <div className="flex gap-4 max-sm:justify-center flex-wrap">
              <Link to="/courses" className="bg-gradient-to-r from-[#ff4f5a] to-[#ff7e86] text-white text-[15px] font-bold px-8 py-4 rounded-[10px] border-none cursor-pointer no-underline shadow-[0_6px_20px_rgba(255,79,90,0.4)] transition-all hover:scale-[1.03] active:scale-95">Các Khóa Học</Link>
              <a href="https://zalo.me/0965303260" target="_blank" rel="noreferrer" className="bg-[rgba(255,255,255,0.05)] text-white text-[15px] font-semibold px-8 py-4 rounded-[10px] border border-[rgba(255,255,255,0.15)] cursor-pointer hover:bg-[rgba(255,255,255,0.1)] transition-all">Zalo: 0965303260</a>
            </div>
          </div>

          {/* Hero Banner Illustration Image */}
          <div className="flex-1 max-w-[480px] w-full max-md:hidden">
            <div className="relative rounded-2xl overflow-hidden border border-[rgba(255,255,255,0.1)] shadow-2xl p-1 bg-[#1e293b]">
              <img src="/images/hero-banner.png" alt="UTE Tech Dashboard" className="w-full rounded-xl object-cover animate-[float_6s_ease-in-out_infinite]" />
            </div>
          </div>
        </div>

        {/* Roadmap section inside hero matching the 28Tech image design */}
        <div className="max-w-6xl mx-auto mt-20 bg-[#1e293b]/70 border border-slate-700/50 rounded-2xl p-6 backdrop-blur-md shadow-xl text-center relative z-10">
          <div className="text-[14px] font-extrabold uppercase text-[#38bdf8] tracking-widest mb-4">Phát triển sự nghiệp cùng UTE Tech</div>
          <div className="grid grid-cols-5 max-md:grid-cols-2 max-sm:grid-cols-1 gap-4 mt-6">
            {[
              { step: "01", title: "C / C++", desc: "Nền tảng lập trình & tư duy thuật toán" },
              { step: "02", title: "DSA", desc: "Cấu trúc dữ liệu & giải thuật thực chiến" },
              { step: "03", title: "OOP", desc: "Lập trình hướng đối tượng chuyên nghiệp" },
              { step: "04", title: "SQL & DB", desc: "Thiết kế, truy vấn và quản trị cơ sở dữ liệu" },
              { step: "05", title: "Full-Stack Dev", desc: "Dự án thực tế chuẩn CV xin việc" }
            ].map((item, idx) => (
              <div key={idx} className="bg-[#0f172a]/80 p-5 rounded-xl border border-slate-800 hover:border-[#ff4f5a]/30 transition-all duration-300">
                <div className="text-[11px] font-bold text-[#ff4f5a] tracking-wider mb-2">BƯỚC {item.step}</div>
                <div className="text-[17px] font-extrabold text-white mb-2">{item.title}</div>
                <div className="text-[12px] text-slate-400 leading-relaxed">{item.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURED COURSES (KHÓA HỌC TẠI UTE TECH) ── */}
      <section className="px-16 py-20 max-md:px-8 max-sm:px-6 bg-white">
        <div className="text-center max-w-[600px] mx-auto mb-14">
          <h2 className="text-[28px] font-extrabold text-[#0f172a] mb-3">Khóa Học Tại UTE Tech</h2>
          <div className="w-12 h-1 bg-[#ff4f5a] mx-auto rounded"></div>
        </div>

        {loadingCourses ? (
          <div className="text-center py-10 text-slate-400">Đang tải danh sách khóa học...</div>
        ) : featuredCourses.length > 0 ? (
          <>
            <div className="grid grid-cols-3 max-[1120px]:grid-cols-2 max-sm:grid-cols-1 gap-8 w-full">
              {featuredCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
            <div className="text-center mt-12">
              <Link to="/courses" className="inline-flex items-center gap-2 text-[#ff4f5a] font-bold text-[15px] bg-[#ff4f5a]/5 hover:bg-[#ff4f5a] hover:text-white border border-[#ff4f5a]/20 px-8 py-3.5 rounded-xl transition-all hover:-translate-y-0.5">
                Xem tất cả khóa học
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"></path></svg>
              </Link>
            </div>
          </>
        ) : (
          <div className="text-center py-10 text-slate-400">Chưa có khóa học nào được đăng tải.</div>
        )}
      </section>

      {/* TOP 10 BEST SELLING & MOST VIEWED CAROUSELS */}
      <section className="home-section featured-sliders-section" style={{ background: '#f8fafc', borderTop: '1px solid #e2e8f0', paddingBottom: '70px', paddingTop: '30px' }}>
        <HorizontalCourseSlider
          title="Top 10 Khóa Học Bán Chạy Nhất"
          courses={bestSelling}
          type="sales"
          loading={loadingFeatured}
        />
      </section>

      <section className="home-section featured-sliders-section" style={{ background: '#FFF', borderTop: '1px solid #e2e8f0', paddingBottom: '70px', paddingTop: '30px' }}>
        <HorizontalCourseSlider
          title="Khóa Học Được Xem Nhiều Nhất"
          courses={mostViewed}
          type="views"
          loading={loadingFeatured}
        />
      </section>

      {/* ── ABOUT UTE TECH (VỀ UTE TECH) ── */}
      <section className="px-16 py-20 max-md:px-8 max-sm:px-6 bg-[#f1f5f9] border-t border-b border-slate-200/60">
        <div className="max-w-7xl mx-auto flex items-center gap-16 max-md:flex-col">
          <div className="flex-1 w-full relative">
            <div className="relative rounded-2xl overflow-hidden bg-transparent p-1">
              <img src="/images/about-illustration.png" alt="About UTE Tech" className="w-full rounded-xl object-cover" />
            </div>
          </div>

          <div className="flex-1">
            <h2 className="text-[28px] font-extrabold text-[#0f172a] mb-6 relative inline-block">
              Về UTE Tech
              <div className="absolute left-0 -bottom-2 w-10 h-1 bg-[#ff4f5a] rounded"></div>
            </h2>
            <p className="text-[15.5px] text-[#475569] leading-[1.8] mb-6">
              UTE Tech là một đội nhóm gồm các Lập trình viên hiện đang làm việc ở nhiều lĩnh vực khác nhau nhưng có chung niềm đam mê với giảng dạy và chia sẻ kiến thức.
            </p>
            <p className="text-[15.5px] text-[#475569] leading-[1.8] mb-8">
              Chúng tôi luôn cố gắng đổi mới, trau dồi kỹ năng, đón nhận đóng góp, khắc phục những điểm chưa tốt để mang đến cho các bạn học viên những khóa học lập trình với chất lượng cao nhất.
            </p>

            <ul className="space-y-4 mb-8">
              {[
                "Giảng viên giàu kinh nghiệm thực chiến",
                "Bài giảng và bài tập thuật toán chất lượng",
                "Hệ thống chấm bài tự động Online Judge chuẩn xác",
                "Cộng đồng hỗ trợ kĩ thuật tận tâm 24/7"
              ].map((text, idx) => (
                <li key={idx} className="flex items-center gap-3 text-[14.5px] font-semibold text-[#1e293b]">
                  <div className="w-5 h-5 rounded-full bg-[#ff4f5a]/10 flex items-center justify-center text-[#ff4f5a] flex-shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"></path></svg>
                  </div>
                  {text}
                </li>
              ))}
            </ul>

            <Link to="/courses" className="inline-flex items-center gap-2 bg-gradient-to-r from-[#ff4f5a] to-[#ff7e86] text-white text-[14.5px] font-bold px-7 py-4 rounded-xl border-none cursor-pointer no-underline shadow-[0_4px_12px_rgba(255,79,90,0.3)] hover:scale-[1.02] transition-transform">
              Danh Sách Khóa Học
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"></path></svg>
            </Link>
          </div>
        </div>
      </section>

      {/* ── SKILLS & ABILITIES SECTION ── */}
      <section className="px-16 py-20 max-md:px-8 max-sm:px-6 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto flex items-center gap-16 max-md:flex-col">
          <div className="flex-1 w-full flex gap-4 max-sm:flex-col">
            <div className="flex-1 bg-gradient-to-br from-[#0f172a] to-[#1e293b] p-8 rounded-2xl border border-slate-800 text-white shadow-lg">
              <div className="text-[36px] mb-4">💡</div>
              <h4 className="text-[20px] font-bold mb-3">Tư duy logic</h4>
              <p className="text-[14px] text-slate-300 leading-relaxed">Phát triển khả năng tư duy giải quyết vấn đề cực kỳ nhạy bén và tối ưu hóa thời gian chạy thuật toán.</p>
            </div>
            <div className="flex-1 flex flex-col gap-4">
              <div className="bg-[#ff4f5a]/5 p-6 rounded-2xl border border-[#ff4f5a]/10">
                <h5 className="font-extrabold text-[#ff4f5a] text-[16px] mb-2">Học Qua Project</h5>
                <p className="text-[13.5px] text-[#475569] leading-relaxed">Xây dựng ứng dụng thực tế để nâng cao portfolio của bản thân.</p>
              </div>
              <div className="bg-sky-50 p-6 rounded-2xl border border-sky-100">
                <h5 className="font-extrabold text-sky-600 text-[16px] mb-2">Hỗ Trợ 24/7</h5>
                <p className="text-[13.5px] text-[#475569] leading-relaxed">Kênh giải đáp thắc mắc riêng biệt hỗ trợ giải code bị lỗi ngay lập tức.</p>
              </div>
            </div>
          </div>

          <div className="flex-1">
            <h2 className="text-[28px] font-extrabold text-[#0f172a] mb-6 leading-snug">
              Những kỹ năng mà khóa học<br />
              đem lại cho học viên
            </h2>
            <div className="w-12 h-1 bg-[#ff4f5a] mb-8 rounded"></div>

            <ul className="space-y-4 mb-8">
              {[
                "Kỹ năng lập trình nâng cao bằng ngôn ngữ C++, Java, Python",
                "Kiến thức cấu trúc dữ liệu và giải thuật vững vàng",
                "Kỹ năng thiết kế & tối ưu hóa cơ sở dữ liệu chuyên sâu",
                "Hoàn thành các dự án thực tế để ghi điểm trong mắt NTD"
              ].map((text, idx) => (
                <li key={idx} className="flex items-start gap-3 text-[14.5px] font-semibold text-[#1e293b]">
                  <div className="w-5 h-5 rounded-full bg-[#ff4f5a]/10 flex items-center justify-center text-[#ff4f5a] flex-shrink-0 mt-0.5">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="3.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"></path></svg>
                  </div>
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── HORIZONTAL CONSULTATION BANNER ── */}
      <section className="mx-16 max-md:mx-8 max-sm:mx-6 bg-sky-50 rounded-2xl p-8 border border-sky-100/80 mb-12">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-8 max-md:flex-col max-md:text-center">
          <div>
            <h3 className="text-[20px] font-extrabold text-[#032b53] mb-1">Gửi yêu cầu tư vấn miễn phí</h3>
            <p className="text-[14px] text-slate-500">Chúng tôi sẽ gọi lại và tư vấn lộ trình học phù hợp nhất cho bạn.</p>
          </div>
          <form onSubmit={handleConsultSubmit} className="flex items-center gap-3 w-full max-w-[420px] max-sm:flex-col">
            <input
              type="tel"
              required
              placeholder="Nhập số điện thoại của bạn..."
              value={consultPhone}
              onChange={(e) => setConsultPhone(e.target.value)}
              className="flex-grow w-full px-4 py-3 rounded-xl border border-slate-200 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#ff4f5a]/20 focus:border-[#ff4f5a] bg-white text-[#0f172a]"
            />
            <button
              type="submit"
              disabled={isSubmittingConsult}
              className="bg-gradient-to-r from-[#ff4f5a] to-[#ff7e86] hover:brightness-110 text-white font-bold px-6 py-3 rounded-xl border-none cursor-pointer text-[14px] shadow-md transition-all whitespace-nowrap"
            >
              {isSubmittingConsult ? "Đang gửi..." : "Gửi ngay"}
            </button>
          </form>
        </div>
      </section>

      {/* ── TESTIMONIALS (Ý KIẾN HỌC VIÊN) ── */}
      <section className="px-16 py-20 max-md:px-8 max-sm:px-6 bg-[#f1f5f9] border-t border-slate-200/50">
        <div className="text-center max-w-[600px] mx-auto mb-14">
          <h2 className="text-[28px] font-extrabold text-[#0f172a] mb-3">Học viên nói gì về UTE Tech?</h2>
          <div className="w-12 h-1 bg-[#ff4f5a] mx-auto rounded"></div>
        </div>
        {loadingReviews ? (
          <div className="text-center py-10 text-slate-400">Đang tải đánh giá...</div>
        ) : reviews.length > 0 ? (
          <div className="grid grid-cols-3 max-[1120px]:grid-cols-2 max-sm:grid-cols-1 gap-6">
            {reviews.map((testi) => (
              <div key={testi.id} className="relative bg-white rounded-2xl p-6 border border-slate-200/60 shadow-sm transition-all duration-300 flex flex-col hover:-translate-y-1.5 hover:shadow-md">
                <div className="absolute top-2.5 left-5 text-[72px] text-[#ff4f5a]/5 font-serif leading-[1] pointer-events-none">"</div>
                <div className="text-[12px] mb-3.5 text-[#EF9F27]">{renderStars(5)}</div>
                <p className="text-[14px] text-[#475569] leading-[1.7] mb-6 italic relative z-10 flex-grow">{testi.text}</p>
                <div className="flex items-center gap-3 mt-auto pt-4 border-t border-slate-50">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-bold text-white flex-shrink-0 shadow-sm border-2 border-white bg-[#ff4f5a]">{testi.avatar}</div>
                  <div>
                    <div className="text-[14px] font-bold text-[#0f172a] leading-[1.2]">{testi.name}</div>
                    <div className="text-[11.5px] text-[#64748b] mt-0.5">{testi.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 text-slate-400">Chưa có đánh giá nào.</div>
        )}
      </section>

      {/* ── STATISTICS SECTION (THỐNG KÊ SỐ LIỆU) ── */}
      <section className="px-16 py-12 max-md:px-8 max-sm:px-6 bg-white border-t border-b border-slate-200/40">
        <div className="max-w-6xl mx-auto grid grid-cols-4 max-md:grid-cols-2 max-sm:grid-cols-1 gap-8 text-center">
          {MOCK_STATS.map((stat) => (
            <div key={stat.id} className="p-6 rounded-2xl hover:bg-slate-50 transition-all duration-300">
              <div className="text-[36px] mb-2">{stat.icon}</div>
              <div className="text-[36px] font-extrabold text-[#ff4f5a] leading-tight mb-1">{stat.num}</div>
              <div className="text-[13px] font-semibold text-[#64748b] uppercase tracking-wider">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── BOTTOM LARGE CONSULTATION BANNER ── */}
      <section className="px-16 py-16 max-md:px-8 max-sm:px-6 bg-[#0f172a] text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-20" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.03) 1px, transparent 0)', backgroundSize: '20px 20px' }}></div>
        <div className="max-w-3xl mx-auto relative z-10">
          <h2 className="text-[28px] font-extrabold mb-4">Gửi yêu cầu tư vấn miễn phí</h2>
          <p className="text-[#94a3b8] text-[15px] mb-8 max-w-lg mx-auto leading-relaxed">Hãy để lại số điện thoại, đội ngũ tư vấn viên của chúng tôi sẽ gọi lại ngay để hỗ trợ tư vấn lộ trình học phù hợp nhất.</p>

          <form onSubmit={handleConsultSubmitBottom} className="flex items-center gap-3 max-w-[480px] mx-auto max-sm:flex-col">
            <input
              type="tel"
              required
              placeholder="Nhập số điện thoại của bạn..."
              value={consultPhoneBottom}
              onChange={(e) => setConsultPhoneBottom(e.target.value)}
              className="flex-grow w-full px-5 py-4 rounded-xl border border-slate-700 bg-slate-900/80 text-white text-[14px] focus:outline-none focus:ring-2 focus:ring-[#ff4f5a]/30 focus:border-[#ff4f5a]"
            />
            <button
              type="submit"
              disabled={isSubmittingConsult}
              className="bg-gradient-to-r from-[#ff4f5a] to-[#ff7e86] hover:brightness-110 text-white font-bold px-8 py-4 rounded-xl border-none cursor-pointer text-[14px] shadow-lg transition-all whitespace-nowrap"
            >
              {isSubmittingConsult ? "Đang gửi..." : "Đăng ký tư vấn"}
            </button>
          </form>
        </div>
      </section>

      <Footer />

      <style>{`
        @keyframes float {
          0% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-12px) rotate(1deg); }
          100% { transform: translateY(0px) rotate(0deg); }
        }
        @keyframes dropdownIn {
          from { opacity: 0; transform: scale(0.95) translateY(-8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        @import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap');
      `}</style>
    </div>
  );
};

export default HomePage;