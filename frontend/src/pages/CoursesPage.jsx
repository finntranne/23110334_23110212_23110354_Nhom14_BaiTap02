import React, { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logout } from "../redux/slices/authSlice";
import { fetchCourses } from "../services/courseAPI";
import NotificationDropdown from '../components/common/NotificationDropdown';
import CourseGrid from "../components/courses/CourseGrid";
import CategoryBar from "../components/courses/CategoryBar";

const SORTS = [
  { label: "Mới nhất", value: "newest" },
  { label: "Giá tăng dần", value: "price_asc" },
  { label: "Giá giảm dần", value: "price_desc" },
  { label: "Đánh giá cao", value: "rating_desc" },
  { label: "Phổ biến", value: "popular" },
];

const FILTERS = ["Tất cả", "Zoom Live", "Video", "C++", "Web", "Backend", "Java", "Python"];

const CoursesPage = () => {
  const [courses, setCourses] = useState([]);
  const [categories] = useState(FILTERS);
  const [loading, setLoading] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Tất cả");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(true);

  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const cartItems = useSelector((state) => state.cart.items || []);
  const dispatch = useDispatch();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const observerTarget = useRef(null);

  const handleLogout = () => {
    dispatch(logout());
    setIsDropdownOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest(".home-user-nav-tw")) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const handleSearchChange = (e) => { setSearch(e.target.value); setPage(1); };
  const handleSortChange = (e) => { setSort(e.target.value); setPage(1); };
  const handleCategoryChange = (newCat) => { setCategory(newCat); setPage(1); };

  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      if (page === 1) setIsInitialLoad(true);
      setLoading(true);
      try {
        const res = await fetchCourses({ search, category, sort, page, limit: 8 });
        if (!isMounted) return;
        if (res.data && res.data.data) {
          const { courses: newCourses, hasNext: nextFlag } = res.data.data;
          if (page === 1) {
            setCourses(newCourses);
          } else {
            setCourses((prev) => {
              const existingIds = new Set(prev.map((c) => c.id));
              return [...prev, ...newCourses.filter((c) => !existingIds.has(c.id))];
            });
          }
          setHasNext(nextFlag);
        }
      } catch (err) {
        console.error("Error fetching courses:", err);
      } finally {
        if (isMounted) { setLoading(false); setIsInitialLoad(false); }
      }
    };
    loadData();
    return () => { isMounted = false; };
  }, [search, category, sort, page]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting && hasNext && !loading) setPage((prev) => prev + 1); },
      { threshold: 1.0 }
    );
    if (observerTarget.current) observer.observe(observerTarget.current);
    return () => { if (observerTarget.current) observer.unobserve(observerTarget.current); };
  }, [hasNext, loading]);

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
          <Link to="/" className="text-[#85B7EB] text-[14.5px] font-medium no-underline hover:text-white transition-colors">Trang chủ</Link>
          <Link to="/courses" className="text-white font-semibold text-[14.5px] no-underline relative pb-1.5 after:absolute after:bottom-0 after:left-0 after:w-full after:h-[2px] after:bg-[#378ADD] after:scale-x-100">Khóa học</Link>
          <a href="#blog" className="text-[#85B7EB] text-[14.5px] font-medium no-underline hover:text-white transition-colors">Blog</a>
          <a href="#tutorial" className="text-[#85B7EB] text-[14.5px] font-medium no-underline hover:text-white transition-colors">Tutorial</a>
        </div>

        <div className="home-user-nav-tw flex items-center gap-4 relative">
          {isAuthenticated ? (
            <>
              <NotificationDropdown />
              <Link to="/cart" className="relative text-[#85B7EB] hover:text-white no-underline p-2 rounded-full bg-[rgba(133,183,235,0.05)] hover:bg-[rgba(133,183,235,0.15)] transition-all hover:scale-105">
                <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
                {cartItems.length > 0 && <span className="absolute -top-0.5 -right-0.5 bg-[#FF5A5F] text-white text-[9px] font-bold px-[5px] py-[2px] rounded-[10px] leading-none">{cartItems.length}</span>}
              </Link>
              <div className="relative">
                <button
                  className="flex items-center gap-2 cursor-pointer bg-[rgba(133,183,235,0.08)] border border-[rgba(133,183,235,0.15)] px-2.5 py-1 pr-2.5 pl-1 rounded-[20px] transition-all hover:bg-[rgba(133,183,235,0.15)]"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  aria-expanded={isDropdownOpen}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#378ADD] to-[#185FA5] flex items-center justify-center text-white text-[13px] font-semibold overflow-hidden">
                    {user?.image ? <img src={user.image} alt="avatar" className="w-full h-full rounded-full object-cover" /> : (user?.fullName || user?.email || "User").substring(0, 1).toUpperCase()}
                  </div>
                  <svg className={`text-[#85B7EB] transition-transform duration-300 ${isDropdownOpen ? 'rotate-180' : ''}`} width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"></polyline></svg>
                </button>
                {isDropdownOpen && (
                  <div className="absolute top-[calc(100%+10px)] right-0 bg-[rgba(10,25,47,0.95)] backdrop-blur-[16px] border border-[rgba(133,183,235,0.2)] rounded-[12px] shadow-[0_15px_35px_rgba(0,0,0,0.35)] min-w-[230px] py-2 z-[1100]">
                    <Link to="/profile" className="flex items-center px-5 py-3 text-[13.5px] text-[#CBE0F8] no-underline hover:bg-[rgba(55,138,221,0.1)] hover:text-white transition-all">Thông tin cá nhân</Link>
                    <Link to="/my-courses" className="flex items-center px-5 py-3 text-[13.5px] text-[#CBE0F8] no-underline hover:bg-[rgba(55,138,221,0.1)] hover:text-white transition-all">Khóa học của tôi</Link>
                    <div className="h-px bg-[rgba(133,183,235,0.12)] my-1.5"></div>
                    <button onClick={handleLogout} className="flex items-center w-full text-left px-5 py-3 text-[13.5px] text-[#CBE0F8] bg-transparent border-none cursor-pointer hover:bg-[rgba(55,138,221,0.1)] hover:text-white transition-all">Đăng xuất</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="text-[#85B7EB] text-[13px] font-medium no-underline bg-[rgba(133,183,235,0.05)] border border-[rgba(24,95,165,0.5)] px-[18px] py-[7px] rounded-[10px] transition-all hover:bg-[rgba(133,183,235,0.15)] hover:text-white hover:border-[#85B7EB]">Đăng nhập</Link>
              <Link to="/register" className="bg-gradient-to-br from-[#378ADD] to-[#185FA5] text-white text-[13px] font-semibold px-[22px] py-[10px] rounded-[8px] no-underline shadow-[0_4px_12px_rgba(55,138,221,0.3)] transition-all hover:-translate-y-0.5">Đăng ký</Link>
            </>
          )}
        </div>
      </nav>

      {/* ── HEADER ── */}
      <div className="pt-[120px] pb-10 px-[5%] bg-[#F8F9FA] text-center">
        <h1 className="text-[36px] text-[#1B2A4E] mb-4 font-extrabold">Khám Phá Khóa Học</h1>
        <p className="text-[18px] text-[#64748B] max-w-[600px] mx-auto leading-[1.6]">
          Nâng cao kỹ năng lập trình của bạn với các khóa học thực chiến từ đội ngũ giảng viên UTE Tech.
        </p>
      </div>

      <section className="px-[5%] py-8">
        {/* ── SEARCH & SORT ── */}
        <div className="flex flex-wrap gap-4 justify-between mb-8 items-end">
          <div className="relative w-[300px] max-w-full">
            <input
              type="text"
              placeholder="Tìm theo tên khoá học..."
              value={search}
              onChange={handleSearchChange}
              className="w-full py-3 pl-10 pr-4 rounded-[8px] border border-[#E2E8F0] text-[15px] outline-none focus:border-[#378ADD] transition-colors"
            />
            <svg className="absolute left-3 top-3.5 text-[#94A3B8]" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          </div>
          <select
            value={sort}
            onChange={handleSortChange}
            className="py-3 px-4 rounded-[8px] border border-[#E2E8F0] bg-white text-[15px] text-[#1E293B] outline-none cursor-pointer focus:border-[#378ADD]"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>

        {/* ── CATEGORY BAR ── */}
        <CategoryBar categories={categories} selectedCategory={category} onSelectCategory={handleCategoryChange} />

        {/* ── COURSE GRID ── */}
        <CourseGrid courses={courses} loading={loading} isInitialLoad={isInitialLoad} />

        {/* ── INFINITE SCROLL SENTINEL ── */}
        {!isInitialLoad && (
          <div ref={observerTarget} className="py-10 text-center min-h-[80px] flex justify-center items-center">
            {loading && <div className="w-10 h-10 border-4 border-[rgba(133,183,235,0.3)] border-t-[#378ADD] rounded-full animate-spin"></div>}
            {!hasNext && courses.length > 0 && (
              <p className="text-[#718096] text-[15px]">— Bạn đã xem hết khóa học —</p>
            )}
          </div>
        )}
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-gradient-to-br from-[#021224] to-[#042C53] px-16 pt-14 pb-10 max-md:px-8 max-sm:px-6 max-sm:flex-col flex justify-between items-start max-sm:gap-8 border-t border-[rgba(133,183,235,0.1)] text-[#85B7EB]">
        <div className="flex flex-col gap-3 max-w-[320px] max-sm:max-w-full">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 bg-gradient-to-br from-[#378ADD] to-[#185FA5] rounded-[10px] flex items-center justify-center text-[13px] font-bold text-white">UTE</div>
            <div className="text-white text-[18px] font-bold">UTE Tech</div>
          </div>
          <div className="text-[12.5px] text-[#85B7EB] leading-[1.65] opacity-90">Nền tảng học lập trình của cộng đồng Đại học Công nghệ Kỹ thuật TP.HCM.</div>
          <div className="flex gap-3 mt-2">
            {["YT", "FB", "DC", "ZL"].map((icon) => (
              <div key={icon} className="w-9 h-9 rounded-[8px] bg-[rgba(12,68,124,0.5)] border border-[rgba(133,183,235,0.1)] flex items-center justify-center text-[12px] font-semibold text-[#85B7EB] cursor-pointer transition-all hover:bg-gradient-to-br hover:from-[#378ADD] hover:to-[#185FA5] hover:text-white hover:-translate-y-[3px]">{icon}</div>
            ))}
          </div>
          <div className="text-[11.5px] text-[#378ADD] mt-4 font-medium">© 2026 UTE Tech. All rights reserved.</div>
        </div>
        <div className="flex gap-16 max-sm:flex-wrap max-sm:gap-8">
          <div className="flex flex-col gap-3">
            <h4 className="text-white text-[13.5px] font-semibold uppercase tracking-[0.5px] mb-1">Khóa Học</h4>
            <Link to="/courses" className="text-[13px] text-[#85B7EB] no-underline hover:text-white transition-colors">Khóa học Zoom</Link>
            <Link to="/courses" className="text-[13px] text-[#85B7EB] no-underline hover:text-white transition-colors">Khóa học Video</Link>
            <a href="#blog" className="text-[13px] text-[#85B7EB] no-underline hover:text-white transition-colors">Blog</a>
            <a href="#tutorial" className="text-[13px] text-[#85B7EB] no-underline hover:text-white transition-colors">Tutorial</a>
          </div>
          <div className="flex flex-col gap-3">
            <h4 className="text-white text-[13.5px] font-semibold uppercase tracking-[0.5px] mb-1">Hỗ Trợ</h4>
            <a href="#about" className="text-[13px] text-[#85B7EB] no-underline hover:text-white transition-colors">Về chúng tôi</a>
            <a href="#policy" className="text-[13px] text-[#85B7EB] no-underline hover:text-white transition-colors">Chính sách</a>
            <a href="#support" className="text-[13px] text-[#85B7EB] no-underline hover:text-white transition-colors">Hỗ trợ</a>
            <a href="#contact" className="text-[13px] text-[#85B7EB] no-underline hover:text-white transition-colors">Liên hệ</a>
          </div>
        </div>
      </footer>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap');
      `}</style>
    </div>
  );
};

export default CoursesPage;