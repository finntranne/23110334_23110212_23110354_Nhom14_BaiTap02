import React, { useEffect, useState, useRef } from "react";
import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { 
  PlayCircle, CheckCircle2, ChevronDown, ChevronRight, ChevronLeft, Lock, 
  ArrowLeft, FileText, CheckSquare, Square, Award, Loader2, Sparkles, Star, MessageCircle, Send
} from "lucide-react";
import api from "../services/api";
import qaAPI from "../services/qaAPI";
import toast from "react-hot-toast";
import { getFileUrl } from "../util/imageUrl";

const getYoutubeEmbedUrl = (url) => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) {
    return `https://www.youtube.com/embed/${match[2]}?enablejsapi=1`;
  }
  return null;
};

const formatTime = (seconds) => {
  if (isNaN(seconds) || seconds < 0) return "00:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
};

const parseDuration = (durationStr) => {
  if (!durationStr) return 0;
  const parts = durationStr.split(':');
  if (parts.length === 2) {
    const minutes = parseInt(parts[0]) || 0;
    const seconds = parseInt(parts[1]) || 0;
    return minutes + seconds / 60;
  }
  return 0;
};

const calculateTotalStudyHours = (progressDetails) => {
  let totalMinutes = 0;
  progressDetails.forEach(detail => {
    if (detail.lessonId && detail.lessonId.duration) {
      totalMinutes += parseDuration(detail.lessonId.duration);
    }
  });
  return Math.round(totalMinutes / 60 * 10) / 10;
};

const CourseLearningPage = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const targetLessonId = searchParams.get("lessonId");
  const { user } = useSelector((state) => state.auth);
  const userId = user?.id || user?._id || "guest";

  const prevActiveLessonIdRef = useRef(null);
  const videoRef = useRef(null);

  const [course, setCourse] = useState(null);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeLesson, setActiveLesson] = useState(null);
  const [completedLessons, setCompletedLessons] = useState([]); // List of lesson IDs
  const [openSections, setOpenSections] = useState({});
  const [videoLoading, setVideoLoading] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [videoQualities, setVideoQualities] = useState([]); // [{ index: number, height: number }]
  const [currentQualityIndex, setCurrentQualityIndex] = useState(-1); // -1 = Auto

  // Quiz States
  const [quizState, setQuizState] = useState("intro"); // 'intro' | 'playing' | 'result'
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [studentAnswers, setStudentAnswers] = useState({});
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  // Video Interactive Quiz States
  const [promptedQuestions, setPromptedQuestions] = useState({}); // { questionIndex: true }
  const [currentVideoQuiz, setCurrentVideoQuiz] = useState(null); // { index, question, options, correctAnswer, explanation, selectedOption, isSubmitted }
  const [videoQuizAnswers, setVideoQuizAnswers] = useState({}); // { questionIndex: { answerIndex, isCorrect } }
  const [videoQuizEnded, setVideoQuizEnded] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [lessonProgressDetails, setLessonProgressDetails] = useState([]);
  const [totalStudyHours, setTotalStudyHours] = useState(0);

  // Q&A States
  const [showQAModal, setShowQAModal] = useState(false);
  const [qaQuestion, setQaQuestion] = useState("");
  const [qaList, setQaList] = useState([]);
  const [qaLoading, setQaLoading] = useState(false);
  const [submittingQA, setSubmittingQA] = useState(false);

  // Get all lessons in order
  const allLessons = sections.reduce((acc, s) => [...acc, ...(s.lessons || [])], []);
  const activeLessonIndex = allLessons.findIndex(l => l.id === activeLesson?.id);
  const prevLesson = activeLessonIndex > 0 ? allLessons[activeLessonIndex - 1] : null;
  const nextLesson = activeLessonIndex >= 0 && activeLessonIndex < allLessons.length - 1 ? allLessons[activeLessonIndex + 1] : null;


  // Reset video loading state and setup quiz when lesson changes
  useEffect(() => {
    const lessonId = activeLesson?.id || activeLesson?._id;
    const isNewLesson = prevActiveLessonIdRef.current !== lessonId;
    prevActiveLessonIdRef.current = lessonId;

    if (isNewLesson) {
      setVideoLoading(false);
      setCurrentVideoQuiz(null);
      setVideoQuizEnded(false);
      setIsReviewing(false); // Reset review mode
      
      if (activeLesson && (activeLesson.lessonType === "quiz" || activeLesson.type === "quiz")) {
        setQuizState("intro");
        setStudentAnswers({});
        setCurrentQuestionIdx(0);
        setQuizScore(null);
        let parsed = [];
        if (activeLesson.content) {
          try {
            parsed = JSON.parse(activeLesson.content);
          } catch (e) {
            console.error("Failed to parse quiz questions:", e);
          }
        }
        setQuizQuestions(parsed);
      }
    }
    
    // Auto complete article lessons when viewed
    if (activeLesson && (activeLesson.lessonType === "article" || activeLesson.type === "article")) {
      if (lessonId && !completedLessons.includes(lessonId)) {
        handleToggleCompleteWithScore(lessonId, 3, 0, 0);
      }
    }
  }, [activeLesson, completedLessons]);

  // Load prompted questions and video quiz answers from localStorage or completed status
  useEffect(() => {
    if (activeLesson) {
      const lessonId = activeLesson.id || activeLesson._id;
      const isCompleted = completedLessons.includes(lessonId);
      
      if (isCompleted && !isReviewing) {
        const allPrompted = {};
        const questions = activeLesson.videoQuestions || [];
        questions.forEach((_, idx) => {
          allPrompted[idx] = true;
        });
        setPromptedQuestions(allPrompted);
        setVideoQuizAnswers({});
      } else {
        const promptedKey = `prompted_${userId}_${courseId}_${lessonId}`;
        const answersKey = `answers_${userId}_${courseId}_${lessonId}`;
        const savedPrompted = localStorage.getItem(promptedKey);
        const savedAnswers = localStorage.getItem(answersKey);
        setPromptedQuestions(savedPrompted ? JSON.parse(savedPrompted) : {});
        setVideoQuizAnswers(savedAnswers ? JSON.parse(savedAnswers) : {});
      }
    } else {
      setPromptedQuestions({});
      setVideoQuizAnswers({});
    }
  }, [activeLesson, userId, courseId, completedLessons, isReviewing]);

  // Calculate total study hours when lesson progress details change
  useEffect(() => {
    if (lessonProgressDetails && lessonProgressDetails.length > 0) {
      const hours = calculateTotalStudyHours(lessonProgressDetails);
      setTotalStudyHours(hours);
    }
  }, [lessonProgressDetails]);

  // Track actual study time in seconds
  useEffect(() => {
    if (!user) return;

    let lastSyncTime = Date.now();

    const syncStudyTime = async () => {
      const currentTime = Date.now();
      const durationMs = currentTime - lastSyncTime;
      const durationSeconds = Math.floor(durationMs / 1000);
      
      if (durationSeconds > 0) {
        lastSyncTime = currentTime;
        try {
          await api.patch("/profile/study-time", { duration: durationSeconds });
        } catch (error) {
          console.error("Error updating study time:", error);
        }
      }
    };

    const intervalId = setInterval(() => {
      syncStudyTime();
    }, 10000);

    const handleBeforeUnload = () => {
      syncStudyTime();
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handleBeforeUnload);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handleBeforeUnload);
      syncStudyTime();
    };
  }, [user]);

  // Load Q&A for current lesson
  const loadQA = async () => {
    if (!courseId || !activeLesson) return;
    setQaLoading(true);
    try {
      const lessonId = activeLesson.id || activeLesson._id;
      const res = await qaAPI.getQAByCourse(courseId, lessonId);
      if (res.success) {
        setQaList(res.data || []);
      }
    } catch (err) {
      console.error("Error loading Q&A:", err);
    } finally {
      setQaLoading(false);
    }
  };

  // Load Q&A when lesson changes
  useEffect(() => {
    if (activeLesson && courseId) {
      loadQA();
    }
  }, [activeLesson?._id, activeLesson?.id, courseId]);

  // Submit Q&A question
  const handleSubmitQA = async () => {
    if (!qaQuestion.trim()) {
      toast.error("Vui lòng nhập câu hỏi");
      return;
    }

    setSubmittingQA(true);
    try {
      const res = await qaAPI.createQA(courseId, activeLesson?.id || activeLesson?._id || null, qaQuestion);
      if (res.success) {
        toast.success("Câu hỏi của bạn đã được gửi đến giảng viên!");
        setQaQuestion("");
        setShowQAModal(false);
        loadQA();
      }
    } catch (err) {
      toast.error("Lỗi gửi câu hỏi: " + (err.response?.data?.message || err.message));
    } finally {
      setSubmittingQA(false);
    }
  };

  const handleSubmitQuiz = async () => {
    // Check if all questions are answered
    const unansweredCount = quizQuestions.filter((_, idx) => studentAnswers[idx] === undefined).length;
    if (unansweredCount > 0) {
      const confirmSubmit = window.confirm(`Bạn còn ${unansweredCount} câu chưa trả lời. Bạn có chắc muốn nộp bài?`);
      if (!confirmSubmit) return;
    }

    let correctCount = 0;
    quizQuestions.forEach((q, idx) => {
      if (studentAnswers[idx] === q.correctAnswer) {
        correctCount++;
      }
    });

    const scorePercent = Math.round((correctCount / quizQuestions.length) * 100);
    setSubmittingQuiz(true);

    try {
      // call api to submit quiz
      await api.post(`/my-courses/${courseId}/lessons/${activeLesson.id || activeLesson._id}/submit-quiz`, {
        quizTitle: activeLesson.title,
        score: scorePercent,
        answers: quizQuestions.map((q, idx) => {
          const ansIdx = studentAnswers[idx];
          return ansIdx !== undefined ? q.options[ansIdx] : "Chưa chọn";
        })
      });

      setQuizScore(scorePercent);
      setQuizState("result");

      // Auto mark completed if score is passing (>= 50%)
      if (scorePercent >= 50 && !completedLessons.includes(activeLesson.id || activeLesson._id)) {
        const quizStars = scorePercent === 100 ? 3 : (scorePercent >= 75 ? 2 : 1);
        await handleToggleCompleteWithScore(activeLesson.id || activeLesson._id, quizStars, correctCount, quizQuestions.length);
        toast.success(`Chúc mừng! Bạn đã hoàn thành bài quiz với điểm số ${scorePercent}%!`);
      } else {
        toast.success("Đã ghi nhận kết quả bài làm!");
      }
    } catch (err) {
      console.error("Failed to submit quiz:", err);
      toast.error("Không thể gửi kết quả bài làm lên hệ thống.");
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const renderQuizContent = () => {
    if (!quizQuestions || quizQuestions.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center p-8 text-center min-h-[300px]">
          <span className="text-4xl mb-3">📝</span>
          <h3 className="text-lg font-bold text-white mb-1">Chưa thiết lập bộ câu hỏi</h3>
          <p className="text-slate-400 text-sm max-w-md">Bài tập này chưa có bộ câu hỏi trắc nghiệm nào từ giảng viên.</p>
        </div>
      );
    }

    if (quizState === "intro") {
      const lessonId = activeLesson.id || activeLesson._id;
      const isCompleted = completedLessons.includes(lessonId);
      const detail = lessonProgressDetails.find(d => d.lessonId === lessonId);

      if (isCompleted) {
        const scorePercent = detail ? Math.round((detail.correctAnswers / (detail.totalQuestions || 1)) * 100) : 100;
        return (
          <div className="flex flex-col items-center justify-center p-8 text-center min-h-[350px] space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-3xl text-emerald-400">
              🎉
            </div>
            <div>
              <h3 className="text-2xl font-bold text-white">Bạn đã hoàn thành bài tập này!</h3>
              {detail && detail.totalQuestions > 0 ? (
                <p className="text-slate-300 text-sm mt-2 max-w-md">
                  Kết quả: <strong className="text-emerald-400">{detail.correctAnswers}/{detail.totalQuestions}</strong> câu đúng ({scorePercent}%).
                </p>
              ) : (
                <p className="text-slate-300 text-sm mt-2 max-w-md">
                  Bài tập đã được đánh dấu hoàn thành.
                </p>
              )}
            </div>
            <button
              onClick={() => setQuizState("playing")}
              className="px-8 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition shadow-lg active:scale-95 text-sm"
            >
              Làm lại bài kiểm tra
            </button>
          </div>
        );
      }

      return (
        <div className="flex flex-col items-center justify-center p-8 text-center min-h-[350px] space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-center text-3xl text-blue-400">
            📝
          </div>
          <div>
            <h3 className="text-2xl font-bold text-white">{activeLesson.title}</h3>
            <p className="text-slate-400 text-sm mt-2 max-w-md">
              Bài kiểm tra trắc nghiệm gồm có <strong className="text-blue-400">{quizQuestions.length} câu hỏi</strong> giúp bạn ôn tập và đánh giá mức độ tiếp thu kiến thức bài học.
            </p>
            <p className="text-slate-500 text-xs mt-1">Đạt tối thiểu 50% số điểm để hoàn thành bài tập này.</p>
          </div>
          <button
            onClick={() => setQuizState("playing")}
            className="px-8 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition shadow-lg active:scale-95"
          >
            Bắt đầu làm bài
          </button>
        </div>
      );
    }

    if (quizState === "playing") {
      const currentQ = quizQuestions[currentQuestionIdx];
      const isLastQuestion = currentQuestionIdx === quizQuestions.length - 1;
      const selectedOptionIdx = studentAnswers[currentQuestionIdx];

      return (
        <div className="flex flex-col justify-between min-h-[400px] p-6 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs text-slate-400 font-semibold tracking-wider uppercase block">Đang làm bài tập</span>
              <h4 className="text-sm font-bold text-white mt-1">Câu hỏi {currentQuestionIdx + 1} / {quizQuestions.length}</h4>
            </div>
            {/* Progress bar */}
            <div className="w-32 bg-slate-800 h-2 rounded-full overflow-hidden shrink-0">
              <div
                className="h-full bg-blue-500 transition-all duration-300"
                style={{ width: `${((currentQuestionIdx + 1) / quizQuestions.length) * 100}%` }}
              ></div>
            </div>
          </div>

          {/* Question Body */}
          <div className="flex-1 space-y-4">
            <p className="text-slate-100 font-semibold text-base leading-relaxed">{currentQ.question}</p>
            <div className="grid grid-cols-1 gap-3 pt-2">
              {currentQ.options.map((opt, optIdx) => {
                const isSelected = selectedOptionIdx === optIdx;
                return (
                  <button
                    key={optIdx}
                    onClick={() => setStudentAnswers({ ...studentAnswers, [currentQuestionIdx]: optIdx })}
                    className={`w-full text-left p-4 rounded-xl border text-sm font-medium transition flex items-center gap-3 active:scale-98 ${
                      isSelected
                        ? "bg-blue-600/10 border-blue-500 text-blue-300"
                        : "bg-slate-900 border-slate-800 hover:bg-slate-800 text-slate-300"
                    }`}
                  >
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      isSelected ? "bg-blue-500 text-white" : "bg-slate-800 text-slate-400"
                    }`}>
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between border-t border-slate-800 pt-4">
            <button
              onClick={() => setCurrentQuestionIdx(currentQuestionIdx - 1)}
              disabled={currentQuestionIdx === 0}
              className="px-4 py-2.5 rounded-xl border border-slate-800 hover:bg-slate-805 text-slate-300 disabled:opacity-40 disabled:hover:bg-transparent text-sm font-bold transition flex items-center gap-1.5"
            >
              <ChevronLeft size={16} />
              <span>Câu trước</span>
            </button>

            {isLastQuestion ? (
              <button
                onClick={handleSubmitQuiz}
                disabled={submittingQuiz}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-white font-bold text-sm transition shadow-md active:scale-95 flex items-center gap-2"
              >
                {submittingQuiz ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang nộp...</span>
                  </>
                ) : (
                  <>
                    <span>Nộp bài</span>
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={() => setCurrentQuestionIdx(currentQuestionIdx + 1)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-bold transition flex items-center gap-1.5"
              >
                <span>Câu tiếp</span>
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>
      );
    }

    if (quizState === "result") {
      const correctCount = Math.round((quizScore / 100) * quizQuestions.length);
      const isPassed = quizScore >= 50;

      return (
        <div className="flex flex-col p-6 space-y-6 max-h-[550px] overflow-y-auto">
          {/* Header result */}
          <div className="text-center py-4 space-y-2 bg-slate-900/50 rounded-2xl border border-slate-800 p-4">
            <span className="text-4xl">{isPassed ? "🎉" : "📚"}</span>
            <h3 className="text-xl font-bold text-white">Kết quả bài làm</h3>
            <p className="text-3xl font-extrabold text-blue-400 font-mono">{quizScore}%</p>
            <p className="text-sm text-slate-400">
              Chính xác <strong className="text-slate-200">{correctCount} / {quizQuestions.length}</strong> câu hỏi.
            </p>
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
              isPassed ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-red-500/10 text-red-400 border border-red-500/20"
            }`}>
              {isPassed ? "Đạt yêu cầu (Passed)" : "Chưa đạt yêu cầu"}
            </span>
          </div>

          {/* Analysis list */}
          <div className="space-y-4">
            <h4 className="font-bold text-slate-200 text-sm border-b border-slate-800 pb-2">Xem lại đáp án chi tiết</h4>
            {quizQuestions.map((q, idx) => {
              const selectedAns = studentAnswers[idx];
              const isCorrect = selectedAns === q.correctAnswer;

              return (
                <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-start gap-2 justify-between">
                    <h5 className="font-semibold text-slate-100 text-sm flex-1">
                      Câu {idx + 1}: {q.question}
                    </h5>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded shrink-0 ${
                      isCorrect ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"
                    }`}>
                      {isCorrect ? "Đúng" : "Sai"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 pt-1 text-xs">
                    {q.options.map((opt, optIdx) => {
                      const isOptionSelected = selectedAns === optIdx;
                      const isOptionCorrect = q.correctAnswer === optIdx;

                      let optStyle = "bg-slate-950 border-slate-850 text-slate-400";
                      if (isOptionSelected && isCorrect) {
                        optStyle = "bg-emerald-500/10 border-emerald-500 text-emerald-300";
                      } else if (isOptionSelected && !isCorrect) {
                        optStyle = "bg-red-500/10 border-red-500 text-red-300";
                      } else if (isOptionCorrect) {
                        optStyle = "border-emerald-500/50 bg-emerald-500/5 text-emerald-350";
                      }

                      return (
                        <div key={optIdx} className={`p-2.5 rounded-lg border flex items-center gap-2 ${optStyle}`}>
                          <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                            isOptionSelected ? (isCorrect ? "bg-emerald-500 text-white" : "bg-red-500 text-white") : "bg-slate-800 text-slate-500"
                          }`}>
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span>{opt}</span>
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <div className="bg-slate-955 p-3 rounded-lg text-xs text-slate-400 border-l-2 border-blue-500">
                      <strong className="text-slate-300 block mb-1">Giải thích:</strong>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Action Footer */}
          <div className="flex justify-center pt-2">
            <button
              onClick={() => {
                setQuizState("playing");
                setStudentAnswers({});
                setCurrentQuestionIdx(0);
                setQuizScore(null);
              }}
              className="px-6 py-2.5 rounded-xl border border-slate-800 hover:bg-slate-850 text-slate-200 text-sm font-bold transition active:scale-95"
            >
              Làm lại bài kiểm tra
            </button>
          </div>
        </div>
      );
    }
  };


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
          const dbCompletedLessonIds = (matchingEnrollment.completedLessonDetails || []).map(d => d.lessonId);
          setLessonProgressDetails(matchingEnrollment.completedLessonDetails || []);
          
          const localKey = `completed_${userId}_${courseId}`;
          const savedLocal = localStorage.getItem(localKey);
          if (dbCompletedLessonIds.length > 0) {
            setCompletedLessons(dbCompletedLessonIds);
          } else if (savedLocal) {
            setCompletedLessons(JSON.parse(savedLocal));
          } else {
            setCompletedLessons([]);
          }
        } else {
          // Non-enrolled user trying to preview: only allow previewing
          setCompletedLessons([]);
          setLessonProgressDetails([]);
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
    if (lessonId) {
      const videoQuestions = activeLesson?.videoQuestions || [];
      if (videoQuestions.length > 0) {
        setVideoQuizEnded(true);
      } else if (!completedLessons.includes(lessonId)) {
        toast.success("Tự động hoàn thành bài học khi xem hết video!", { icon: "🎉" });
        handleToggleCompleteWithScore(lessonId, 3, 0, 0); // 3 stars for no questions
      }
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
      const currentTime = e.target.currentTime;
      const lessonId = activeLesson.id || activeLesson._id;
      const localKey = `video_time_${userId}_${courseId}_${lessonId}`;
      localStorage.setItem(localKey, currentTime.toString());

      // Interactive video questions check
      const questions = activeLesson.videoQuestions || [];
      if (questions.length > 0) {
        for (let i = 0; i < questions.length; i++) {
          const q = questions[i];
          if (currentTime >= q.timestamp && !promptedQuestions[i]) {
            e.target.pause();
            setCurrentVideoQuiz({
              index: i,
              ...q,
              selectedOption: null,
              isSubmitted: false
            });
            setPromptedQuestions(prev => {
              const updated = { ...prev, [i]: true };
              localStorage.setItem(`prompted_${userId}_${courseId}_${lessonId}`, JSON.stringify(updated));
              return updated;
            });
            break;
          }
        }
      }
    }
  };

  const handleAnswerVideoQuiz = (optionIdx) => {
    if (!currentVideoQuiz || currentVideoQuiz.isSubmitted) return;
    setCurrentVideoQuiz(prev => ({
      ...prev,
      selectedOption: optionIdx,
      isSubmitted: true
    }));

    const isCorrect = optionIdx === currentVideoQuiz.correctAnswer;
    setVideoQuizAnswers(prev => {
      const updated = {
        ...prev,
        [currentVideoQuiz.index]: { answerIndex: optionIdx, isCorrect }
      };
      const lessonId = activeLesson.id || activeLesson._id;
      localStorage.setItem(`answers_${userId}_${courseId}_${lessonId}`, JSON.stringify(updated));
      return updated;
    });
  };

  const handleContinueVideo = () => {
    setCurrentVideoQuiz(null);
    const video = videoRef.current;
    if (video) {
      video.play().catch(() => {});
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
    const video = videoRef.current;
    if (!video) return;

    const isHlsUrl = activeLesson.videoUrl.includes(".m3u8");
    const resolvedVideoUrl = getFileUrl(activeLesson.videoUrl);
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
      videoElement.playbackRate = playbackSpeed;
      setVideoQualities([]);
      setCurrentQualityIndex(-1);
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
        // Retrieve available HLS qualities
        if (hls.levels && hls.levels.length > 0) {
          const levels = hls.levels.map((level, idx) => ({
            index: idx,
            height: level.height,
            bitrate: level.bitrate
          }));
          setVideoQualities(levels);
          setCurrentQualityIndex(hls.currentLevel);
        }
        // Apply current playback speed
        videoElement.playbackRate = playbackSpeed;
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



  const handleToggleCompleteWithScore = async (lessonId, stars, correctAnswers = 0, totalQuestions = 0) => {
    if (!course?.isEnrolled) {
      toast.error("Chỉ học viên đã đăng ký mới có thể lưu tiến độ học tập.");
      return;
    }

    let updatedList;
    if (completedLessons.includes(lessonId)) {
      updatedList = completedLessons;
    } else {
      updatedList = [...completedLessons, lessonId];
    }
    setCompletedLessons(updatedList);

    // Update details list
    const existingIndex = lessonProgressDetails.findIndex(d => d.lessonId === lessonId);
    let updatedDetails = [...lessonProgressDetails];
    const newDetail = { lessonId, stars, correctAnswers, totalQuestions };
    if (existingIndex > -1) {
      // update if score is better
      if (stars > updatedDetails[existingIndex].stars) {
        updatedDetails[existingIndex] = newDetail;
      }
    } else {
      updatedDetails.push(newDetail);
    }
    setLessonProgressDetails(updatedDetails);

    // Save to localStorage
    const localKey = `completed_${userId}_${courseId}`;
    localStorage.setItem(localKey, JSON.stringify(updatedList));
    localStorage.setItem(`details_${userId}_${courseId}`, JSON.stringify(updatedDetails));

    // Calculate total lessons
    const totalCount = sections.reduce((sum, s) => sum + (s.lessons?.length || 0), 0);
    const progressPercent = totalCount > 0 ? Math.round((updatedList.length / totalCount) * 100) : 0;

    // Call API to sync progress
    try {
      await api.put(`/my-courses/${courseId}/progress`, {
        progress: progressPercent,
        completedLessons: updatedList.length,
        completedLessonDetails: updatedDetails.map(d => ({
          lessonId: d.lessonId,
          stars: d.stars,
          correctAnswers: d.correctAnswers,
          totalQuestions: d.totalQuestions
        }))
      });
    } catch (err) {
      console.error("Failed to sync progress to database:", err);
    }
  };

  const handleToggleComplete = async (lessonId) => {
    if (!course?.isEnrolled) {
      toast.error("Chỉ học viên đã đăng ký mới có thể lưu tiến độ học tập.");
      return;
    }

    if (completedLessons.includes(lessonId)) {
      const updatedList = completedLessons.filter(id => id !== lessonId);
      setCompletedLessons(updatedList);
      
      const updatedDetails = lessonProgressDetails.filter(d => d.lessonId !== lessonId);
      setLessonProgressDetails(updatedDetails);
      
      const localKey = `completed_${userId}_${courseId}`;
      localStorage.setItem(localKey, JSON.stringify(updatedList));
      localStorage.setItem(`details_${userId}_${courseId}`, JSON.stringify(updatedDetails));
      
      const totalCount = sections.reduce((sum, s) => sum + (s.lessons?.length || 0), 0);
      const progressPercent = totalCount > 0 ? Math.round((updatedList.length / totalCount) * 100) : 0;
      
      try {
        await api.put(`/my-courses/${courseId}/progress`, {
          progress: progressPercent,
          completedLessons: updatedList.length,
          completedLessonDetails: updatedDetails.map(d => ({
            lessonId: d.lessonId,
            stars: d.stars,
            correctAnswers: d.correctAnswers,
            totalQuestions: d.totalQuestions
          }))
        });
      } catch (err) {
        console.error("Failed to sync progress to database:", err);
      }
    } else {
      await handleToggleCompleteWithScore(lessonId, 3, 0, 0); // 3 stars by default when manually completed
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



  if (user?.isBanned) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 font-[Be_Vietnam_Pro,sans-serif]">
        <div className="max-w-md w-full text-center space-y-6 bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl">
          <div className="text-6xl animate-bounce">🔒</div>
          <h2 className="text-2xl font-bold text-red-500">Tài khoản bị khóa</h2>
          <p className="text-slate-400 text-sm leading-relaxed">
            Tài khoản của bạn đã bị khóa vui lòng liên hệ quản trị viên để hỗ trợ.
          </p>
          <button
            onClick={() => navigate("/")}
            className="w-full py-3 bg-gradient-to-r from-indigo-500 to-violet-600 hover:opacity-90 rounded-xl font-semibold shadow-lg text-sm transition-all"
          >
            Quay lại trang chủ
          </button>
        </div>
      </div>
    );
  }

  const youtubeEmbedUrl = activeLesson ? getYoutubeEmbedUrl(activeLesson.videoUrl) : null;
  const isCurrentLessonLocked = activeLesson && !activeLesson.isPreview && !course?.isEnrolled;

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
            <p className="text-xs text-slate-400">Hình thức: {course?.type === "zoom" ? "Google Meet Live" : "Học qua Video"}</p>
          </div>
        </div>

        {course?.type === "zoom" && course?.meetLink && (
          <a
            href={course.meetLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow active:scale-95 hover:scale-[1.02]"
          >
            <span>🟢 Vào học Google Meet trực tiếp</span>
          </a>
        )}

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
          {/* CONTENT CONTAINER (VIDEO, QUIZ or DOCUMENT) */}
          {activeLesson ? (
            isCurrentLessonLocked ? (
              <div className="w-full aspect-video bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl relative">
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center mb-2">
                    <Lock className="text-slate-500" size={32} />
                  </div>
                  <h3 className="text-xl font-bold text-white">Bài học này đã bị khóa</h3>
                  <p className="text-slate-400 text-sm max-w-sm">
                    Bài học này yêu cầu bạn đăng ký tài khoản và mua khóa học để xem nội dung bài giảng.
                  </p>
                  {!course?.isEnrolled && (
                    <Link
                      to={`/course/${course?.slug}`}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-6 rounded-xl transition-all shadow-md active:scale-95"
                    >
                      Đăng ký khóa học ngay
                    </Link>
                  )}
                </div>
              </div>
            ) : (activeLesson.lessonType === "quiz" || activeLesson.type === "quiz") ? (
              <div className="w-full min-h-[450px] bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl relative">
                {renderQuizContent()}
              </div>
            ) : (activeLesson.lessonType === "article" || activeLesson.type === "article") ? (
              activeLesson.content && activeLesson.content.toLowerCase().includes(".pdf") ? (
                <div className="w-full min-h-[500px] bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl p-4 flex flex-col space-y-4 relative">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <FileText className="text-blue-500" size={20} />
                      <span className="text-sm font-bold text-white">Tài liệu học tập: {activeLesson.title}</span>
                    </div>
                    <a
                      href={getFileUrl(activeLesson.content)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-blue-600/10 text-blue-400 border border-blue-500/20 text-xs font-semibold hover:bg-blue-600 hover:text-white transition"
                    >
                      Mở tab mới / Tải xuống
                    </a>
                  </div>
                  <iframe
                    src={getFileUrl(activeLesson.content)}
                    className="w-full flex-1 min-h-[450px] rounded-xl border border-slate-800 bg-white"
                    title={activeLesson.title}
                  ></iframe>
                </div>
              ) : activeLesson.content && (activeLesson.content.startsWith("/api") || activeLesson.content.startsWith("http") || /\.(docx|doc|xlsx|xls|pptx|ppt|zip|rar|txt|png|jpg|jpeg)$/i.test(activeLesson.content)) ? (
                <div className="w-full min-h-[350px] bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl flex flex-col items-center justify-center p-8 text-center space-y-4">
                  <div className="w-20 h-20 rounded-2xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-center text-blue-400">
                    <FileText size={40} />
                  </div>
                  <h3 className="text-xl font-bold text-white">{activeLesson.title}</h3>
                  <p className="text-sm text-slate-400 max-w-md">
                    Bài học này đi kèm tài liệu học tập. Bạn có thể tải xuống tài liệu ở liên kết bên dưới.
                  </p>
                  <a
                    href={getFileUrl(activeLesson.content)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-md active:scale-95 hover:scale-[1.02]"
                  >
                    <span>Tải xuống tài liệu học tập</span>
                  </a>
                </div>
              ) : (
                <div className="w-full min-h-[350px] bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-2xl overflow-y-auto max-h-[500px]">
                  <h3 className="text-xl font-bold text-white mb-4 border-b border-slate-800 pb-3 flex items-center gap-2">
                    <FileText className="text-blue-500" size={20} />
                    {activeLesson.title}
                  </h3>
                  <div className="text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {activeLesson.content || "Nội dung bài học dạng tài liệu đang được cập nhật."}
                  </div>
                </div>
              )
            ) : (
              <div className="w-full aspect-video bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl relative">
                {videoLoading && activeLesson.videoUrl && !youtubeEmbedUrl && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 backdrop-blur-[4px] z-25 transition-all duration-300">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
                      <p className="text-xs text-slate-400 font-medium tracking-wide">Đang tải luồng video...</p>
                    </div>
                  </div>
                )}
                {activeLesson.videoUrl ? (
                  youtubeEmbedUrl ? (
                    <iframe
                      className="w-full h-full"
                      src={youtubeEmbedUrl}
                      title={activeLesson.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    ></iframe>
                  ) : (
                    <div className="w-full h-full flex flex-col justify-between">
                      <div className="flex-1 bg-black relative flex items-center justify-center min-h-0">
                        <video 
                          ref={videoRef}
                          id="main-video-player"
                          src={activeLesson.videoUrl.includes(".m3u8") ? undefined : getFileUrl(activeLesson.videoUrl)} 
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
                          onLoadedMetadata={(e) => {
                            handleVideoLoadedMetadata(e);
                            e.target.playbackRate = playbackSpeed;
                          }}
                          onTimeUpdate={handleVideoTimeUpdate}
                          className="w-full h-full object-contain"
                          poster="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1000"
                        ></video>

                        {/* Interactive Quiz Overlay */}
                        {currentVideoQuiz && (
                          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-30 animate-in fade-in zoom-in-95 duration-200">
                            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 max-w-lg w-full shadow-2xl flex flex-col space-y-4 text-left">
                              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                                <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                                  Câu hỏi tương tác ({formatTime(currentVideoQuiz.timestamp || 0)})
                                </span>
                                <span className="text-xs text-slate-500 font-medium truncate max-w-[200px]">Bài học: {activeLesson.title}</span>
                              </div>
                              
                              <p className="text-slate-100 font-semibold text-sm leading-relaxed">
                                {currentVideoQuiz.question}
                              </p>
                              
                              <div className="grid grid-cols-1 gap-2 pt-1 text-xs">
                                {currentVideoQuiz.options.map((opt, oIdx) => {
                                  const isSelected = currentVideoQuiz.selectedOption === oIdx;
                                  const isCorrect = oIdx === currentVideoQuiz.correctAnswer;
                                  const isSubmitted = currentVideoQuiz.isSubmitted;
                                  
                                  let optStyle = "bg-slate-950 border-slate-850 hover:bg-slate-800 text-slate-350";
                                  if (isSubmitted) {
                                    if (isSelected) {
                                      optStyle = isCorrect
                                        ? "bg-emerald-500/10 border-emerald-500 text-emerald-300"
                                        : "bg-red-500/10 border-red-500 text-red-300";
                                    } else if (isCorrect) {
                                      optStyle = "bg-emerald-500/10 border-emerald-500/50 text-emerald-450";
                                    } else {
                                      optStyle = "bg-slate-950/40 border-slate-900 text-slate-600 opacity-60";
                                    }
                                  }
                                  
                                  return (
                                    <button
                                      key={oIdx}
                                      disabled={isSubmitted}
                                      onClick={() => handleAnswerVideoQuiz(oIdx)}
                                      className={`w-full text-left p-3 rounded-xl border font-medium transition flex items-center gap-2.5 active:scale-99 ${optStyle}`}
                                    >
                                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                        isSelected 
                                          ? (isSubmitted 
                                              ? (isCorrect ? "bg-emerald-500 text-white" : "bg-red-500 text-white") 
                                              : "bg-blue-500 text-white")
                                          : "bg-slate-800 text-slate-450"
                                      }`}>
                                        {String.fromCharCode(65 + oIdx)}
                                      </span>
                                      <span>{opt}</span>
                                    </button>
                                  );
                                })}
                              </div>
                              
                              {currentVideoQuiz.isSubmitted && (
                                <div className="space-y-3 pt-2">
                                  {currentVideoQuiz.explanation && (
                                    <div className="bg-slate-950/60 p-3 rounded-lg text-xs text-slate-400 border-l-2 border-blue-500">
                                      <strong className="text-slate-300 block mb-1">Giải thích:</strong>
                                      {currentVideoQuiz.explanation}
                                    </div>
                                  )}
                                  <div className="flex justify-end">
                                    <button
                                      onClick={handleContinueVideo}
                                      className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-md active:scale-95 flex items-center gap-1.5"
                                    >
                                      <span>Tiếp tục học</span>
                                      <ChevronRight size={14} />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                        
                        {/* Video Quiz Ended Summary Overlay */}
                        {videoQuizEnded && (
                          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 z-30 animate-in fade-in zoom-in-95 duration-200">
                            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl flex flex-col items-center text-center space-y-4">
                              <span className="text-4xl animate-bounce">🎉</span>
                              <h3 className="text-lg font-bold text-white">Hoàn thành bài giảng!</h3>
                              
                              {(() => {
                                const totalQuestions = activeLesson.videoQuestions?.length || 0;
                                const answers = Object.values(videoQuizAnswers);
                                const correctCount = answers.filter(a => a.isCorrect).length;
                                
                                let stars = 1; // 1 star minimum for completion
                                if (correctCount === totalQuestions && totalQuestions > 0) {
                                  stars = 3;
                                } else if (correctCount >= Math.ceil(totalQuestions / 2)) {
                                  stars = 2;
                                }
                                
                                return (
                                  <div className="space-y-3">
                                    <div className="flex items-center justify-center gap-1.5">
                                      {[...Array(3)].map((_, i) => (
                                        <Star
                                          key={i}
                                          size={24}
                                          className={i < stars ? "text-amber-400 fill-amber-400" : "text-slate-700"}
                                        />
                                      ))}
                                    </div>
                                    <p className="text-sm text-slate-400">
                                      Bạn đã trả lời đúng <strong className="text-slate-200">{correctCount} / {totalQuestions}</strong> câu hỏi tương tác.
                                    </p>
                                    <span className="inline-block px-3 py-1 bg-amber-500/10 text-amber-450 border border-amber-500/20 rounded-full text-xs font-bold uppercase tracking-wider">
                                      Đạt {stars} Sao
                                    </span>
                                  </div>
                                );
                              })()}
                              
                              <div className="flex gap-3 pt-2 w-full">
                                <button
                                  onClick={() => {
                                    setVideoQuizEnded(false);
                                    setIsReviewing(true);
                                    setPromptedQuestions({});
                                    setVideoQuizAnswers({});
                                    const lessonId = activeLesson.id || activeLesson._id;
                                    localStorage.removeItem(`prompted_${userId}_${courseId}_${lessonId}`);
                                    localStorage.removeItem(`answers_${userId}_${courseId}_${lessonId}`);
                                    const video = videoRef.current;
                                    if (video) {
                                      video.currentTime = 0;
                                      video.play().catch(() => {});
                                    }
                                  }}
                                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-800 hover:bg-slate-850 text-slate-200 text-xs font-bold transition active:scale-95"
                                >
                                  Xem lại / Làm lại
                                </button>
                                <button
                                  onClick={async () => {
                                    setVideoQuizEnded(false);
                                    const totalQuestions = activeLesson.videoQuestions?.length || 0;
                                    const correctCount = Object.values(videoQuizAnswers).filter(a => a.isCorrect).length;
                                    let stars = 1;
                                    if (correctCount === totalQuestions && totalQuestions > 0) {
                                      stars = 3;
                                    } else if (correctCount >= Math.ceil(totalQuestions / 2)) {
                                      stars = 2;
                                    }
                                    
                                    await handleToggleCompleteWithScore(activeLesson.id, stars, correctCount, totalQuestions);
                                    toast.success(`Đã lưu tiến độ học tập với ${stars} sao!`);
                                    
                                    if (nextLesson) {
                                      handleSelectLesson(nextLesson);
                                    }
                                  }}
                                  className="flex-1 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-md active:scale-95"
                                >
                                  Hoàn thành
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* CUSTOM VIDEO CONTROLS BAR (SPEED & QUALITY) */}
                      <div className="bg-slate-900/95 border-t border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-4 shrink-0 z-10 select-none">
                        {/* Speed Adjuster */}
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tốc độ phát:</span>
                          <div className="flex bg-slate-950 p-0.5 rounded-xl border border-slate-800/80">
                            {[0.5, 1, 1.25, 1.5, 2].map((speed) => (
                              <button
                                key={speed}
                                onClick={() => {
                                  const video = document.getElementById("main-video-player");
                                  if (video) {
                                    video.playbackRate = speed;
                                    setPlaybackSpeed(speed);
                                  }
                                }}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all active:scale-95 ${
                                  playbackSpeed === speed
                                    ? "bg-blue-600 text-white shadow-sm"
                                    : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                                }`}
                              >
                                {speed}x
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Quality Switcher */}
                        {course?.type !== "zoom" && (
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Chất lượng:</span>
                            {videoQualities.length > 0 && videoQualities.some(q => q.height > 0) ? (
                              <div className="flex bg-slate-950 p-0.5 rounded-xl border border-slate-800/80">
                                <button
                                  onClick={() => {
                                    const video = videoRef.current;
                                    if (video && video.hlsInstance) {
                                      video.hlsInstance.currentLevel = -1;
                                      setCurrentQualityIndex(-1);
                                    }
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all active:scale-95 ${
                                    currentQualityIndex === -1
                                      ? "bg-blue-600 text-white shadow-sm"
                                      : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                                  }`}
                                >
                                  Tự động
                                </button>
                                
                                {videoQualities.map((quality) => (
                                  <button
                                    key={quality.index}
                                    onClick={() => {
                                      const video = videoRef.current;
                                      if (video && video.hlsInstance) {
                                        video.hlsInstance.currentLevel = quality.index;
                                        setCurrentQualityIndex(quality.index);
                                      }
                                    }}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all active:scale-95 ${
                                      currentQualityIndex === quality.index
                                        ? "bg-blue-600 text-white shadow-sm"
                                        : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                                    }`}
                                  >
                                    {quality.height}p
                                  </button>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs font-semibold text-slate-500 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800/60 flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                {activeLesson.videoUrl?.includes(".m3u8") ? "Tự động (Luồng HLS)" : "Tự động (Chất lượng gốc MP4)"}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                ) ) : course?.type === "zoom" ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-5 bg-slate-950/60 backdrop-blur-md">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-450 animate-pulse">
                      <span className="text-3xl">🟢</span>
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-bold text-white">Lớp học Trực tuyến qua Google Meet</h3>
                      <p className="text-slate-400 text-sm max-w-md mx-auto">
                        Bài học "{activeLesson.title}" đang hoặc sắp được giảng dạy trực tiếp qua Google Meet. Nhấp vào nút dưới đây để truy cập phòng học trực tiếp.
                      </p>
                    </div>
                    {course?.meetLink ? (
                      <a
                        href={course.meetLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-650 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-md active:scale-95 hover:scale-[1.02]"
                      >
                        <span>Tham gia lớp học qua Google Meet</span>
                      </a>
                    ) : (
                      <div className="bg-slate-800/80 px-4 py-2.5 rounded-lg border border-slate-700/50 text-slate-400 text-xs font-semibold max-w-xs mx-auto">
                        Liên kết Google Meet chưa được giảng viên cập nhật. Vui lòng liên hệ giảng viên!
                      </div>
                    )}
                    <div className="text-xs text-slate-500 border-t border-slate-800/80 pt-3 w-full max-w-sm mx-auto">
                      📅 <b>Lịch học:</b> {course?.schedule || "Chưa có lịch"}
                    </div>
                  </div>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center mb-2">
                      <FileText className="text-slate-500" size={32} />
                    </div>
                    <h3 className="text-xl font-bold text-white">Chưa tải lên video bài giảng</h3>
                    <p className="text-slate-400 text-sm max-w-sm">
                      Giảng viên chưa tải video bài giảng cho bài học này. Vui lòng quay lại sau.
                    </p>
                  </div>
                )}
              </div>
            )
          ) : (
            <div className="w-full aspect-video bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl relative flex items-center justify-center text-slate-400">
              Vui lòng chọn bài học từ danh sách bên phải.
            </div>
          )}

          {/* LESSON METADATA */}
          {activeLesson && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1.5">
                    {activeLesson.isPreview && (
                      <span className="text-[10px] font-bold text-emerald-450 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 uppercase tracking-wider">Học thử miễn phí</span>
                    )}
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{activeLesson.lessonType || "Video"}</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-white break-words line-clamp-2" title={activeLesson.title}>
                    {activeLesson.title}
                  </h2>
                </div>
                
                <div className="flex flex-wrap items-center gap-3 shrink-0">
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
                    <>
                      {completedLessons.includes(activeLesson.id) ? (
                        <div className="flex items-center gap-2 font-bold py-2.5 px-5 rounded-xl border bg-emerald-500/10 text-emerald-455 border-emerald-500/30 text-sm select-none">
                          <CheckCircle2 size={16} className="text-emerald-500" />
                          <span>Đã hoàn thành</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 font-bold py-2.5 px-5 rounded-xl border bg-slate-950 text-slate-500 border-slate-900/60 text-sm select-none" title="Hoàn thành tự động theo tiến độ bài học">
                          <PlayCircle size={16} className="text-slate-500 animate-pulse" />
                          <span>Chưa hoàn thành</span>
                        </div>
                      )}

                      <button
                        onClick={() => {
                          setShowQAModal(true);
                          loadQA();
                        }}
                        className="flex items-center gap-2 font-bold py-2.5 px-5 rounded-xl border border-slate-800 bg-slate-950 hover:bg-slate-800 text-slate-300 transition-all text-sm shrink-0 active:scale-95"
                        title="Hỏi câu hỏi cho giáo viên"
                      >
                        <MessageCircle size={16} />
                        <span>❓ Hỏi đáp</span>
                      </button>
                    </>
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
                  {activeLesson.lessonType === "quiz" || activeLesson.type === "quiz" ? (
                    <p className="text-sm text-slate-400 italic">Bài tập trắc nghiệm tương tác giúp kiểm tra và củng cố kiến thức bài học.</p>
                  ) : activeLesson.lessonType === "article" || activeLesson.type === "article" ? (
                    activeLesson.content.startsWith("/api") || activeLesson.content.startsWith("http") ? (
                      <p className="text-sm text-slate-400 italic">Bài học này đi kèm tài liệu học tập. Vui lòng xem hoặc tải về từ bảng phía trên.</p>
                    ) : (
                      <p>{activeLesson.content}</p>
                    )
                  ) : (
                    <p>{activeLesson.content}</p>
                  )}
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
                                isCompleted ? (
                                  <CheckSquare size={16} className="text-emerald-500 fill-emerald-500/10 mt-0.5 shrink-0 select-none" />
                                ) : (
                                  <Square size={16} className="text-slate-500 mt-0.5 shrink-0 select-none" />
                                )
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
                                  <span className="text-xs text-slate-500">
                                    {(lesson.type === "video" || lesson.lessonType === "video") ? (
                                      course?.type === "zoom" ? "Lớp học Google Meet" : "Video bài giảng"
                                    ) : (lesson.type === "quiz" || lesson.lessonType === "quiz") ? (
                                      "Bài tập trắc nghiệm"
                                    ) : (
                                      "Tài liệu học tập"
                                    )}
                                  </span>
                                </div>
                                {(() => {
                                  const progressDetail = lessonProgressDetails.find(d => d.lessonId === lesson.id || d.lessonId === lesson._id);
                                  const stars = progressDetail ? progressDetail.stars : 0;
                                  if (stars > 0) {
                                    return (
                                      <div className="flex items-center gap-0.5 mt-1 bg-slate-900/50 px-1.5 py-0.5 rounded border border-slate-800/85 w-fit">
                                        {[...Array(3)].map((_, starIdx) => (
                                          <Star
                                            key={starIdx}
                                            size={10}
                                            className={starIdx < stars ? "text-amber-400 fill-amber-400 animate-pulse" : "text-slate-700"}
                                          />
                                        ))}
                                      </div>
                                    );
                                  }
                                  return null;
                                })()}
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

      {/* Q&A Modal */}
      {showQAModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl mx-4 border border-slate-800 flex flex-col max-h-[80vh]">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between shrink-0">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <MessageCircle size={20} />
                ❓ Hỏi đáp với giảng viên
              </h3>
              <button
                onClick={() => setShowQAModal(false)}
                className="text-slate-400 hover:text-white transition text-xl"
              >
                ✕
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto flex flex-col">
              {/* Ask Question Form */}
              <div className="p-6 border-b border-slate-800 shrink-0 bg-slate-950/50">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wide block mb-3">
                  Đặt câu hỏi của bạn
                </label>
                <div className="flex flex-col gap-3">
                  <textarea
                    value={qaQuestion}
                    onChange={(e) => setQaQuestion(e.target.value)}
                    placeholder="Bạn có thắc mắc gì về bài học này? Hãy đặt câu hỏi để được giảng viên giải đáp..."
                    rows={4}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  />
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => setShowQAModal(false)}
                      className="px-4 py-2 rounded-lg border border-slate-800 text-slate-300 hover:bg-slate-800 text-sm font-semibold transition"
                    >
                      Hủy
                    </button>
                    <button
                      onClick={handleSubmitQA}
                      disabled={submittingQA || !qaQuestion.trim()}
                      className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold transition flex items-center gap-2 active:scale-95"
                    >
                      {submittingQA ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          <span>Đang gửi...</span>
                        </>
                      ) : (
                        <>
                          <Send size={16} />
                          <span>Gửi câu hỏi</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Q&A List */}
              <div className="flex-1 p-6 space-y-3">
                {qaLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
                  </div>
                ) : qaList.length === 0 ? (
                  <div className="text-center py-8 text-slate-400">
                    <p className="text-sm">Chưa có câu hỏi nào cho khóa học này.</p>
                  </div>
                ) : (
                  qaList.map((qa) => (
                    <div key={qa._id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
                      {/* Question */}
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-600/20 flex items-center justify-center text-xs font-bold text-blue-400 shrink-0 mt-0.5">
                          {qa.student?.charAt(0) || "?"}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-slate-200">{qa.student}</span>
                            {qa.isOwner && (
                              <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-xs font-semibold border border-blue-500/20">
                                Bạn
                              </span>
                            )}
                            <span className="text-xs text-slate-500">
                              {qa.lesson && `📖 ${qa.lesson}`}
                            </span>
                          </div>
                          <p className="text-sm text-slate-300 mt-1 leading-relaxed">{qa.question}</p>
                        </div>
                      </div>

                      {/* Answer */}
                      {qa.answered ? (
                        <div className="mt-3 ml-11 bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3">
                          <p className="text-xs font-bold text-emerald-400 mb-1">👨‍🏫 Trả lời từ giáo viên:</p>
                          <p className="text-sm text-slate-300">{qa.answer}</p>
                        </div>
                      ) : (
                        <div className="mt-2 ml-11">
                          <span className="inline-flex items-center px-2 py-1 rounded-lg bg-amber-500/10 text-amber-400 text-xs font-semibold border border-amber-500/20">
                            ⏳ Chờ giáo viên trả lời
                          </span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CourseLearningPage;
