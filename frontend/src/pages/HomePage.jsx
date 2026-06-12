import React, { useState, useEffect } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../redux/slices/authSlice';
import NotificationDropdown from '../components/common/NotificationDropdown';
import { fetchCourses, fetchFeaturedCourses } from "../services/courseAPI";
import HorizontalCourseSlider from "../components/HorizontalCourseSlider";

// === STATIC UI DATA ===
const MOCK_STATS = [
  { id: 1, num: "3,000+", label: "Học viên" },
  { id: 2, num: "12+", label: "Khóa học" },
  { id: 3, num: "4.9 ★", label: "Đánh giá" },
  { id: 4, num: "UTE", label: "Đại học" },
];

const MOCK_REASONS = [
  {
    id: 1,
    icon: "🎓",
    iconClass: "blue",
    title: "Từ trường Đại học UTE",
    desc: "Giảng viên là thầy cô chính thức của Đại học Công nghệ Kỹ thuật TP.HCM, nhiều năm kinh nghiệm giảng dạy."
  },
  {
    id: 2,
    icon: "💻",
    iconClass: "green",
    title: "Thực hành OJ tự động",
    desc: "Hệ thống chấm bài tự động Online Judge giúp học viên luyện code và nhận phản hồi tức thì mọi lúc."
  },
  {
    id: 3,
    icon: "👥",
    iconClass: "purple",
    title: "Cộng đồng UTE lớn mạnh",
    desc: "Group Zalo, Discord kết nối 3,000+ học viên và alumni UTE hỗ trợ nhau trong học tập và việc làm."
  }
];

const COURSE_HEADER_CLASSES = [
  "bg-gradient-to-br from-[#021B33] to-[#042C53]",
  "bg-gradient-to-br from-[#0C447C] to-[#062b50]",
  "bg-gradient-to-br from-[#173803] to-[#27500A]",
  "bg-gradient-to-br from-[#251e5e] to-[#3C3489]",
];

const COURSE_STYLES = [
  { badges: [{ text: "ZOOM", type: "zoom" }, { text: "-55%", type: "sale" }] },
  { badges: [{ text: "ZOOM", type: "zoom" }, { text: "-57%", type: "sale" }] },
  { badges: [{ text: "VIDEO", type: "video" }, { text: "-41%", type: "sale" }] },
  { badges: [{ text: "ZOOM", type: "zoom" }, { text: "-50%", type: "sale" }] },
];

const AVATAR_COLORS = ["#185FA5", "#3B6D11", "#534AB7"];

const WHY_ICON_CLASSES = {
  blue: "bg-[#E6F1FB] text-[#185FA5]",
  green: "bg-[#EAF3DE] text-[#3B6D11]",
  purple: "bg-[#EEEDFE] text-[#534AB7]",
};

const renderStars = (rating) => {
  const count = Math.min(5, Math.max(0, Math.round(Number(rating || 5))));
  return (
    <div className="inline-flex gap-[2px]">
      {[...Array(5)].map((_, i) => (
        <svg key={i} width="13" height="13" viewBox="0 0 24 24" fill={i < count ? "#EF9F27" : "none"} stroke="#EF9F27" strokeWidth="2" style={{ verticalAlign: 'middle' }}>
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </div>
  );
};

const HomePage = () => {
  const [featuredCourses, setFeaturedCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  
  const [bestSelling, setBestSelling] = useState([]);
  const [mostViewed, setMostViewed] = useState([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);

  const { user, isAuthenticated } = useSelector(state => state.auth);
  const cartItems = useSelector(state => state.cart.items || []);
  const dispatch = useDispatch();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const handleLogout = () => {
    dispatch(logout());
    setIsDropdownOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.home-user-nav-tw')) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  useEffect(() => {
    const loadFeaturedCourses = async () => {
      setLoadingCourses(true);
      try {
        const res = await fetchCourses({ page: 1, limit: 4, sort: "popular" });
        if (res.data && res.data.data && res.data.data.courses) {
          const list = res.data.data.courses;
          const formatted = list.map((c, index) => {
            const badges = [];
            if (c.type === "zoom") {
              badges.push({ text: "ZOOM", type: "zoom" });
            } else if (c.type === "video") {
              badges.push({ text: "VIDEO", type: "video" });
            }
            if (c.discountPercent > 0) {
              badges.push({ text: `-${c.discountPercent}%`, type: "sale" });
            }

            return {
              id: c.id,
              slug: c.slug,
              featured: index === 1,
              featuredLabel: index === 1 ? "⭐ Phổ biến nhất" : "",
              headerClass: COURSE_HEADER_CLASSES[index % COURSE_HEADER_CLASSES.length],
              badges,
              title: c.title,
              price: new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(c.price || 0),
              meta: c.category || (c.description ? c.description.split('.')[0] : ""),
              schedule: c.schedule || (c.description ? c.description.split('.').slice(1).join('.').trim() : ""),
              thumbnail: c.thumbnail,
              rating: c.rating || 5,
              reviews: c.reviewCount || 0,
              oldPrice: c.discountPercent > 0 && c.originalPrice > c.price
                ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(c.originalPrice)
                : ""
            };
          });
          setFeaturedCourses(formatted);
        }
      } catch (err) {
        console.error("Error fetching featured courses:", err);
      } finally {
        setLoadingCourses(false);
      }
    };
    loadFeaturedCourses();
  }, []);

  // Fetch Best Selling & Most Viewed Courses (10 items each)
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

  // Fetch Reviews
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
                avatarBg: AVATAR_COLORS[index % AVATAR_COLORS.length],
                role: "Sinh viên CNTT — UTE"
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
    <div className="font-[Be_Vietnam_Pro,sans-serif] bg-[#F4F6FA] text-[#1A1A2E] w-full min-h-screen overflow-x-hidden">

      {/* ── NAVBAR ── */}
      <nav className="flex items-center justify-between px-16 max-md:px-8 max-sm:px-6 max-sm:flex-col max-sm:gap-4 max-sm:py-4 h-[72px] max-sm:h-auto bg-gradient-to-br from-[#021B33] to-[#042C53] border-b border-[rgba(133,183,235,0.15)] shadow-[0_4px_20px_rgba(0,0,0,0.15)] sticky top-0 z-[1000] backdrop-blur-[12px]">
        <Link to="/" className="flex items-center gap-3 cursor-pointer transition-transform hover:scale-[1.02] no-underline">
          <div className="w-10 h-10 bg-gradient-to-br from-[#378ADD] to-[#185FA5] rounded-[10px] flex items-center justify-center text-[13px] font-bold text-white tracking-[-0.5px] shadow-[0_4px_10px_rgba(55,138,221,0.3)]">UTE</div>
          <div>
            <div className="text-white text-[18px] font-bold tracking-[0.5px]">UTE Tech</div>
            <div className="text-[#85B7EB] text-[11px] font-normal opacity-90">Learn. Build. Grow.</div>
          </div>
        </Link>

        <div className="flex items-center gap-9 max-sm:flex-wrap max-sm:justify-center max-sm:gap-5">
          <Link to="/" className="text-white font-semibold text-[14.5px] no-underline relative pb-1.5 after:absolute after:bottom-0 after:left-0 after:w-full after:h-[2px] after:bg-[#378ADD] after:scale-x-100">Trang chủ</Link>
          <Link to="/courses" className="text-[#85B7EB] text-[14.5px] font-medium no-underline relative pb-1.5 hover:text-white transition-colors after:absolute after:bottom-0 after:left-0 after:w-full after:h-[2px] after:bg-white after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-300">Khóa học</Link>
          <a href="#blog" className="text-[#85B7EB] text-[14.5px] font-medium no-underline hover:text-white transition-colors">Blog</a>
          <a href="#tutorial" className="text-[#85B7EB] text-[14.5px] font-medium no-underline hover:text-white transition-colors">Tutorial</a>
        </div>

        <div className="home-user-nav-tw flex items-center gap-4 relative">
          {isAuthenticated ? (
            <>
              <NotificationDropdown />
              <Link to="/cart" className="relative text-[#85B7EB] hover:text-white no-underline p-2 rounded-full bg-[rgba(133,183,235,0.05)] hover:bg-[rgba(133,183,235,0.15)] transition-all hover:scale-105">
                <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
                {cartItems.length > 0 && <span className="absolute -top-0.5 -right-0.5 bg-[#FF5A5F] text-white text-[9px] font-bold px-[5px] py-[2px] rounded-[10px] leading-none shadow-[0_0_10px_rgba(255,90,95,0.5)]">{cartItems.length}</span>}
              </Link>
              <div className="relative">
                <button
                  className="flex items-center gap-2 cursor-pointer bg-[rgba(133,183,235,0.08)] border border-[rgba(133,183,235,0.15)] px-2.5 py-1 pr-2.5 pl-1 rounded-[20px] transition-all hover:bg-[rgba(133,183,235,0.15)] hover:border-[rgba(133,183,235,0.3)]"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  aria-expanded={isDropdownOpen}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#378ADD] to-[#185FA5] flex items-center justify-center text-white text-[13px] font-semibold shadow-[0_2px_8px_rgba(0,0,0,0.2)] border border-[rgba(255,255,255,0.2)] overflow-hidden">
                    {user?.image ? (
                      <img src={user.image} alt="avatar" className="w-full h-full rounded-full object-cover" />
                    ) : (
                      (user?.fullName || user?.email || "User").substring(0, 1).toUpperCase()
                    )}
                  </div>
                  <svg className={`text-[#85B7EB] transition-transform duration-300 ${isDropdownOpen ? 'rotate-180 text-white' : ''}`} width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"></polyline></svg>
                </button>

                {isDropdownOpen && (
                  <div className="absolute top-[calc(100%+10px)] right-0 bg-[rgba(10,25,47,0.95)] backdrop-blur-[16px] border border-[rgba(133,183,235,0.2)] rounded-[12px] shadow-[0_15px_35px_rgba(0,0,0,0.35),0_0_20px_rgba(55,138,221,0.1)] min-w-[230px] py-2 z-[1100] animate-[dropdownIn_0.3s_cubic-bezier(0.19,1,0.22,1)_forwards]">
                    <Link to="/profile" className="flex items-center px-5 py-3 text-[13.5px] text-[#CBE0F8] no-underline bg-transparent hover:bg-[rgba(55,138,221,0.1)] hover:text-white transition-all border-l-4 border-transparent hover:border-[#378ADD]">Thông tin cá nhân</Link>
                    <Link to="/my-courses" className="flex items-center px-5 py-3 text-[13.5px] text-[#CBE0F8] no-underline bg-transparent hover:bg-[rgba(55,138,221,0.1)] hover:text-white transition-all border-l-4 border-transparent hover:border-[#378ADD]">Khóa học của tôi</Link>
                    <div className="h-px bg-[rgba(133,183,235,0.12)] my-1.5"></div>
                    <button onClick={handleLogout} className="flex items-center w-full text-left px-5 py-3 text-[13.5px] text-[#CBE0F8] bg-transparent border-none cursor-pointer hover:bg-[rgba(55,138,221,0.1)] hover:text-white transition-all border-l-4 border-transparent hover:border-[#378ADD]">Đăng xuất</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="text-[#85B7EB] text-[13px] font-medium no-underline bg-[rgba(133,183,235,0.05)] border border-[rgba(24,95,165,0.5)] px-[18px] py-[7px] rounded-[10px] transition-all hover:bg-[rgba(133,183,235,0.15)] hover:text-white hover:border-[#85B7EB] hover:-translate-y-0.5 backdrop-blur-[4px]">Đăng nhập</Link>
              <Link to="/register" className="bg-gradient-to-br from-[#378ADD] to-[#185FA5] text-white text-[13px] font-semibold px-[22px] py-[10px] rounded-[8px] border-none cursor-pointer no-underline shadow-[0_4px_12px_rgba(55,138,221,0.3)] transition-all hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(55,138,221,0.5)] hover:brightness-110">Đăng ký</Link>
            </>
          )}
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="relative overflow-hidden bg-[radial-gradient(circle_at_85%_15%,rgba(55,138,221,0.18)_0%,transparent_55%),radial-gradient(circle_at_15%_85%,rgba(93,202,165,0.08)_0%,transparent_50%),linear-gradient(135deg,#021B33_0%,#042C53_100%)] px-16 pt-20 pb-16 max-md:px-8 max-md:pt-16 max-md:pb-12 max-sm:px-6 max-sm:pt-12 max-sm:flex-col max-sm:text-center flex items-center gap-16 max-sm:gap-8 border-b border-[rgba(12,68,124,0.5)]"
        style={{ backgroundImage: `radial-gradient(circle at 85% 15%, rgba(55,138,221,0.18) 0%, transparent 55%), radial-gradient(circle at 15% 85%, rgba(93,202,165,0.08) 0%, transparent 50%), linear-gradient(135deg, #021B33 0%, #042C53 100%)` }}>
        {/* Grid overlay */}
        <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.02) 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>

        <div className="flex-[1.2] relative z-10">
          <div className="text-[11px] font-semibold text-[#5DCAA5] tracking-[2.5px] uppercase mb-[18px]" style={{ textShadow: '0 0 15px rgba(93,202,165,0.4)' }}>Đại học Công nghệ Kỹ thuật TP.HCM</div>
          <h1 className="text-[44px] max-md:text-[36px] max-sm:text-[30px] font-bold text-white leading-[1.2] mb-5 tracking-[-0.5px]">
            UTE Tech — Học lập trình<br />
            <span className="bg-gradient-to-br from-[#5ec3ff] to-[#378ADD] bg-clip-text text-transparent font-bold">chất lượng cao</span><br />
            cùng cộng đồng UTE
          </h1>
          <p className="text-[15.5px] text-[#85B7EB] leading-[1.8] mb-9 max-w-[540px] max-sm:mx-auto opacity-95">
            Nền tảng khóa học lập trình dành cho sinh viên Đại học Công nghệ Kỹ thuật và cộng đồng lập trình viên Việt Nam. Học với giảng viên thực chiến, chấm bài tự động OJ.
          </p>
          <div className="flex gap-4 mb-12 max-sm:justify-center">
            <Link to="/courses" className="bg-gradient-to-br from-[#378ADD] to-[#185FA5] text-white text-[14.5px] font-semibold px-7 py-3.5 rounded-[10px] border-none cursor-pointer no-underline shadow-[0_6px_18px_rgba(55,138,221,0.4)] transition-all hover:-translate-y-[3px] hover:shadow-[0_10px_25px_rgba(55,138,221,0.6)] hover:brightness-110 active:translate-y-px">Xem Khóa Học</Link>
            <button className="bg-[rgba(133,183,235,0.05)] text-[#85B7EB] text-[14.5px] font-medium px-7 py-3.5 rounded-[10px] border border-[rgba(24,95,165,0.5)] cursor-pointer backdrop-blur-[4px] transition-all hover:bg-[rgba(133,183,235,0.15)] hover:text-white hover:border-[#85B7EB] hover:-translate-y-[3px]">Liên hệ Zalo</button>
          </div>

          <div className="flex gap-[54px] max-sm:gap-8 max-sm:justify-center mt-10 pt-9 border-t border-[rgba(12,68,124,0.6)] flex-wrap">
            {MOCK_STATS.map((stat) => (
              <div key={stat.id} className="transition-transform hover:-translate-y-[3px]">
                <div className="text-[32px] font-bold leading-[1.1]" style={{ background: 'linear-gradient(135deg, #FFF 0%, #CBE0F8 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{stat.num}</div>
                <div className="text-[12px] text-[#85B7EB] mt-1 font-medium tracking-[0.5px]">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex-shrink-0 w-[240px] h-[240px] max-sm:w-[200px] max-sm:h-[200px] bg-gradient-to-br from-[#0C447C] to-[#042C53] border border-[rgba(133,183,235,0.2)] rounded-[28px] flex flex-col items-center justify-center gap-3.5 shadow-[0_20px_45px_rgba(0,0,0,0.25),0_0_30px_rgba(55,138,221,0.15)] relative z-10"
          style={{ animation: 'float 6s ease-in-out infinite' }}>
          <div className="w-[76px] h-[76px] bg-[rgba(24,95,165,0.4)] border border-[rgba(133,183,235,0.3)] rounded-[16px] flex items-center justify-center text-[36px] text-white shadow-[0_8px_20px_rgba(0,0,0,0.15)]">🎓</div>
          <div className="text-[13px] font-medium text-[#85B7EB] tracking-[0.5px]">UTE Tech Platform</div>
        </div>
      </section>

      {/* ── COURSES ── */}
      <section className="px-16 py-14 max-md:px-8 max-sm:px-6 bg-[#F4F6FA]">
        <h2 className="text-[24px] font-bold text-[#042C53] mb-8 relative inline-block after:absolute after:left-0 after:-bottom-1.5 after:w-10 after:h-[3px] after:bg-[#378ADD] after:rounded-[2px]">Khóa Học Nổi Bật</h2>

        {loadingCourses ? (
          <div className="text-center py-10 text-[#85B7EB]">Đang tải khóa học...</div>
        ) : featuredCourses.length > 0 ? (
          <>
            <div className="grid grid-cols-4 max-[1120px]:grid-cols-3 max-md:grid-cols-2 max-sm:grid-cols-1 gap-5 w-full">
              {featuredCourses.map((course) => (
                <Link
                  key={course.id}
                  to={`/course/${course.slug || course.id}`}
                  className={`no-underline text-inherit h-full bg-white rounded-[16px] overflow-hidden border flex flex-col transition-all duration-[400ms] hover:-translate-y-2 hover:shadow-[0_20px_35px_rgba(4,44,83,0.08)] ${course.featured ? 'border-[2px] border-[#378ADD] shadow-[0_6px_20px_rgba(55,138,221,0.12)]' : 'border-[#E8ECF0] shadow-[0_4px_15px_rgba(0,0,0,0.02)]'}`}
                >
                  {course.featured && (
                    <div className="bg-gradient-to-r from-[#E6F1FB] to-[#CBE0F8] text-[#0C447C] text-[10px] font-semibold text-center py-[5px] tracking-[0.5px] uppercase border-b border-[rgba(55,138,221,0.15)]">{course.featuredLabel}</div>
                  )}
                  <div
                    className={`h-[100px] px-4 py-3.5 flex flex-col justify-between relative transition-all duration-300 ${course.headerClass}`}
                    style={course.thumbnail ? { backgroundImage: `linear-gradient(rgba(0,0,0,0.3), rgba(0,0,0,0.7)), url(/images/courses/${course.thumbnail})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}
                  >
                    <div className="absolute inset-0 bg-[rgba(0,0,0,0.2)] z-[1] transition-colors duration-300 group-hover:bg-[rgba(0,0,0,0.35)]"></div>
                    <div className="flex gap-1.5 justify-end relative z-[5]">
                      {course.badges.map((badge, index) => (
                        <span key={index} className={`text-[9px] font-semibold px-2 py-[3px] rounded-[4px] tracking-[0.5px] uppercase ${badge.type === 'zoom' ? 'bg-[#0C447C] text-[#B5D4F4]' : badge.type === 'sale' ? 'bg-[#E24B4A] text-white shadow-[0_2px_6px_rgba(226,75,74,0.3)]' : 'bg-[#085041] text-[#9FE1CB]'}`}>
                          {badge.text}
                        </span>
                      ))}
                    </div>
                    <div className="text-[13.5px] text-white font-semibold leading-[1.45] relative z-[5]" style={{ textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>{course.title}</div>
                  </div>
                  <div className="p-4 flex flex-col flex-grow">
                    <div className="text-[11.5px] text-[#718096] mb-[5px] font-medium">{course.meta}</div>
                    <div className="text-[11.5px] text-[#A0AEC0] mb-2.5">{course.schedule}</div>
                    <div className="text-[11.5px] flex items-center gap-1.5 mb-3">
                      {renderStars(course.rating)} <span className="text-[#718096] font-medium">({course.reviews})</span>
                    </div>
                    <div className="text-[16px] font-bold text-[#185FA5] mt-auto flex items-baseline flex-wrap">
                      {course.price}
                      {course.oldPrice && (
                        <span className="text-[11.5px] font-normal text-[#A0AEC0] line-through ml-2">{course.oldPrice}</span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            <div className="text-center mt-10">
              <Link to="/courses" className="text-[#85B7EB] text-[15px] font-medium no-underline bg-[rgba(133,183,235,0.05)] border border-[rgba(24,95,165,0.5)] px-8 py-3 rounded-[10px] transition-all hover:bg-[rgba(133,183,235,0.15)] hover:text-white hover:border-[#85B7EB] hover:-translate-y-0.5 backdrop-blur-[4px] inline-block">Xem tất cả khóa học →</Link>
            </div>
          </>
        ) : (
          <div className="text-center py-10 text-[#85B7EB]">Chưa có khóa học nào.</div>
        )}
      </section>

      {/* TOP 10 BEST SELLING & MOST VIEWED CAROUSELS */}
      <section className="home-section featured-sliders-section" style={{ background: '#FFF', borderTop: '1px solid #E8ECF0', paddingBottom: '70px' }}>
        <HorizontalCourseSlider
          title="Top 10 Khóa Học Bán Chạy Nhất"
          courses={bestSelling}
          type="sales"
          loading={loadingFeatured}
        />
      </section>

      <section className="home-section featured-sliders-section" style={{ background: '#F4F6FA', borderTop: '1px solid #E8ECF0', paddingBottom: '70px' }}>
        <HorizontalCourseSlider
          title="Khóa Học Được Xem Nhiều Nhất"
          courses={mostViewed}
          type="views"
          loading={loadingFeatured}
        />
      </section>

      {/* ── WHY ── */}
      <section className="px-16 py-14 max-md:px-8 max-sm:px-6 bg-white border-t border-b border-[#E8ECF0]">
        <h2 className="text-[24px] font-bold text-[#042C53] mb-8 relative inline-block after:absolute after:left-0 after:-bottom-1.5 after:w-10 after:h-[3px] after:bg-[#378ADD] after:rounded-[2px]">Tại sao chọn UTE Tech?</h2>
        <div className="grid grid-cols-3 max-[1120px]:grid-cols-2 max-sm:grid-cols-1 gap-5">
          {MOCK_REASONS.map((reason) => (
            <div key={reason.id} className="bg-[#F4F6FA] rounded-[16px] p-8 text-center border border-[#E8ECF0] transition-all duration-300 hover:-translate-y-[5px] hover:shadow-[0_12px_30px_rgba(0,0,0,0.04)] hover:border-[rgba(55,138,221,0.25)] hover:bg-white">
              <div className={`w-14 h-14 rounded-[14px] flex items-center justify-center text-[24px] mx-auto mb-4.5 transition-transform hover:scale-110 hover:rotate-[5deg] shadow-[0_4px_10px_rgba(0,0,0,0.02)] ${WHY_ICON_CLASSES[reason.iconClass]}`}>{reason.icon}</div>
              <div className="text-[15px] font-semibold text-[#042C53] mb-2.5 tracking-[-0.2px]">{reason.title}</div>
              <div className="text-[13px] text-[#718096] leading-[1.65]">{reason.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section className="px-16 py-14 max-md:px-8 max-sm:px-6 bg-[#F4F6FA]">
        <h2 className="text-[24px] font-bold text-[#042C53] mb-8 relative inline-block after:absolute after:left-0 after:-bottom-1.5 after:w-10 after:h-[3px] after:bg-[#378ADD] after:rounded-[2px]">Học viên nói gì về UTE Tech?</h2>
        {loadingReviews ? (
          <div className="text-center py-10 text-[#85B7EB]">Đang tải đánh giá...</div>
        ) : reviews.length > 0 ? (
          <div className="grid grid-cols-3 max-[1120px]:grid-cols-2 max-sm:grid-cols-1 gap-5">
            {reviews.map((testi) => (
              <div key={testi.id} className={`relative bg-white rounded-[16px] p-6 border border-[#E8ECF0] shadow-[0_4px_12px_rgba(0,0,0,0.02)] transition-all duration-300 flex flex-col hover:-translate-y-[5px] hover:shadow-[0_12px_30px_rgba(4,44,83,0.06)]`} style={{ position: 'relative' }}>
                <div className="absolute top-2.5 left-5 text-[72px] text-[rgba(55,138,221,0.06)] font-serif leading-[1]" style={{ content: '"' }}>"</div>
                <div className="text-[12px] mb-3.5 text-[#EF9F27]">{renderStars(testi.stars)}</div>
                <p className="text-[13.5px] text-[#4A5568] leading-[1.7] mb-5 italic relative z-[2] flex-grow">{testi.text}</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-semibold text-white flex-shrink-0 shadow-[0_4px_8px_rgba(0,0,0,0.1)] border-2 border-white" style={{ background: testi.avatarBg }}>{testi.avatar}</div>
                  <div>
                    <div className="text-[13.5px] font-semibold text-[#042C53] leading-[1.2]">{testi.name}</div>
                    <div className="text-[11px] text-[#718096] mt-0.5">{testi.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 text-[#85B7EB]">Chưa có đánh giá nào.</div>
        )}
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-gradient-to-br from-[#021224] to-[#042C53] px-16 pt-14 pb-10 max-md:px-8 max-sm:px-6 max-sm:flex-col flex justify-between items-start max-sm:gap-8 border-t border-[rgba(133,183,235,0.1)] text-[#85B7EB]">
        <div className="flex flex-col gap-3 max-w-[320px] max-sm:max-w-full">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 bg-gradient-to-br from-[#378ADD] to-[#185FA5] rounded-[10px] flex items-center justify-center text-[13px] font-bold text-white tracking-[-0.5px] shadow-[0_4px_10px_rgba(55,138,221,0.3)]">UTE</div>
            <div className="text-white text-[18px] font-bold tracking-[0.5px]">UTE Tech</div>
          </div>
          <div className="text-[12.5px] text-[#85B7EB] leading-[1.65] opacity-90">Nền tảng học lập trình của cộng đồng Đại học Công nghệ Kỹ thuật TP.HCM.</div>
          <div className="flex gap-3 mt-2">
            {["YT", "FB", "DC", "ZL"].map((icon) => (
              <div key={icon} className="w-9 h-9 rounded-[8px] bg-[rgba(12,68,124,0.5)] border border-[rgba(133,183,235,0.1)] flex items-center justify-center text-[12px] font-semibold text-[#85B7EB] cursor-pointer transition-all hover:bg-gradient-to-br hover:from-[#378ADD] hover:to-[#185FA5] hover:text-white hover:-translate-y-[3px] hover:shadow-[0_4px_10px_rgba(55,138,221,0.3)] hover:border-transparent">{icon}</div>
            ))}
          </div>
          <div className="text-[11.5px] text-[#378ADD] mt-4 font-medium">© 2026 UTE Tech. All rights reserved.</div>
        </div>

        <div className="flex gap-16 max-sm:flex-wrap max-sm:gap-8">
          <div className="flex flex-col gap-3">
            <h4 className="text-white text-[13.5px] font-semibold uppercase tracking-[0.5px] mb-1">Khóa Học</h4>
            <Link to="/courses" className="text-[13px] text-[#85B7EB] no-underline transition-all hover:text-white hover:pl-[3px]">Khóa học Zoom</Link>
            <Link to="/courses" className="text-[13px] text-[#85B7EB] no-underline transition-all hover:text-white hover:pl-[3px]">Khóa học Video</Link>
            <a href="#blog" className="text-[13px] text-[#85B7EB] no-underline transition-all hover:text-white hover:pl-[3px]">Blog</a>
            <a href="#tutorial" className="text-[13px] text-[#85B7EB] no-underline transition-all hover:text-white hover:pl-[3px]">Tutorial</a>
          </div>
          <div className="flex flex-col gap-3">
            <h4 className="text-white text-[13.5px] font-semibold uppercase tracking-[0.5px] mb-1">Hỗ Trợ</h4>
            <a href="#about" className="text-[13px] text-[#85B7EB] no-underline transition-all hover:text-white hover:pl-[3px]">Về chúng tôi</a>
            <a href="#policy" className="text-[13px] text-[#85B7EB] no-underline transition-all hover:text-white hover:pl-[3px]">Chính sách</a>
            <a href="#support" className="text-[13px] text-[#85B7EB] no-underline transition-all hover:text-white hover:pl-[3px]">Hỗ trợ</a>
            <a href="#contact" className="text-[13px] text-[#85B7EB] no-underline transition-all hover:text-white hover:pl-[3px]">Liên hệ</a>
          </div>
        </div>
      </footer>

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
        @import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap');
      `}</style>
    </div>
  );
};

export default HomePage;