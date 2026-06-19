import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { 
  PlayCircle, CheckCircle2, ChevronDown, ChevronRight, ChevronLeft, Lock, 
  ArrowLeft, FileText, CheckSquare, Square, Award, Loader2, Sparkles
} from "lucide-react";
import api from "../services/api";
import toast from "react-hot-toast";

const getYoutubeEmbedUrl = (url) => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) {
    return `https://www.youtube.com/embed/${match[2]}?enablejsapi=1`;
  }
  return null;
};

const CourseLearningPage = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const targetLessonId = searchParams.get("lessonId");
  const { user } = useSelector((state) => state.auth);
  const userId = user?.id || user?._id || "guest";

  const [course, setCourse] = useState(null);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeLesson, setActiveLesson] = useState(null);
  const [completedLessons, setCompletedLessons] = useState([]); // List of lesson IDs
  const [openSections, setOpenSections] = useState({});
  const [videoLoading, setVideoLoading] = useState(false);

  // Get all lessons in order
  const allLessons = sections.reduce((acc, s) => [...acc, ...(s.lessons || [])], []);
  const activeLessonIndex = allLessons.findIndex(l => l.id === activeLesson?.id);
  const prevLesson = activeLessonIndex > 0 ? allLessons[activeLessonIndex - 1] : null;
  const nextLesson = activeLessonIndex >= 0 && activeLessonIndex < allLessons.length - 1 ? allLessons[activeLessonIndex + 1] : null;


  // Reset video loading state when lesson changes
  useEffect(() => {
    setVideoLoading(false);
  }, [activeLesson]);

  useEffect(() => {
    const fetchLearningData = async () => {
      try {
        // Fetch course details
        const courseRes = await api.get(`/course/${courseId}`);
        setCourse(courseRes.data.data);

        // Fetch curriculum sections and lessons
        const sectionsRes = await api.get(`/course/${courseId}/sections`);
        const fetchedSections = sectionsRes.data.data;
        setSections(fetchedSections);

        // Auto open the active section
        if (fetchedSections.length > 0) {
          let defaultActive = null;
          let activeSectionId = fetchedSections[0].id;

          if (targetLessonId) {
            for (const section of fetchedSections) {
              const matchingLesson = (section.lessons || []).find(l => l.id === targetLessonId || l._id?.toString() === targetLessonId);
              if (matchingLesson) {
                defaultActive = matchingLesson;
                activeSectionId = section.id;
                break;
              }
            }
          }

          if (!defaultActive) {
            const firstSectionWithLessons = fetchedSections.find(s => s.lessons && s.lessons.length > 0);
            if (firstSectionWithLessons) {
              defaultActive = firstSectionWithLessons.lessons[0];
              activeSectionId = firstSectionWithLessons.id;
            }
          }

          setOpenSections({ [activeSectionId]: true });
          if (defaultActive) {
            setActiveLesson(defaultActive);
          }
        }

        // Fetch user progress/enrollments to get completed lessons
        // (We can find the enrollment for this course in the list of my courses)
        const myCoursesRes = await api.get("/my-courses");
        const matchingEnrollment = myCoursesRes.data.data.find(
          (e) => e.courseId === courseId || (e.course && e.course.id === courseId)
        );

        if (matchingEnrollment) {
          // If the backend has a completedLessons list or progress data, we can initialize it
          // For simplicity, we also store completed lesson IDs in localStorage for offline durability
          const localKey = `completed_${userId}_${courseId}`;
          const savedLocal = localStorage.getItem(localKey);
          if (savedLocal) {
            setCompletedLessons(JSON.parse(savedLocal));
          } else {
            // Estimate based on database progress or start empty
            setCompletedLessons([]);
          }
        } else {
          // Non-enrolled user trying to preview: only allow previewing
          setCompletedLessons([]);
        }

      } catch (err) {
        console.error("Error loading learning details:", err);
        toast.error("Không thể tải thông tin khóa học.");
      } finally {
        setLoading(false);
      }
    };

    fetchLearningData();
  }, [courseId]);

  const handleAutoComplete = (lessonId) => {
    if (lessonId && !completedLessons.includes(lessonId)) {
      toast.success("Tự động hoàn thành bài học khi xem hết video!", { icon: "🎉" });
      handleToggleComplete(lessonId);
    }
  };

  useEffect(() => {
    const handleYoutubeMessage = (e) => {
      try {
        const data = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
        if (data && data.event === "onStateChange" && data.info === 0) {
          if (activeLesson && !completedLessons.includes(activeLesson.id)) {
            handleAutoComplete(activeLesson.id);
          }
        }
      } catch (err) {
        // Ignore other messages
      }
    };
    window.addEventListener("message", handleYoutubeMessage);
    return () => window.removeEventListener("message", handleYoutubeMessage);
  }, [activeLesson, completedLessons]);

  const handleToggleSection = (sectionId) => {
    setOpenSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const handleSelectLesson = (lesson) => {
    if (!lesson.videoUrl && !lesson.isPreview && !course?.isEnrolled) {
      toast.error("Bạn cần đăng ký khóa học để mở khóa bài học này.");
      return;
    }
    setActiveLesson(lesson);

    // Auto open the section containing this lesson
    const parentSection = sections.find(s => 
      (s.lessons || []).some(l => l.id === lesson.id)
    );
    if (parentSection) {
      setOpenSections(prev => ({
        ...prev,
        [parentSection.id]: true
      }));
    }
  };

  const handleVideoLoadedMetadata = (e) => {
    if (activeLesson) {
      const localKey = `video_time_${userId}_${courseId}_${activeLesson.id}`;
      const savedTime = localStorage.getItem(localKey);
      if (savedTime) {
        e.target.currentTime = parseFloat(savedTime);
      }
    }
  };

  const handleVideoTimeUpdate = (e) => {
    if (activeLesson) {
      const localKey = `video_time_${userId}_${courseId}_${activeLesson.id}`;
      localStorage.setItem(localKey, e.target.currentTime.toString());
    }
  };

  // Prefetch the next lesson's video URL in the background
  useEffect(() => {
    if (nextLesson && nextLesson.videoUrl && !getYoutubeEmbedUrl(nextLesson.videoUrl)) {
      const link = document.createElement("link");
      link.rel = "prefetch";
      link.href = nextLesson.videoUrl;
      link.as = "video";
      document.head.appendChild(link);
      
      return () => {
        if (document.head.contains(link)) {
          document.head.removeChild(link);
        }
      };
    }
  }, [nextLesson]);

  // Handle HLS Streaming (.m3u8) dynamically using hls.js
  useEffect(() => {
    if (!activeLesson || !activeLesson.videoUrl) return;
    const video = document.getElementById("main-video-player");
    if (!video) return;

    const isHlsUrl = activeLesson.videoUrl.includes(".m3u8");

    if (isHlsUrl) {
      const loadHls = () => {
        if (window.Hls) {
          initHls(window.Hls, video, activeLesson.videoUrl);
        } else {
          const script = document.createElement("script");
          script.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.8/dist/hls.min.js";
          script.onload = () => {
            if (window.Hls) {
              initHls(window.Hls, video, activeLesson.videoUrl);
            }
          };
          document.head.appendChild(script);
        }
      };

      loadHls();
    } else {
      if (video.hlsInstance) {
        video.hlsInstance.destroy();
        video.hlsInstance = null;
      }
      video.src = activeLesson.videoUrl;
    }

    return () => {
      if (video.hlsInstance) {
        video.hlsInstance.destroy();
        video.hlsInstance = null;
      }
    };
  }, [activeLesson]);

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
        // Auto play when ready
        videoElement.play().catch(() => {});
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


  const handleVideoLoadStart = () => {
    setVideoLoading(true);
  };

  const handleVideoWaiting = () => {
    setVideoLoading(true);
  };

  const handleVideoPlaying = () => {
    setVideoLoading(false);
  };

  const handleVideoCanPlay = () => {
    setVideoLoading(false);
  };

  const handleVideoSeeking = () => {
    setVideoLoading(true);
  };

  const handleVideoSeeked = () => {
    setVideoLoading(false);
  };

  const handleVideoError = () => {
    setVideoLoading(false);
  };



  const handleToggleComplete = async (lessonId) => {
    if (!course?.isEnrolled) {
      toast.error("Chỉ học viên đã đăng ký mới có thể lưu tiến độ học tập.");
      return;
    }

    let updatedList;
    if (completedLessons.includes(lessonId)) {
      updatedList = completedLessons.filter(id => id !== lessonId);
    } else {
      updatedList = [...completedLessons, lessonId];
    }
    setCompletedLessons(updatedList);

    // Save to localStorage
    const localKey = `completed_${userId}_${courseId}`;
    localStorage.setItem(localKey, JSON.stringify(updatedList));

    // Calculate total lessons
    const totalCount = sections.reduce((sum, s) => sum + (s.lessons?.length || 0), 0);
    const progressPercent = totalCount > 0 ? Math.round((updatedList.length / totalCount) * 100) : 0;

    // Call API to sync progress
    try {
      await api.put(`/my-courses/${courseId}/progress`, {
        progress: progressPercent,
        completedLessons: updatedList.length
      });
    } catch (err) {
      console.error("Failed to sync progress to database:", err);
    }
  };

  // Calculate stats
  const totalLessonsCount = sections.reduce((sum, s) => sum + (s.lessons?.length || 0), 0);
  const currentProgress = totalLessonsCount > 0 ? Math.round((completedLessons.length / totalLessonsCount) * 100) : 0;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
          <p className="text-slate-400 font-medium">Đang chuẩn bị không gian học tập...</p>
        </div>
      </div>
    );
  }



  const youtubeEmbedUrl = activeLesson ? getYoutubeEmbedUrl(activeLesson.videoUrl) : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-[Be_Vietnam_Pro,sans-serif]">
      {/* HEADER BANNER */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <Link 
            to={course ? `/course/${course.slug}` : "/my-courses"} 
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all"
            title="Quay lại chi tiết khóa học"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-white line-clamp-1">{course?.title || "Không gian học tập"}</h1>
            <p className="text-xs text-slate-400">Hình thức: {course?.type === "zoom" ? "Zoom Live" : "Học qua Video"}</p>
          </div>
        </div>

        {course?.isEnrolled ? (
          <div className="flex items-center gap-4 bg-slate-950/40 px-4 py-2.5 rounded-2xl border border-slate-800/80">
            <div className="text-right">
              <span className="text-xs text-slate-400 block font-medium">Tiến độ khóa học</span>
              <span className="text-sm font-bold text-emerald-450">{completedLessons.length} / {totalLessonsCount} bài học</span>
            </div>
            <div className="w-24 bg-slate-800 h-2.5 rounded-full overflow-hidden shrink-0">
              <div 
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                style={{ width: `${currentProgress}%` }}
              ></div>
            </div>
            <span className="text-xs font-bold text-emerald-400 font-mono">{currentProgress}%</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-amber-500/10 text-amber-450 border border-amber-500/20 px-4 py-2.5 rounded-2xl text-sm font-medium">
            <Sparkles size={16} />
            <span>Bạn đang ở chế độ xem thử bài học miễn phí</span>
          </div>
        )}
      </header>

      {/* WORKSPACE CONTENT */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        
        {/* LEFT COMPONENT: VIDEO PLAYER & LESSON DETAILS */}
        <div className="flex-1 flex flex-col p-4 md:p-6 overflow-y-auto space-y-6">
          {/* VIDEO CONTAINER */}
          <div className="w-full aspect-video bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl relative">
            {videoLoading && activeLesson && activeLesson.videoUrl && !youtubeEmbedUrl && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 backdrop-blur-[4px] z-25 transition-all duration-300">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
                  <p className="text-xs text-slate-400 font-medium tracking-wide">Đang tải luồng video...</p>
                </div>
              </div>
            )}
            {activeLesson ? (
              activeLesson.videoUrl ? (
                youtubeEmbedUrl ? (
                  <iframe
                    className="w-full h-full"
                    src={youtubeEmbedUrl}
                    title={activeLesson.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  ></iframe>
                ) : (
                  <video 
                    id="main-video-player"
                    src={activeLesson.videoUrl.includes(".m3u8") ? undefined : activeLesson.videoUrl} 
                    controls 
                    preload="auto"
                    onLoadStart={handleVideoLoadStart}
                    onWaiting={handleVideoWaiting}
                    onPlaying={handleVideoPlaying}
                    onCanPlay={handleVideoCanPlay}
                    onSeeking={handleVideoSeeking}
                    onSeeked={handleVideoSeeked}
                    onError={handleVideoError}
                    onEnded={() => handleAutoComplete(activeLesson.id)}
                    onLoadedMetadata={handleVideoLoadedMetadata}
                    onTimeUpdate={handleVideoTimeUpdate}
                    className="w-full h-full"
                    poster="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1000"
                  ></video>
                )
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center mb-2">
                    <Lock className="text-slate-500" size={32} />
                  </div>
                  <h3 className="text-xl font-bold text-white">Bài học này đã bị khóa</h3>
                  <p className="text-slate-400 text-sm max-w-sm">
                    Bài học này yêu cầu bạn đăng ký tài khoản và mua khóa học để mở khóa video bài học.
                  </p>
                  {!course?.isEnrolled && (
                    <Link
                      to={`/course/${course?.slug}`}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-6 rounded-xl transition-all shadow-md"
                    >
                      Đăng ký khóa học ngay
                    </Link>
                  )}
                </div>
              )
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                Vui lòng chọn bài học từ danh sách bên phải.
              </div>
            )}
          </div>

          {/* LESSON METADATA */}
          {activeLesson && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    {activeLesson.isPreview && (
                      <span className="text-[10px] font-bold text-emerald-450 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 uppercase tracking-wider">Học thử miễn phí</span>
                    )}
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{activeLesson.lessonType || "Video"}</span>
                  </div>
                  <h2 className="text-2xl font-bold text-white">{activeLesson.title}</h2>
                </div>
                
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    disabled={!prevLesson}
                    onClick={() => prevLesson && handleSelectLesson(prevLesson)}
                    className={`flex items-center gap-1.5 font-bold py-2.5 px-4 rounded-xl border transition-all text-sm active:scale-95 ${
                      prevLesson
                        ? "bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800 cursor-pointer"
                        : "bg-slate-950/20 text-slate-600 border-slate-900/50 cursor-not-allowed opacity-40"
                    }`}
                    title={prevLesson ? `Bài trước: ${prevLesson.title}` : "Đây là bài học đầu tiên"}
                  >
                    <ChevronLeft size={16} />
                    <span>Bài trước</span>
                  </button>

                  {course?.isEnrolled && (
                    <button
                      onClick={() => handleToggleComplete(activeLesson.id)}
                      className={`flex items-center gap-2 font-bold py-2.5 px-5 rounded-xl border transition-all text-sm shrink-0 active:scale-95 ${
                        completedLessons.includes(activeLesson.id)
                          ? "bg-emerald-500/10 text-emerald-450 border-emerald-500/30 hover:bg-emerald-500/20"
                          : "bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800"
                      }`}
                    >
                      {completedLessons.includes(activeLesson.id) ? (
                        <>
                          <CheckCircle2 size={16} className="text-emerald-500" />
                          <span>Đã hoàn thành</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle size={16} />
                          <span>Đánh dấu hoàn thành</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    disabled={!nextLesson}
                    onClick={() => nextLesson && handleSelectLesson(nextLesson)}
                    className={`flex items-center gap-1.5 font-bold py-2.5 px-4 rounded-xl border transition-all text-sm active:scale-95 ${
                      nextLesson
                        ? "bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800 cursor-pointer"
                        : "bg-slate-950/20 text-slate-600 border-slate-900/50 cursor-not-allowed opacity-40"
                    }`}
                    title={nextLesson ? `Bài tiếp theo: ${nextLesson.title}` : "Đây là bài học cuối cùng"}
                  >
                    <span>Bài tiếp theo</span>
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {activeLesson.content ? (
                <div className="prose prose-invert max-w-none text-slate-300 leading-7">
                  <h4 className="text-slate-100 font-semibold text-lg flex items-center gap-2 mb-3">
                    <FileText size={18} className="text-blue-500" /> Chi tiết bài học
                  </h4>
                  <p>{activeLesson.content}</p>
                </div>
              ) : (
                <p className="text-sm text-slate-500 italic">Không có tài liệu hoặc mô tả chi tiết cho bài học này.</p>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: CURRICULUM ACCORDION */}
        <div className="w-full lg:w-96 bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col overflow-y-auto">
          <div className="p-4 border-b border-slate-800 sticky top-0 bg-slate-900 z-10">
            <h3 className="font-bold text-white text-lg">Nội dung khóa học</h3>
            <p className="text-xs text-slate-400 mt-1">{sections.length} chương · {totalLessonsCount} bài học</p>
          </div>

          <div className="divide-y divide-slate-800">
            {sections.map((section, idx) => {
              const isSectionOpen = openSections[section.id];
              return (
                <div key={section.id} className="flex flex-col bg-slate-950/20">
                  {/* Section header */}
                  <button
                    onClick={() => handleToggleSection(section.id)}
                    className="w-full p-4 flex items-start justify-between text-left hover:bg-slate-800/40 transition-all gap-3"
                  >
                    <div>
                      <h4 className="font-bold text-sm text-slate-200">Chương {idx + 1}: {section.title}</h4>
                      <span className="text-xs text-slate-500 block mt-1 font-medium">{section.lessons?.length || 0} bài học</span>
                    </div>
                    <div className="p-1 hover:bg-slate-800 rounded-lg shrink-0 mt-0.5">
                      {isSectionOpen ? <ChevronDown size={18} className="text-slate-400" /> : <ChevronRight size={18} className="text-slate-400" />}
                    </div>
                  </button>

                  {/* Section lessons list */}
                  {isSectionOpen && (
                    <div className="border-t border-slate-800/80 bg-slate-900/10">
                      {(section.lessons || []).map((lesson) => {
                        const isActive = activeLesson?.id === lesson.id;
                        const isCompleted = completedLessons.includes(lesson.id);
                        const isLocked = !lesson.videoUrl && !lesson.isPreview && !course?.isEnrolled;

                        return (
                          <div
                            key={lesson.id}
                            onClick={() => handleSelectLesson(lesson)}
                            className={`flex items-start justify-between p-3.5 pl-6 border-b border-slate-800/50 cursor-pointer transition-all hover:bg-slate-800/25 ${
                              isActive ? "bg-blue-600/10 border-l-4 border-l-blue-500" : ""
                            } ${isLocked ? "opacity-60 cursor-not-allowed" : ""}`}
                          >
                            <div className="flex gap-3 items-start pr-3">
                              {/* Complete Checkbox */}
                              {course?.isEnrolled ? (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleComplete(lesson.id);
                                  }}
                                  className="p-0.5 hover:bg-slate-800 rounded transition-all mt-0.5 shrink-0"
                                >
                                  {isCompleted ? (
                                    <CheckSquare size={16} className="text-emerald-500 fill-emerald-500/10" />
                                  ) : (
                                    <Square size={16} className="text-slate-500" />
                                  )}
                                </button>
                              ) : (
                                <PlayCircle size={16} className={`mt-0.5 shrink-0 ${isActive ? "text-blue-500" : "text-slate-500"}`} />
                              )}

                              <div>
                                <span className={`text-sm font-medium block line-clamp-2 ${
                                  isActive ? "text-blue-400 font-bold" : "text-slate-350"
                                }`}>
                                  {lesson.title}
                                </span>
                                <div className="flex items-center gap-1.5 mt-1">
                                  {lesson.isPreview && (
                                    <span className="text-[9px] font-bold text-emerald-450 bg-emerald-500/10 px-1.5 py-0 rounded border border-emerald-500/10">Học thử</span>
                                  )}
                                  <span className="text-xs text-slate-500">{lesson.duration || 10} phút</span>
                                </div>
                              </div>
                            </div>

                            {/* Lock badge if locked */}
                            {isLocked && (
                              <Lock size={14} className="text-slate-600 shrink-0 mt-0.5" />
                            )}
                          </div>
                        );
                      })}
                      {(!section.lessons || section.lessons.length === 0) && (
                        <div className="p-4 text-xs text-slate-500 italic text-center">Chương này chưa có bài học.</div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
};

export default CourseLearningPage;
