// src/pages/CourseDetailPage.jsx
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, Link, useNavigate } from "react-router-dom";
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
  Loader2,
} from "lucide-react";

import {
  fetchCourseDetail,
  fetchCourseSections,
} from "../redux/slices/courseSlice";

import { fetchLessonsBySectionId } from "../redux/slices/sectionSlice";
import { addToCartThunk } from "../redux/slices/cartSlice";
import toast from "react-hot-toast";

import { fetchReviewsByCourseId, createReviewThunk, updateReviewThunk } from "../redux/slices/reviewSlice";
import { fetchCourses } from "../services/courseAPI";
import { getImageUrl, getFileUrl } from "../util/imageUrl";
import { Navbar } from "../components/common";

const parseCourseDetails = (course) => {
  let lessonCount = course?.lessonCount || 0;
  if (course?.description && course.description.includes("bài")) {
    const match = course.description.match(/(\d+)\s*bài/);
    if (match) lessonCount = match[1];
  }

  let startDate = "Linh hoạt";
  if (course?.startDate) {
    startDate = new Date(course.startDate).toLocaleDateString("vi-VN");
  } else if (course?.description && course.description.includes("Khai giảng")) {
    const match = course.description.match(/Khai giảng\s*([\d/]+)/);
    if (match) startDate = match[1];
  }

  let scheduleDays = "Linh hoạt (Video)";
  if (course?.schedule) {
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
  } else if (course?.description && course.description.includes("Lịch học")) {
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
  if (course?.schedule && course.schedule.includes("·")) {
    classHours = course.schedule.split("·")[1]?.trim() || "Tự học";
  } else if (course?.description && course.description.includes("·")) {
    const parts = course.description.split("·");
    const lastPart = parts[parts.length - 1]?.trim() || "";
    if (lastPart.includes("h")) {
      classHours = lastPart.replace(/\.$/, "").trim();
    }
  }

  return { lessonCount, startDate, scheduleDays, classHours };
};

const getYoutubeEmbedUrl = (url) => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) {
    return `https://www.youtube.com/embed/${match[2]}`;
  }
  return null;
};

const CourseDetailPage = () => {
  const [previewLesson, setPreviewLesson] = useState(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const dispatch = useDispatch();
  const { slug } = useParams();
  const navigate = useNavigate();
  const previewVideoRef = useRef(null);

  // Reset video loading state when preview lesson changes
  useEffect(() => {
    setVideoLoading(false);
  }, [previewLesson]);

  const handleVideoLoadStart = () => setVideoLoading(true);
  const handleVideoWaiting = () => setVideoLoading(true);
  const handleVideoPlaying = () => setVideoLoading(false);
  const handleVideoCanPlay = () => setVideoLoading(false);
  const handleVideoSeeking = () => setVideoLoading(true);
  const handleVideoSeeked = () => setVideoLoading(false);
  const handleVideoError = () => setVideoLoading(false);


  // Handle HLS Streaming (.m3u8) dynamically using hls.js in preview modal
  useEffect(() => {
    if (!previewLesson || !previewLesson.videoUrl) return;
    const video = previewVideoRef.current;
    if (!video) return;

    const isHlsUrl = previewLesson.videoUrl.includes(".m3u8");
    const resolvedVideoUrl = getFileUrl(previewLesson.videoUrl);
    let scriptElement = null;
    let handleScriptLoad = null;
    const videoElement = video; // Closure reference for cleanup

    if (isHlsUrl) {
      if (window.Hls) {
        initHls(window.Hls, videoElement, resolvedVideoUrl);
      } else {
        const scriptId = "hls-js-script";
        let script = document.getElementById(scriptId);
        if (!script) {
          script = document.createElement("script");
          script.id = scriptId;
          script.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.8/dist/hls.min.js";
          document.head.appendChild(script);
        }
        scriptElement = script;

        handleScriptLoad = () => {
          if (window.Hls && videoElement) {
            initHls(window.Hls, videoElement, resolvedVideoUrl);
          }
        };
        script.addEventListener("load", handleScriptLoad);
      }
    } else {
      if (videoElement.hlsInstance) {
        videoElement.hlsInstance.destroy();
        videoElement.hlsInstance = null;
      }
    }

    return () => {
      if (scriptElement && handleScriptLoad) {
        scriptElement.removeEventListener("load", handleScriptLoad);
      }
      if (videoElement && videoElement.hlsInstance) {
        videoElement.hlsInstance.destroy();
        videoElement.hlsInstance = null;
      }
    };
  }, [previewLesson]);

  const initHls = (HlsClass, videoElement, url) => {
    if (videoElement.hlsInstance) {
      videoElement.hlsInstance.destroy();
    }

    if (HlsClass.isSupported()) {
      const hls = new HlsClass({
        maxStartFrameKeepLimit: 3,
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 60
      });
      hls.loadSource(url);
      hls.attachMedia(videoElement);
      videoElement.hlsInstance = hls;

      hls.on(HlsClass.Events.MANIFEST_PARSED, () => {
        videoElement.play().catch(() => { });
      });

      hls.on(HlsClass.Events.ERROR, function (event, data) {
        if (data.fatal) {
          switch (data.type) {
            case HlsClass.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case HlsClass.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              hls.destroy();
              break;
          }
        }
      });
    } else if (videoElement.canPlayType("application/vnd.apple.mpegurl")) {
      videoElement.src = url;
    }
  };


  const {
    courseDetail,
    sections,
    loading: courseLoading,
  } = useSelector((state) => state.course);

  const { reviews, loading: reviewLoading } = useSelector(
    (state) => state.review,
  );

  const { user, isAuthenticated } = useSelector((state) => state.auth || {});

  const { lessonsBySection } = useSelector((state) => state.section);

  const [activeSectionId, setActiveSectionId] = useState(null);
  const [sectionData, setSectionData] = useState([]);
  const [relatedCourses, setRelatedCourses] = useState([]);

  // States for course review
  const [reviewRating, setReviewRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [isEditingReview, setIsEditingReview] = useState(false);
  const [editRating, setEditRating] = useState(0);
  const [editHoverRating, setEditHoverRating] = useState(0);
  const [editComment, setEditComment] = useState("");

  const { lessonCount, startDate, scheduleDays, classHours } = parseCourseDetails(courseDetail);

  useEffect(() => {
    dispatch(fetchCourseDetail(slug));
    dispatch(fetchCourseSections(slug));
    dispatch(fetchReviewsByCourseId(slug));
  }, [dispatch, slug]);

  useEffect(() => {
    setSectionData(sections || []);
  }, [sections]);

  useEffect(() => {
    if (courseDetail) {
      const loadRelated = async () => {
        try {
          const res = await fetchCourses({ limit: 20 });
          if (res.data?.success && res.data?.data?.courses) {
            const allCourses = res.data.data.courses;
            const currentTags = courseDetail.tags || [];

            const filtered = allCourses.filter(c => {
              if (c.id === courseDetail.id) return false;

              const sameCat = c.category && courseDetail.category && c.category.toLowerCase() === courseDetail.category.toLowerCase();
              if (sameCat) return true;

              const sharedTags = (c.tags || []).filter(t => currentTags.includes(t));
              return sharedTags.length > 0;
            });

            setRelatedCourses(filtered.slice(0, 3));
          }
        } catch (err) {
          console.error("Error fetching related courses:", err);
        }
      };
      loadRelated();
    }
  }, [courseDetail]);

  const handleToggleSection = (sectionId, preloadedLessons) => {
    if (activeSectionId === sectionId) {
      setActiveSectionId(null);
      return;
    }

    if (!lessonsBySection[sectionId] && (!preloadedLessons || preloadedLessons.length === 0)) {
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

  // Find user's existing review (if any)
  const userReview = reviews.find((r) => {
    const rUserId = r.userId?.toString() || r.User?.id?.toString() || r.User?._id?.toString();
    const currentUserId = user?.id?.toString() || user?._id?.toString();
    return rUserId && currentUserId && rUserId === currentUserId;
  });

  // Exclude user's review from main list to avoid duplication
  const filteredReviews = userReview
    ? reviews.filter((r) => r.id !== userReview.id)
    : reviews;

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (user?.isBanned) {
      toast.error("Tài khoản của bạn đã bị khóa, không thể đánh giá khóa học!");
      return;
    }
    if (reviewRating < 1 || reviewRating > 5) {
      toast.error("Vui lòng chọn số sao từ 1 đến 5");
      return;
    }
    if (reviewComment.trim().length < 10) {
      toast.error("Nhận xét phải có ít nhất 10 ký tự");
      return;
    }

    setSubmittingReview(true);
    try {
      const courseId = courseDetail.id || courseDetail._id;
      await dispatch(
        createReviewThunk({
          courseId,
          rating: reviewRating,
          comment: reviewComment,
        })
      ).unwrap();
      toast.success("Cảm ơn bạn đã gửi đánh giá!");
      setReviewRating(0);
      setReviewComment("");
    } catch (err) {
      toast.error(err || "Lỗi khi gửi đánh giá");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleUpdateReview = async (e) => {
    e.preventDefault();
    if (user?.isBanned) {
      toast.error("Tài khoản của bạn đã bị khóa, không thể cập nhật đánh giá!");
      return;
    }
    if (editRating < 1 || editRating > 5) {
      toast.error("Vui lòng chọn số sao từ 1 đến 5");
      return;
    }
    if (editComment.trim().length < 10) {
      toast.error("Nhận xét phải có ít nhất 10 ký tự");
      return;
    }

    setSubmittingReview(true);
    try {
      const courseId = courseDetail.id || courseDetail._id;
      const reviewId = userReview.id || userReview._id;
      await dispatch(
        updateReviewThunk({
          courseId,
          reviewId,
          rating: editRating,
          comment: editComment,
        })
      ).unwrap();
      toast.success("Đánh giá đã được cập nhật!");
      setIsEditingReview(false);
    } catch (err) {
      toast.error(err || "Lỗi khi cập nhật đánh giá");
    } finally {
      setSubmittingReview(false);
    }
  };

  const REVIEWS_PER_LOAD = 10;

  const [visibleCount, setVisibleCount] = useState(REVIEWS_PER_LOAD);

  const loadMoreRef = useRef(null);

  useEffect(() => {
    if (!loadMoreRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const firstEntry = entries[0];

        if (firstEntry.isIntersecting && visibleCount < filteredReviews.length) {
          setVisibleCount((prev) =>
            Math.min(prev + REVIEWS_PER_LOAD, filteredReviews.length),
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
  }, [visibleCount, filteredReviews.length]);

  if (courseLoading || reviewLoading || !courseDetail) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="bg-slate-100 min-h-screen pb-10">
      <Navbar />
      {/* HERO */}
      <section className="bg-[#0f172a] text-white">
        <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LEFT */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 text-sm text-slate-300 mb-4">
              <Link to="/" className="hover:text-white transition-colors flex items-center gap-1">
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M19 12H5"></path><polyline points="12 19 5 12 12 5"></polyline></svg>
                Quay về trang chủ
              </Link>
              <span>/</span>
              <Link
                to="/courses"
                className="hover:text-white transition-colors"
              >
                Khóa học
              </Link>
              <span>/</span>
              <span className="hover:text-white transition-colors">
                {courseDetail?.title}
              </span>
            </div>

            <h1 className="text-4xl font-bold leading-tight mb-4">
              {courseDetail.title}
            </h1>

            <div
              className="prose prose-invert max-w-none"
              dangerouslySetInnerHTML={{
                __html: courseDetail.description
              }}
            />

            {/* INFO */}
            <div className="flex flex-wrap gap-6 text-sm mb-8">
              <div className="flex items-center gap-2">
                <Star size={18} className="text-yellow-400 fill-yellow-400" />
                <span>
                  {courseDetail.reviewCount > 0 ? courseDetail.rating : 0} ★ ({courseDetail.reviewCount || 0} đánh giá)
                </span>
              </div>

              <div className="flex items-center gap-2">
                <BookOpen size={18} />
                <span>{lessonCount || courseDetail.lessonCount || 0} bài học</span>
              </div>

              <div className="flex items-center gap-2">
                <Clock3 size={18} />
                <span>Hình thức: {courseDetail.type === 'zoom' ? 'Google Meet Live' : 'Video tự học'}</span>
              </div>
            </div>


          </div>



          {/* RIGHT CARD */}
          <div>
            <div className="bg-white rounded-2xl overflow-hidden shadow-xl sticky top-5 text-slate-800">
              <img
                src={
                  getImageUrl(courseDetail.thumbnail)
                }
                alt={courseDetail.title}
                className="w-full h-52 object-cover"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = "https://picsum.photos/400/250";
                }}
              />

              <div className="p-6">
                <div className="flex items-end gap-3 mb-5">
                  <h2 className="text-3xl font-bold text-blue-700">
                    {Number(courseDetail.price || 0).toLocaleString("vi-VN")}đ
                  </h2>

                  {courseDetail.discountPercent > 0 && courseDetail.originalPrice > courseDetail.price && (
                    <span className="text-slate-400 line-through text-sm">
                      {Number(courseDetail.originalPrice).toLocaleString("vi-VN")}đ
                    </span>
                  )}
                </div>

                {courseDetail.isEnrolled ? (
                  <Link
                    to={`/learn/${courseDetail.id || courseDetail._id}`}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 transition-all text-white font-semibold py-3 rounded-xl mb-3 flex items-center justify-center gap-2 no-underline"
                  >
                    <PlayCircle size={18} />
                    Vào học ngay
                  </Link>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        if (user?.isBanned) {
                          toast.error("Tài khoản của bạn đã bị khóa vui lòng liên hệ quản trị viên để hỗ trợ");
                          return;
                        }
                        dispatch(addToCartThunk(courseDetail.id || courseDetail._id))
                          .unwrap()
                          .then(() => {
                            toast.success("Đang chuyển hướng...");
                            navigate("/cart");
                          })
                          .catch((err) => toast.error(err || "Lỗi khi đăng ký"));
                      }}
                      className="w-full bg-blue-600 hover:bg-blue-700 transition-all text-white font-semibold py-3 rounded-xl mb-3">
                      Đăng ký ngay
                    </button>

                    <button
                      onClick={() => {
                        if (user?.isBanned) {
                          toast.error("Tài khoản của bạn đã bị khóa vui lòng liên hệ quản trị viên để hỗ trợ");
                          return;
                        }
                        dispatch(addToCartThunk(courseDetail.id || courseDetail._id))
                          .unwrap()
                          .then(() => toast.success("Đã thêm vào giỏ hàng"))
                          .catch((err) => toast.error(err || "Lỗi khi thêm vào giỏ hàng"));
                      }}
                      className="w-full border border-blue-600 text-blue-600 hover:bg-blue-50 transition-all font-semibold py-3 rounded-xl">
                      Thêm vào giỏ hàng
                    </button>
                  </>
                )}

                <div className="border-t mt-6 pt-6 space-y-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Khai giảng</span>
                    <span className="font-medium">{startDate}</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Lịch học</span>
                    <span className="font-medium">{scheduleDays}</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Giờ học</span>
                    <span className="font-medium">{classHours}</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Hình thức</span>
                    <span className="font-medium">{courseDetail.type === 'zoom' ? 'Google Meet Live' : 'Video tự học'}</span>
                  </div>

                  {courseDetail.category && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Danh mục</span>
                      <span className="font-medium">{courseDetail.category}</span>
                    </div>
                  )}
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
                      onClick={() => handleToggleSection(section.id, section.lessons)}
                      className="bg-slate-50 px-5 py-4 flex items-center justify-between cursor-pointer"
                    >
                      <div>
                        <h3 className="font-semibold">
                          Chương {index + 1}: {section.title}
                        </h3>

                        <span className="text-sm text-slate-500">
                          {section.lessonCount !== undefined ? section.lessonCount : ((lessonsBySection[section.id] || section.lessons)?.length || 0)} bài học
                        </span>
                      </div>

                      <ChevronDown
                        size={20}
                        className={`transition-transform ${isOpen ? "rotate-180" : ""
                          }`}
                      />
                    </div>

                    {isOpen && (
                      <div>
                        {(lessonsBySection[section.id] || section.lessons || []).map((lesson) => {
                          const isEnrolled = courseDetail.isEnrolled;
                          return (
                            <div
                              key={lesson.id}
                              onClick={() => {
                                if (isEnrolled) {
                                  navigate(`/learn/${courseDetail.id || courseDetail._id}?lessonId=${lesson.id}`);
                                }
                              }}
                              className={`flex items-center justify-between px-5 py-4 border-t hover:bg-slate-50 transition-colors ${isEnrolled ? "cursor-pointer hover:bg-blue-50/20" : ""
                                }`}
                            >
                              <div className="flex items-center gap-3">
                                <PlayCircle size={18} className="text-blue-600" />

                                <span className={`font-medium text-slate-700 ${isEnrolled ? "text-blue-650 font-semibold hover:underline" : ""}`}>{lesson.title}</span>

                                {lesson.isPreview && (
                                  <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 uppercase tracking-wide shrink-0">Học thử</span>
                                )}
                              </div>

                              <div className="flex items-center gap-4">
                                {lesson.isPreview && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setPreviewLesson(lesson);
                                    }}
                                    className="text-xs font-bold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-all active:scale-95 shadow-sm"
                                  >
                                    Xem thử
                                  </button>
                                )}
                                <span className="text-sm text-slate-500">
                                  {(lesson.type === "video" || lesson.lessonType === "video") ? (
                                    "Video bài giảng"
                                  ) : (lesson.type === "quiz" || lesson.lessonType === "quiz") ? (
                                    "Bài tập trắc nghiệm"
                                  ) : (
                                    "Tài liệu học tập"
                                  )}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                        {(!(lessonsBySection[section.id] || section.lessons) || (lessonsBySection[section.id] || section.lessons).length === 0) && (
                          <div className="px-5 py-4 border-t text-sm text-slate-400">
                            Chưa có bài học trong chương này.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* COURSE SATELLITES */}
          {courseDetail?.objectives && courseDetail.objectives.length > 0 && (
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <h2 className="text-2xl font-bold mb-6">Mục tiêu khóa học</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {courseDetail.objectives.map((item) => (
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
          )}

          {courseDetail?.outcomes && courseDetail.outcomes.length > 0 && (
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <h2 className="text-2xl font-bold mb-6">
                Kết quả đạt được sau khóa học
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {courseDetail.outcomes.map((item) => (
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
          )}

          {courseDetail?.targets && courseDetail.targets.length > 0 && (
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <h2 className="text-2xl font-bold mb-6">
                Đối tượng tham gia khóa học
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {courseDetail.targets.map((item) => (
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
          )}

          {courseDetail?.reasons && courseDetail.reasons.length > 0 && (
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <h2 className="text-2xl font-bold mb-6">
                Lý do bạn nên học khóa học này
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {courseDetail.reasons.map((item) => (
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
          )}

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
                      className={`${index < Math.round(averageRating)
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

            {/* Viết đánh giá mới hoặc hiển thị đánh giá cũ */}
            {courseDetail.isEnrolled && isAuthenticated && (
              <div className="mt-8 pt-8 border-t">
                {userReview ? (
                  isEditingReview ? (
                    <form onSubmit={handleUpdateReview} className="bg-slate-50 border border-slate-200/60 rounded-2xl p-6">
                      <h4 className="font-bold text-lg text-slate-800 mb-2">
                        Chỉnh sửa đánh giá của bạn
                      </h4>
                      <p className="text-sm text-slate-500 mb-4">
                        Cập nhật nhận xét hoặc số sao đánh giá của bạn cho khóa học này.
                      </p>

                      {/* Chọn sao */}
                      <div className="mb-5">
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Điểm số đánh giá <span className="text-red-550">*</span>
                        </label>
                        <div className="flex items-center gap-2">
                          {Array.from({ length: 5 }).map((_, index) => {
                            const starValue = index + 1;
                            return (
                              <button
                                key={index}
                                type="button"
                                onClick={() => setEditRating(starValue)}
                                onMouseEnter={() => setEditHoverRating(starValue)}
                                onMouseLeave={() => setEditHoverRating(0)}
                                className="focus:outline-none transition-all active:scale-90"
                              >
                                <Star
                                  size={32}
                                  className={`transition-colors duration-150 ${starValue <= (editHoverRating || editRating)
                                    ? "fill-yellow-400 text-yellow-400"
                                    : "text-slate-300"
                                    }`}
                                />
                              </button>
                            );
                          })}
                          {editRating > 0 && (
                            <span className="text-sm font-semibold text-slate-600 ml-2">
                              {editRating === 5 && "Cực kỳ hài lòng (5/5)"}
                              {editRating === 4 && "Rất tốt (4/5)"}
                              {editRating === 3 && "Bình thường (3/5)"}
                              {editRating === 2 && "Chưa hài lòng (2/5)"}
                              {editRating === 1 && "Tệ (1/5)"}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Bình luận */}
                      <div className="mb-5">
                        <label htmlFor="edit-review-comment" className="block text-sm font-medium text-slate-700 mb-2">
                          Nhận xét chi tiết <span className="text-red-555">*</span>
                        </label>
                        <textarea
                          id="edit-review-comment"
                          rows="4"
                          value={editComment}
                          onChange={(e) => setEditComment(e.target.value)}
                          placeholder="Hãy chia sẻ những điều bạn thích hoặc mong muốn khóa học cải thiện (tối thiểu 10 ký tự)..."
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none text-slate-800"
                          maxLength="1000"
                        />
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-xs text-slate-400">
                            {editComment.trim().length < 10 ? (
                              <span className="text-amber-600">Cần thêm {10 - editComment.trim().length} ký tự</span>
                            ) : (
                              <span className="text-emerald-600">Độ dài hợp lệ</span>
                            )}
                          </span>
                          <span className="text-xs text-slate-400">
                            {editComment.length}/1000
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="submit"
                          disabled={submittingReview}
                          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-5 rounded-xl transition-all shadow-md active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                          {submittingReview ? (
                            <>
                              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                              <span>Đang cập nhật...</span>
                            </>
                          ) : (
                            <span>Cập nhật đánh giá</span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingReview(false)}
                          className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold py-2.5 px-5 rounded-xl transition-all active:scale-[0.98]"
                        >
                          Hủy
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="bg-blue-50/30 border border-blue-100/70 rounded-2xl p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="font-bold text-lg text-blue-900 flex items-center gap-2">
                          <CheckCircle2 className="text-emerald-600 w-5 h-5" />
                          Đánh giá của bạn
                        </h4>
                        <span className="text-xs text-slate-500 bg-white border border-slate-200 px-3 py-1 rounded-full shadow-sm">
                          Đã gửi vào {new Date(userReview.createdAt).toLocaleDateString("vi-VN")}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 mb-3">
                        {Array.from({ length: 5 }).map((_, index) => (
                          <Star
                            key={index}
                            size={18}
                            className={`${index < userReview.rating
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-slate-200"
                              }`}
                          />
                        ))}
                      </div>
                      <p className="text-slate-700 italic bg-white p-4 rounded-xl border border-slate-100 shadow-sm leading-relaxed">
                        "{userReview.comment}"
                      </p>
                      <button
                        onClick={() => {
                          setEditRating(userReview.rating);
                          setEditComment(userReview.comment);
                          setIsEditingReview(true);
                        }}
                        className="mt-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-all shadow-sm active:scale-95"
                      >
                        Chỉnh sửa đánh giá
                      </button>
                    </div>
                  )
                ) : (
                  <form onSubmit={handleSubmitReview} className="bg-slate-50 border border-slate-200/60 rounded-2xl p-6">
                    <h4 className="font-bold text-lg text-slate-800 mb-2">
                      Viết đánh giá của bạn
                    </h4>
                    <p className="text-sm text-slate-500 mb-4">
                      Chia sẻ trải nghiệm học tập của bạn để giúp những học viên khác lựa chọn khóa học tốt hơn.
                    </p>

                    {/* Chọn sao */}
                    <div className="mb-5">
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Điểm số đánh giá <span className="text-red-550">*</span>
                      </label>
                      <div className="flex items-center gap-2">
                        {Array.from({ length: 5 }).map((_, index) => {
                          const starValue = index + 1;
                          return (
                            <button
                              key={index}
                              type="button"
                              onClick={() => setReviewRating(starValue)}
                              onMouseEnter={() => setHoverRating(starValue)}
                              onMouseLeave={() => setHoverRating(0)}
                              className="focus:outline-none transition-all active:scale-90"
                            >
                              <Star
                                size={32}
                                className={`transition-colors duration-150 ${starValue <= (hoverRating || reviewRating)
                                  ? "fill-yellow-400 text-yellow-400"
                                  : "text-slate-300"
                                  }`}
                              />
                            </button>
                          );
                        })}
                        {reviewRating > 0 && (
                          <span className="text-sm font-semibold text-slate-600 ml-2">
                            {reviewRating === 5 && "Cực kỳ hài lòng (5/5)"}
                            {reviewRating === 4 && "Rất tốt (4/5)"}
                            {reviewRating === 3 && "Bình thường (3/5)"}
                            {reviewRating === 2 && "Chưa hài lòng (2/5)"}
                            {reviewRating === 1 && "Tệ (1/5)"}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bình luận */}
                    <div className="mb-5">
                      <label htmlFor="review-comment" className="block text-sm font-medium text-slate-700 mb-2">
                        Nhận xét chi tiết <span className="text-red-555">*</span>
                      </label>
                      <textarea
                        id="review-comment"
                        rows="4"
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Hãy chia sẻ những điều bạn thích hoặc mong muốn khóa học cải thiện (tối thiểu 10 ký tự)..."
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none text-slate-800"
                        maxLength="1000"
                      />
                      <div className="flex justify-between items-center mt-1">
                        <span className="text-xs text-slate-400">
                          {reviewComment.trim().length < 10 ? (
                            <span className="text-amber-600">Cần thêm {10 - reviewComment.trim().length} ký tự</span>
                          ) : (
                            <span className="text-emerald-600">Độ dài hợp lệ</span>
                          )}
                        </span>
                        <span className="text-xs text-slate-400">
                          {reviewComment.length}/1000
                        </span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submittingReview || reviewRating === 0 || reviewComment.trim().length < 10}
                      className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-350 disabled:cursor-not-allowed text-white font-semibold px-6 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 active:scale-98 shadow-sm cursor-pointer"
                    >
                      {submittingReview ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Đang gửi...
                        </>
                      ) : (
                        "Gửi đánh giá"
                      )}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Danh sách review */}
            <div className="mt-10 border-t pt-8">
              <h3 className="text-xl font-semibold mb-6">Tất cả đánh giá</h3>

              <div className="space-y-8">
                {filteredReviews.length > 0 ? (
                  <>
                    {filteredReviews.slice(0, visibleCount).map((review) => (
                      <div
                        key={review.id}
                        className="border-b border-slate-200 pb-6"
                      >
                        <div className="flex items-start gap-4">
                          {/* Avatar */}
                          {review.User?.profile_image ? (
                            <img
                              src={review.User.profile_image}
                              alt=""
                              className="w-12 h-12 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold">
                              {review.User?.full_name
                                ? review.User.full_name.charAt(0).toUpperCase()
                                : "U"}
                            </div>
                          )}

                          <div className="flex-1">
                            {/* Header */}
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                              <div>
                                <h4 className="font-semibold text-lg">
                                  {review.User?.full_name || `User ${review.userId}`}
                                </h4>

                                <div className="flex items-center gap-1 mt-1">
                                  {Array.from({ length: 5 }).map((_, index) => (
                                    <Star
                                      key={index}
                                      size={16}
                                      className={`${index < review.rating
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
                    {visibleCount < filteredReviews.length && (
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
          {/* RELATED */}
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <h3 className="font-bold text-lg mb-5">Khóa học liên quan</h3>

            <div className="space-y-4">
              {relatedCourses.map((course) => (
                <Link
                  key={course.id}
                  to={`/course/${course.slug || course.id}`}
                  className="flex gap-3 border-b pb-4 hover:bg-slate-50 transition-colors duration-200 no-underline text-inherit"
                >
                  <img
                    src={getImageUrl(course.thumbnail)}
                    alt={course.title}
                    className="w-20 h-20 rounded-xl object-cover shrink-0"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = "https://picsum.photos/200/200";
                    }}
                  />

                  <div>
                    <h4 className="font-medium line-clamp-2 text-sm text-slate-800 hover:text-blue-600 transition-colors">
                      {course.title}
                    </h4>

                    <p className="text-blue-600 font-semibold mt-2 text-sm">
                      {Number(course.price || 0).toLocaleString("vi-VN")}đ
                    </p>
                  </div>
                </Link>
              ))}
              {relatedCourses.length === 0 && (
                <p className="text-sm text-slate-500 text-center py-4">Không có khóa học liên quan</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* PREVIEW VIDEO MODAL */}
      {previewLesson && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-slate-900 text-white rounded-3xl overflow-hidden max-w-3xl w-full shadow-2xl relative border border-slate-800 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setPreviewLesson(null)}
              className="absolute top-4 right-4 bg-slate-800/80 hover:bg-slate-700 text-white p-1.5 rounded-full transition-all z-10"
            >
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"></path></svg>
            </button>

            <div className="p-4 bg-slate-950 font-bold border-b border-slate-800 flex items-center">
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 uppercase tracking-wider mr-3 shrink-0">Học thử</span>
              <span className="text-slate-100 line-clamp-1">{previewLesson.title}</span>
            </div>

            <div className="aspect-video w-full bg-black relative">
              {videoLoading && previewLesson && previewLesson.videoUrl && !getYoutubeEmbedUrl(previewLesson.videoUrl) && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 backdrop-blur-[4px] z-25 transition-all duration-300">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
                    <p className="text-xs text-slate-400 font-medium tracking-wide">Đang tải luồng video...</p>
                  </div>
                </div>
              )}
              {(() => {
                const embedUrl = getYoutubeEmbedUrl(previewLesson.videoUrl);
                if (embedUrl) {
                  return (
                    <iframe
                      className="w-full h-full"
                      src={embedUrl}
                      title={previewLesson.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    ></iframe>
                  );
                } else if (previewLesson.videoUrl) {
                  if (courseDetail.type === 'zoom') {
                    return (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-4 bg-slate-950">
                        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-450">
                          <span className="text-3xl">🟢</span>
                        </div>
                        <h4 className="text-lg font-bold text-white font-sans">Lớp học Google Meet trực tuyến</h4>
                        <p className="text-slate-450 text-xs max-w-sm font-medium">
                          Đây là buổi học trực tuyến qua Google Meet. Vui lòng đăng ký khóa học để nhận liên kết tham gia phòng học trực tiếp cùng giảng viên!
                        </p>
                      </div>
                    );
                  }
                  return (
                    <video
                      ref={previewVideoRef}
                      id="preview-video-player"
                      src={previewLesson.videoUrl.includes(".m3u8") ? undefined : getFileUrl(previewLesson.videoUrl)}
                      controls
                      autoPlay
                      preload="auto"
                      onLoadStart={handleVideoLoadStart}
                      onWaiting={handleVideoWaiting}
                      onPlaying={handleVideoPlaying}
                      onCanPlay={handleVideoCanPlay}
                      onSeeking={handleVideoSeeking}
                      onSeeked={handleVideoSeeked}
                      onError={handleVideoError}
                      className="w-full h-full"
                    ></video>
                  );
                } else {
                  return (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">Không tìm thấy video bài học.</div>
                  );
                }
              })()}
            </div>

            <div className="p-6">
              <h4 className="font-bold text-lg mb-2 text-slate-100">Chi tiết bài học</h4>
              <p className="text-slate-300 text-sm leading-relaxed">{previewLesson.content || "Không có nội dung mô tả chi tiết."}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CourseDetailPage;
