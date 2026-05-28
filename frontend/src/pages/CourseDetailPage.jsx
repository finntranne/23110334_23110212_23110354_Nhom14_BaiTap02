// src/pages/CourseDetailPage.jsx
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, Link } from "react-router-dom";
import {
  Clock3,
  BookOpen,
  Users,
  Star,
  PlayCircle,
  CheckCircle2,
  CalendarDays,
  Award,
  CheckCircle,
  Lightbulb,
  ChevronDown,
} from "lucide-react";

import {
  fetchCourseDetail,
  fetchCourseSections,
} from "../redux/slices/courseSlice";

import { fetchLessonsBySectionId } from "../redux/slices/sectionSlice";
import { addToCartThunk } from "../redux/slices/cartSlice";
import toast from "react-hot-toast";

import { fetchReviewsByCourseId } from "../redux/slices/reviewSlice";

const CourseDetailPage = () => {
  const dispatch = useDispatch();
  const { id } = useParams();

  const {
    courseDetail,
    sections,
    loading: courseLoading,
  } = useSelector((state) => state.course);

  const { reviews, loading: reviewLoading } = useSelector(
    (state) => state.review,
  );

  const { lessonsBySection } = useSelector((state) => state.section);

  const [activeSectionId, setActiveSectionId] = useState(null);

  const [sectionData, setSectionData] = useState([]);

  useEffect(() => {
    dispatch(fetchCourseDetail(id));
    dispatch(fetchCourseSections(id));
    dispatch(fetchReviewsByCourseId(id));
  }, [dispatch, id]);

  useEffect(() => {
    setSectionData(sections || []);
  }, [sections]);

  const handleToggleSection = async (sectionId) => {
    if (activeSectionId === sectionId) {
      setActiveSectionId(null);
      return;
    }

    if (!lessonsBySection[sectionId]) {
      dispatch(fetchLessonsBySectionId(sectionId));
    }

    setActiveSectionId(sectionId);
  };

  const totalReviews = reviews.length;

  const averageRating =
    totalReviews > 0
      ? (
          reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews
        ).toFixed(1)
      : 0;

  // đếm số lượng từng sao
  const ratingCount = {
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  };

  reviews.forEach((review) => {
    ratingCount[review.rating]++;
  });

  const REVIEWS_PER_LOAD = 2;

  const [visibleCount, setVisibleCount] = useState(REVIEWS_PER_LOAD);

  const loadMoreRef = useRef(null);

  useEffect(() => {
    if (!loadMoreRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const firstEntry = entries[0];

        if (firstEntry.isIntersecting && visibleCount < reviews.length) {
          setVisibleCount((prev) =>
            Math.min(prev + REVIEWS_PER_LOAD, reviews.length),
          );
        }
      },
      {
        threshold: 0.5,
      },
    );

    observer.observe(loadMoreRef.current);

    return () => {
      observer.disconnect();
    };
  }, [visibleCount, reviews.length]);

  if (courseLoading || reviewLoading || !courseDetail) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="bg-slate-100 min-h-screen pb-10">
      {/* HERO */}
      <section className="bg-[#072B59] text-white">
        <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LEFT */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 text-sm text-slate-300 mb-4">
              <Link to="/" className="hover:text-white transition-colors flex items-center gap-1">
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M19 12H5"></path><polyline points="12 19 5 12 12 5"></polyline></svg>
                Quay về trang chủ
              </Link>
              <span>/</span>
              <span>Khóa học</span>
              <span>/</span>
              <span>Chi tiết</span>
            </div>

            <h1 className="text-4xl font-bold leading-tight mb-4">
              {courseDetail.title}
            </h1>

            <p className="text-slate-300 leading-7 mb-6">
              {courseDetail.description}
            </p>

            {/* INFO */}
            <div className="flex flex-wrap gap-6 text-sm mb-8">
              <div className="flex items-center gap-2">
                <Star size={18} className="text-yellow-400" />
                <span>4.9 đánh giá</span>
              </div>

              <div className="flex items-center gap-2">
                <Users size={18} />
                <span>500+ học viên</span>
              </div>

              <div className="flex items-center gap-2">
                <BookOpen size={18} />
                <span>40 bài học</span>
              </div>

              <div className="flex items-center gap-2">
                <Clock3 size={18} />
                <span>200 giờ</span>
              </div>
            </div>

            {/* TEACHER */}
            {/*<div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl p-5 flex items-center gap-4 max-w-md">
              <img
                src={
                  courseDetail.teacher?.avatar || "https://i.pravatar.cc/100"
                }
                alt=""
                className="w-16 h-16 rounded-full object-cover"
              />

              <div>
                <h3 className="font-semibold text-lg">
                  {courseDetail.teacher?.name}
                </h3>

                <p className="text-sm text-slate-300">
                  Giảng viên Fullstack Developer
                </p>
              </div>
            </div>
                */}
          </div>

          {/* RIGHT CARD */}
          <div>
            <div className="bg-white rounded-2xl overflow-hidden shadow-xl sticky top-5">
              <img
                src={
                  courseDetail.thumbnail
                    ? (courseDetail.thumbnail.startsWith("http") || courseDetail.thumbnail.startsWith("/")
                      ? courseDetail.thumbnail
                      : `/images/courses/${courseDetail.thumbnail}`)
                    : "https://picsum.photos/800/450"
                }
                alt=""
                className="w-full h-52 object-cover"
              />

              <div className="p-6">
                <div className="flex items-end gap-3 mb-5">
                  <h2 className="text-3xl font-bold text-blue-700">
                    {Number(courseDetail.price).toLocaleString("vi-VN")}đ
                  </h2>

                  <span className="text-slate-400 line-through">
                    16,000,000đ
                  </span>
                </div>

                <button className="w-full bg-blue-600 hover:bg-blue-700 transition-all text-white font-semibold py-3 rounded-xl mb-3">
                  Đăng ký ngay
                </button>

                <button 
                  onClick={() => {
                    dispatch(addToCartThunk(courseDetail.id))
                      .unwrap()
                      .then(() => toast.success("Đã thêm vào giỏ hàng"))
                      .catch((err) => toast.error(err || "Lỗi khi thêm vào giỏ hàng"));
                  }}
                  className="w-full border border-blue-600 text-blue-600 hover:bg-blue-50 transition-all font-semibold py-3 rounded-xl">
                  Thêm vào giỏ hàng
                </button>

                <div className="border-t mt-6 pt-6 space-y-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Khai giảng</span>
                    <span className="font-medium">24/12/2025</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Lịch học</span>
                    <span className="font-medium">T2 - T4 - T6</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Hình thức</span>
                    <span className="font-medium">Online</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Trình độ</span>
                    <span className="font-medium">Tất cả</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CONTENT */}
      <div className="max-w-7xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* LEFT */}
        <div className="lg:col-span-3 space-y-6">
          {/* COURSE INTRO */}
          <div className="bg-white rounded-2xl p-8 shadow-sm">
            <h2 className="text-3xl font-bold mb-6 text-slate-800">
              Tổng quan khóa học
            </h2>

            <div className="w-20 h-1 bg-blue-600 rounded-full mb-6"></div>

            <div
              className="prose max-w-none text-slate-700"
              dangerouslySetInnerHTML={{
                __html: courseDetail?.overview,
              }}
            />
          </div>

          {/* COURSE CONTENT */}
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">Nội dung khóa học</h2>

              <span className="text-slate-500">
                {sectionData?.length} chương
              </span>
            </div>

            <div className="space-y-4">
              {sectionData?.map((section, index) => {
                const isOpen = activeSectionId === section.id;

                return (
                  <div
                    key={section.id}
                    className="border rounded-xl overflow-hidden"
                  >
                    <div
                      onClick={() => handleToggleSection(section.id)}
                      className="bg-slate-50 px-5 py-4 flex items-center justify-between cursor-pointer"
                    >
                      <div>
                        <h3 className="font-semibold">
                          Chương {index + 1}: {section.title}
                        </h3>

                        <span className="text-sm text-slate-500">
                          {section.lessons?.length || 0} bài học
                        </span>
                      </div>

                      <ChevronDown
                        size={20}
                        className={`transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </div>

                    {isOpen && (
                      <div>
                        {lessonsBySection[section.id]?.map((lesson) => (
                          <div
                            key={lesson.id}
                            className="flex items-center justify-between px-5 py-4 border-t"
                          >
                            <div className="flex items-center gap-3">
                              <PlayCircle size={18} className="text-blue-600" />

                              <span>{lesson.title}</span>
                            </div>

                            <span className="text-sm text-slate-500">
                              {lesson.duration} phút
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h2 className="text-2xl font-bold mb-6">Mục tiêu khóa học</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {courseDetail?.objectives?.map((item) => (
                <div
                  key={item.id}
                  className="
                    bg-slate-50
                    border
                    border-slate-200
                    rounded-2xl
                    p-5
                    hover:border-blue-500
                    hover:shadow-md
                    transition-all
                "
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
                      <Award size={20} className="text-blue-600" />
                    </div>

                    <p className="text-slate-700 leading-7">{item.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h2 className="text-2xl font-bold mb-6">
              Kết quả đạt được sau khóa học
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {courseDetail?.outcomes?.map((item) => (
                <div
                  key={item.id}
                  className="
          bg-slate-50
          border
          border-slate-200
          rounded-2xl
          p-5
          hover:border-green-500
          hover:shadow-md
          transition-all
        "
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center shrink-0">
                      <CheckCircle size={20} className="text-green-600" />
                    </div>

                    <p className="text-slate-700 leading-7">{item.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h2 className="text-2xl font-bold mb-6">
              Đối tượng tham gia khóa học
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {courseDetail?.targets?.map((item) => (
                <div
                  key={item.id}
                  className="
          bg-slate-50
          border
          border-slate-200
          rounded-2xl
          p-5
          hover:border-purple-500
          hover:shadow-md
          transition-all
        "
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center shrink-0">
                      <Users size={20} className="text-purple-600" />
                    </div>

                    <p className="text-slate-700 leading-7">{item.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h2 className="text-2xl font-bold mb-6">
              Lý do bạn nên học khóa học này
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {courseDetail?.reasons?.map((item) => (
                <div
                  key={item.id}
                  className="
          bg-slate-50
          border
          border-slate-200
          rounded-2xl
          p-5
          hover:border-yellow-500
          hover:shadow-md
          transition-all
        "
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-yellow-100 flex items-center justify-center shrink-0">
                      <Lightbulb size={20} className="text-yellow-600" />
                    </div>

                    <p className="text-slate-700 leading-7">{item.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* REVIEW */}
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h2 className="text-2xl font-bold mb-6">Đánh giá học viên</h2>

            {/* Tổng quan đánh giá */}
            <div className="flex flex-col lg:flex-row gap-10">
              {/* Điểm trung bình */}
              <div className="lg:w-1/4">
                <h3 className="text-6xl font-bold text-blue-700">
                  {averageRating}
                </h3>

                {/* Sao trung bình */}
                <div className="flex mt-3">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star
                      key={index}
                      size={22}
                      className={`${
                        index < Math.round(averageRating)
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-slate-300"
                      }`}
                    />
                  ))}
                </div>

                <p className="text-slate-500 mt-3">{totalReviews} đánh giá</p>
              </div>

              {/* Thống kê số sao */}
              <div className="flex-1 space-y-4">
                {[5, 4, 3, 2, 1].map((star) => {
                  const percent =
                    totalReviews > 0
                      ? (ratingCount[star] / totalReviews) * 100
                      : 0;

                  return (
                    <div key={star} className="flex items-center gap-4">
                      {/* Số sao */}
                      <div className="flex items-center gap-1 w-12">
                        <span className="font-medium">{star}</span>

                        <Star
                          size={14}
                          className="fill-yellow-400 text-yellow-400"
                        />
                      </div>

                      {/* Thanh progress */}
                      <div className="flex-1 bg-slate-200 h-3 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-yellow-400 rounded-full transition-all duration-500"
                          style={{
                            width: `${percent}%`,
                          }}
                        ></div>
                      </div>

                      {/* Số lượng */}
                      <span className="text-sm text-slate-500 w-10 text-right">
                        {ratingCount[star]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Danh sách review */}
            <div className="mt-10 border-t pt-8">
              <h3 className="text-xl font-semibold mb-6">Tất cả đánh giá</h3>

              <div className="space-y-8">
                {reviews.length > 0 ? (
                  <>
                    {reviews.slice(0, visibleCount).map((review) => (
                      <div
                        key={review.id}
                        className="border-b border-slate-200 pb-6"
                      >
                        <div className="flex items-start gap-4">
                          {/* Avatar */}
                          {review.avatar ? (
                            <img
                              src={review.avatar}
                              alt=""
                              className="w-12 h-12 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold">
                              {review.fullName
                                ? review.fullName.charAt(0).toUpperCase()
                                : "U"}
                            </div>
                          )}

                          <div className="flex-1">
                            {/* Header */}
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                              <div>
                                <h4 className="font-semibold text-lg">
                                  {review.fullName || `User ${review.userId}`}
                                </h4>

                                <div className="flex items-center gap-1 mt-1">
                                  {Array.from({ length: 5 }).map((_, index) => (
                                    <Star
                                      key={index}
                                      size={16}
                                      className={`${
                                        index < review.rating
                                          ? "fill-yellow-400 text-yellow-400"
                                          : "text-slate-300"
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>

                              <span className="text-sm text-slate-500">
                                {new Date(review.createdAt).toLocaleDateString(
                                  "vi-VN",
                                )}
                              </span>
                            </div>

                            {/* Nội dung */}
                            <p className="text-slate-700 leading-relaxed mt-4">
                              {review.comment}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Trigger load thêm */}
                    {visibleCount < reviews.length && (
                      <div
                        ref={loadMoreRef}
                        className="flex justify-center py-6"
                      >
                        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-10 text-slate-500">
                    Chưa có đánh giá nào
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        <div className="space-y-6">
          {/* COUNTDOWN */}
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-lg mb-5">Ưu đãi kết thúc sau</h3>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-blue-50 rounded-xl py-4">
                <h4 className="text-2xl font-bold text-blue-700">02</h4>
                <p className="text-sm text-slate-500">Ngày</p>
              </div>

              <div className="bg-blue-50 rounded-xl py-4">
                <h4 className="text-2xl font-bold text-blue-700">14</h4>
                <p className="text-sm text-slate-500">Giờ</p>
              </div>

              <div className="bg-blue-50 rounded-xl py-4">
                <h4 className="text-2xl font-bold text-blue-700">37</h4>
                <p className="text-sm text-slate-500">Phút</p>
              </div>
            </div>
          </div>

          {/* SCHEDULE */}
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-lg mb-5">Lịch học chi tiết</h3>

            <div className="space-y-4">
              <div className="flex gap-3">
                <CalendarDays className="text-blue-600" />

                <div>
                  <p className="font-medium">Ngày khai giảng</p>
                  <p className="text-sm text-slate-500">24/12/2025</p>
                </div>
              </div>

              <div className="flex gap-3">
                <Clock3 className="text-blue-600" />

                <div>
                  <p className="font-medium">Giờ học</p>
                  <p className="text-sm text-slate-500">19:00 - 21:00</p>
                </div>
              </div>

              <div className="flex gap-3">
                <Users className="text-blue-600" />

                <div>
                  <p className="font-medium">Số lượng</p>
                  <p className="text-sm text-slate-500">30 học viên</p>
                </div>
              </div>
            </div>
          </div>

          {/* RELATED */}
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-lg mb-5">Khóa học liên quan</h3>

            <div className="space-y-4">
              {[1, 2, 3].map((item) => (
                <div key={item} className="flex gap-3 border-b pb-4">
                  <img
                    src="https://picsum.photos/200/200"
                    alt=""
                    className="w-20 h-20 rounded-xl object-cover"
                  />

                  <div>
                    <h4 className="font-medium line-clamp-2">
                      React NodeJS Fullstack
                    </h4>

                    <p className="text-blue-600 font-semibold mt-2">
                      3,500,000đ
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseDetailPage;
