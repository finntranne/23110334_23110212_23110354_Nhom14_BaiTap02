import React, { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { fetchCourses } from "../services/courseAPI";
import CourseGrid from "../components/courses/CourseGrid";
import CategoryBar from "../components/courses/CategoryBar";
import { Navbar, Footer } from "../components/common";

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

  const observerTarget = useRef(null);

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
      <Navbar />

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
      <Footer />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap');
      `}</style>
    </div>
  );
};

export default CoursesPage;