import React, { useState, useEffect, useRef } from "react";
import { fetchCourses, fetchCategories } from "../services/courseAPI";
import CourseGrid from "../components/courses/CourseGrid";
import { Navbar, Footer } from "../components/common";

const SORTS = [
  { label: "Mới nhất", value: "newest" },
  { label: "Cũ nhất", value: "oldest" },
  { label: "Giá tăng dần", value: "price_asc" },
  { label: "Giá giảm dần", value: "price_desc" },
  { label: "Đánh giá cao", value: "rating_desc" },
  { label: "Phổ biến nhất", value: "popular" },
];

const CoursesPage = () => {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState(["Tất cả"]);
  const [loading, setLoading] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  
  // Filter states
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Tất cả");
  const [type, setType] = useState("Tất cả"); // "Tất cả" | "zoom" | "video"
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(true);
  const [totalCourses, setTotalCourses] = useState(0);

  // Temporary inputs for custom price
  const [tempMinPrice, setTempMinPrice] = useState("");
  const [tempMaxPrice, setTempMaxPrice] = useState("");

  // Mobile filters sidebar visibility
  const [isFilterExpandedMobile, setIsFilterExpandedMobile] = useState(false);

  const observerTarget = useRef(null);

  const handleSearchChange = (e) => { setSearch(e.target.value); setPage(1); };
  const handleSortChange = (e) => { setSort(e.target.value); setPage(1); };
  const handleCategoryChange = (newCat) => { setCategory(newCat); setPage(1); };
  const handleTypeChange = (newType) => { setType(newType); setPage(1); };
  const handleRatingChange = (newRating) => { setMinRating(newRating); setPage(1); };

  const handleApplyPrice = () => {
    setMinPrice(tempMinPrice);
    setMaxPrice(tempMaxPrice);
    setPage(1);
  };

  const handleQuickPrice = (min, max) => {
    setTempMinPrice(min);
    setTempMaxPrice(max);
    setMinPrice(min);
    setMaxPrice(max);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearch("");
    setCategory("Tất cả");
    setType("Tất cả");
    setMinPrice("");
    setMaxPrice("");
    setTempMinPrice("");
    setTempMaxPrice("");
    setMinRating("");
    setSort("newest");
    setPage(1);
  };

  // Load dynamic categories
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await fetchCategories();
        if (res.data && res.data.success && res.data.data) {
          const names = res.data.data.map(c => c.name);
          setCategories(["Tất cả", ...names]);
        }
      } catch (err) {
        console.error("Error loading categories:", err);
      }
    };
    loadCategories();
  }, []);

  // Fetch courses on filter change
  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      if (page === 1) setIsInitialLoad(true);
      setLoading(true);
      try {
        const res = await fetchCourses({
          search,
          category,
          type: type === "Tất cả" ? undefined : type,
          minPrice: minPrice === "" ? undefined : minPrice,
          maxPrice: maxPrice === "" ? undefined : maxPrice,
          minRating: minRating === "" ? undefined : minRating,
          sort,
          page,
          limit: 6 // fits 3-column layout nicely
        });
        if (!isMounted) return;
        if (res.data && res.data.success && res.data.data) {
          const { courses: newCourses, hasNext: nextFlag, total } = res.data.data;
          if (page === 1) {
            setCourses(newCourses);
          } else {
            setCourses((prev) => {
              const existingIds = new Set(prev.map((c) => c.id));
              return [...prev, ...newCourses.filter((c) => !existingIds.has(c.id))];
            });
          }
          setHasNext(nextFlag);
          setTotalCourses(total || 0);
        }
      } catch (err) {
        console.error("Error fetching courses:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
          setIsInitialLoad(false);
        }
      }
    };
    loadData();
    return () => { isMounted = false; };
  }, [search, category, type, minPrice, maxPrice, minRating, sort, page]);

  // Infinite Scroll Observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNext && !loading) {
          setPage((prev) => prev + 1);
        }
      },
      { threshold: 1.0 }
    );
    if (observerTarget.current) observer.observe(observerTarget.current);
    return () => {
      if (observerTarget.current) observer.unobserve(observerTarget.current);
    };
  }, [hasNext, loading]);

  return (
    <div className="font-[Be_Vietnam_Pro,sans-serif] bg-[#f8fafc] text-[#0f172a] w-full min-h-screen overflow-x-hidden">
      <Navbar />

      {/* HEADER */}
      <div className="pt-[120px] pb-10 px-8 bg-white border-b border-slate-200/60 text-center">
        <h1 className="text-[36px] text-slate-900 mb-3 font-extrabold tracking-tight">Khám Phá Khóa Học</h1>
        <p className="text-[16px] text-slate-500 max-w-[620px] mx-auto leading-relaxed">
          Nâng cao kỹ năng lập trình của bạn với các lộ trình đào tạo thực chiến và hệ thống chấm bài tự động chất lượng cao.
        </p>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* SIDEBAR FILTER PANEL */}
          <aside className={`w-full lg:w-[290px] shrink-0 bg-white rounded-2xl border border-slate-200 shadow-sm transition-all duration-300 ${
            isFilterExpandedMobile ? 'block' : 'max-lg:hidden'
          } lg:block lg:sticky lg:top-[96px] p-6 space-y-6 z-10`}>
            
            {/* Sidebar Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 flex items-center gap-2 text-base">
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" className="text-[#ff4f5a]"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>
                Bộ lọc nâng cao
              </h3>
              <button 
                onClick={handleResetFilters}
                className="text-[12px] font-bold text-[#ff4f5a] hover:text-[#ff7e86] transition-colors cursor-pointer border-none bg-transparent"
              >
                Xóa tất cả
              </button>
            </div>

            {/* Filter by Type */}
            <div className="space-y-3">
              <h4 className="font-bold text-slate-800 text-sm">Hình thức học</h4>
              <div className="flex flex-col gap-2.5">
                {[
                  { label: "Tất cả hình thức", value: "Tất cả" },
                  { label: "Khóa học Google Meet Live", value: "zoom" },
                  { label: "Khóa học Video (Tự học)", value: "video" }
                ].map((item) => (
                  <label key={item.value} className="flex items-center gap-2.5 text-[13.5px] font-medium text-slate-600 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="filterType"
                      checked={type === item.value}
                      onChange={() => handleTypeChange(item.value)}
                      className="w-4 h-4 text-[#ff4f5a] border-slate-300 focus:ring-[#ff4f5a] accent-[#ff4f5a]"
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </div>

            {/* Filter by Category */}
            <div className="space-y-3">
              <h4 className="font-bold text-slate-800 text-sm">Chủ đề lập trình</h4>
              <div className="flex flex-col gap-2.5 max-h-[220px] overflow-y-auto pr-1">
                {categories.map((cat) => (
                  <label key={cat} className="flex items-center gap-2.5 text-[13.5px] font-medium text-slate-600 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="filterCategory"
                      checked={category === cat}
                      onChange={() => handleCategoryChange(cat)}
                      className="w-4 h-4 text-[#ff4f5a] border-slate-300 focus:ring-[#ff4f5a] accent-[#ff4f5a]"
                    />
                    {cat}
                  </label>
                ))}
              </div>
            </div>

            {/* Filter by Price */}
            <div className="space-y-4">
              <h4 className="font-bold text-slate-800 text-sm">Học phí</h4>
              
              {/* Quick price options */}
              <div className="flex flex-col gap-2">
                {[
                  { label: "Tất cả mức giá", min: "", max: "" },
                  { label: "Khóa học Miễn phí", min: "", max: "0" },
                  { label: "Dưới 500.000đ", min: "", max: "500000" },
                  { label: "500.000đ - 2.000.000đ", min: "500000", max: "2000000" },
                  { label: "Trên 2.000.000đ", min: "2000000", max: "" }
                ].map((item, idx) => {
                  const isSelected = minPrice.toString() === item.min && maxPrice.toString() === item.max;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleQuickPrice(item.min, item.max)}
                      className={`text-left text-[13px] px-3.5 py-2.5 rounded-xl border text-slate-600 transition-all font-medium cursor-pointer ${
                        isSelected 
                          ? "bg-[#FFEAEB] text-[#ff4f5a] border-[#FFE2E4] font-semibold"
                          : "bg-slate-50 border-slate-100 hover:bg-slate-100/50 hover:border-slate-200"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Custom price input */}
              <div className="pt-2.5 space-y-2 border-t border-slate-100">
                <span className="text-[12px] font-bold text-slate-400 uppercase tracking-wider block">Khoảng học phí tùy chọn (đ)</span>
                <div className="flex gap-2 items-center">
                  <input
                    type="number"
                    placeholder="Từ"
                    value={tempMinPrice}
                    onChange={(e) => setTempMinPrice(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-[#ff4f5a] focus:border-[#ff4f5a] transition-all bg-slate-50/20"
                  />
                  <span className="text-slate-400 text-xs">—</span>
                  <input
                    type="number"
                    placeholder="Đến"
                    value={tempMaxPrice}
                    onChange={(e) => setTempMaxPrice(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-[#ff4f5a] focus:border-[#ff4f5a] transition-all bg-slate-50/20"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyPrice}
                  className="w-full py-2.5 bg-slate-900 text-white text-[12px] font-bold rounded-lg border-none hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Áp dụng
                </button>
              </div>
            </div>

            {/* Filter by Rating */}
            <div className="space-y-3">
              <h4 className="font-bold text-slate-800 text-sm">Đánh giá</h4>
              <div className="flex flex-col gap-2.5">
                {[
                  { label: "Tất cả đánh giá", value: "" },
                  { label: "Từ 4.5 sao trở lên", value: "4.5" },
                  { label: "Từ 4.0 sao trở lên", value: "4.0" },
                  { label: "Từ 3.5 sao trở lên", value: "3.5" }
                ].map((item) => (
                  <label key={item.value} className="flex items-center gap-2.5 text-[13.5px] font-medium text-slate-600 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="filterRating"
                      checked={minRating === item.value}
                      onChange={() => handleRatingChange(item.value)}
                      className="w-4 h-4 text-[#ff4f5a] border-slate-300 focus:ring-[#ff4f5a] accent-[#ff4f5a]"
                    />
                    {item.value ? (
                      <span className="flex items-center gap-1.5">
                        {item.value}
                        <span className="flex gap-[2px]">
                          {[...Array(5)].map((_, i) => (
                            <svg key={i} width="11" height="11" viewBox="0 0 24 24" fill={i < Math.floor(Number(item.value)) ? "#EF9F27" : "none"} stroke="#EF9F27" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
                          ))}
                        </span>
                        +
                      </span>
                    ) : (
                      item.label
                    )}
                  </label>
                ))}
              </div>
            </div>
          </aside>

          {/* MAIN RESULTS COLUMN */}
          <main className="flex-grow w-full space-y-6">
            
            {/* Top Search bar, Result Count, Sort, Mobile togglers */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
              
              {/* Search input inside main area */}
              <div className="relative w-full md:w-[320px]">
                <input
                  type="text"
                  placeholder="Tìm theo tên khoá học..."
                  value={search}
                  onChange={handleSearchChange}
                  className="w-full py-2.5 pl-10 pr-4 rounded-xl border border-slate-200 text-[14px] outline-none focus:ring-1 focus:ring-[#ff4f5a] focus:border-[#ff4f5a] transition-all bg-slate-50/50"
                />
                <svg className="absolute left-3 top-3.5 text-slate-400" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              </div>

              {/* Mobile Filter Toggle & Sort Select */}
              <div className="flex gap-3 items-center justify-between w-full md:w-auto">
                
                {/* Mobile expand button */}
                <button
                  type="button"
                  onClick={() => setIsFilterExpandedMobile(!isFilterExpandedMobile)}
                  className="lg:hidden flex items-center gap-1.5 px-4 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-700 text-[13.5px] font-bold cursor-pointer"
                >
                  <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>
                  {isFilterExpandedMobile ? 'Ẩn bộ lọc' : 'Hiện bộ lọc'}
                </button>

                {/* Courses count statistics */}
                <span className="text-slate-500 font-semibold text-[13.5px] hidden sm:inline">
                  Tìm thấy <strong className="text-slate-900 font-extrabold">{totalCourses}</strong> khóa học
                </span>

                {/* Sort selector */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-slate-400 text-xs font-bold uppercase tracking-wider hidden md:inline">Sắp xếp:</span>
                  <select
                    value={sort}
                    onChange={handleSortChange}
                    className="py-2.5 px-3 border border-slate-200 bg-white rounded-xl text-[13.5px] text-slate-700 outline-none cursor-pointer focus:border-[#ff4f5a] font-semibold"
                  >
                    {SORTS.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Grid of courses */}
            <div className="w-full">
              <CourseGrid courses={courses} loading={loading} isInitialLoad={isInitialLoad} />
            </div>

            {/* Infinite scroll sentinel */}
            {!isInitialLoad && (
              <div ref={observerTarget} className="py-10 text-center min-h-[80px] flex justify-center items-center">
                {loading && <div className="w-9 h-9 border-4 border-[#FFEAEB] border-t-[#ff4f5a] rounded-full animate-spin"></div>}
                {!hasNext && courses.length > 0 && (
                  <p className="text-slate-400 font-semibold text-[13.5px] tracking-wide">— Bạn đã xem hết khóa học —</p>
                )}
              </div>
            )}
          </main>

        </div>
      </div>

      <Footer />
    </div>
  );
};

export default CoursesPage;