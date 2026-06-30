import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { Navbar, Footer } from "../components/common";
import { fetchBlogBySlug, submitBlogExercises } from "../services/blogAPI";
import { ArrowLeft, Calendar, User, BookOpen, CheckCircle2, XCircle, RefreshCw, LogIn, Award, Lightbulb } from "lucide-react";
import toast from "react-hot-toast";
import { getImageUrl } from "../util/imageUrl";

export default function BlogDetailPage() {
  const { slug } = useParams();
  const { isAuthenticated } = useSelector((state) => state.auth);

  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Quiz state
  const [userAnswers, setUserAnswers] = useState({}); // { [questionIndex]: optionIndex }
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizResults, setQuizResults] = useState(null); // Results returned from backend submit
  const [isRedoing, setIsRedoing] = useState(false);

  const loadBlogDetail = async () => {
    setLoading(true);
    try {
      const res = await fetchBlogBySlug(slug);
      if (res.success && res.data) {
        setBlog(res.data.blog);
        
        // If user already has a submission, load it
        if (res.data.userSubmission) {
          setQuizResults({
            isPreviouslySubmitted: true,
            score: res.data.userSubmission.score,
            totalQuestions: res.data.userSubmission.totalQuestions,
            answers: res.data.userSubmission.answers
          });
        } else {
          setQuizResults(null);
        }
        setUserAnswers({});
        setIsRedoing(false);
      }
    } catch (err) {
      console.error("Error loading blog details:", err);
      toast.error("Không thể tải thông tin bài viết");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBlogDetail();
  }, [slug, isAuthenticated]);

  const handleOptionSelect = (qIdx, optIdx) => {
    if (quizResults && !isRedoing) return; // quiz already submitted, cannot change
    setUserAnswers(prev => ({
      ...prev,
      [qIdx]: optIdx
    }));
  };

  const handleQuizSubmit = async () => {
    // Validate all questions answered
    const totalQ = blog.exercises.length;
    const answeredCount = Object.keys(userAnswers).length;
    
    if (answeredCount < totalQ) {
      toast.error("Vui lòng trả lời đầy đủ tất cả các câu hỏi!");
      return;
    }

    setSubmittingQuiz(true);
    try {
      // Map userAnswers object to sorted array of answers
      const answersArray = Array.from({ length: totalQ }, (_, i) => userAnswers[i]);
      
      const res = await submitBlogExercises(blog._id, answersArray);
      if (res.success && res.data) {
        setQuizResults(res.data);
        setIsRedoing(false);
        toast.success("Nộp bài thành công! Hãy xem điểm và lời giải chi tiết bên dưới.");
      }
    } catch (err) {
      console.error("Error submitting quiz:", err);
      toast.error(err.response?.data?.message || "Lỗi khi nộp bài");
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleRedo = () => {
    setIsRedoing(true);
    setUserAnswers({});
    setQuizResults(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col">
        <Navbar />
        <div className="flex-grow flex items-center justify-center py-24">
          <div className="w-10 h-10 border-4 border-[#ff4f5a] border-t-transparent rounded-full animate-spin"></div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col">
        <Navbar />
        <div className="flex-grow flex flex-col items-center justify-center py-24">
          <p className="text-slate-500 mb-4">Không tìm thấy bài viết này</p>
          <Link to="/blogs" className="text-[#ff4f5a] font-bold no-underline">Quay lại danh sách</Link>
        </div>
        <Footer />
      </div>
    );
  }

  const hasExercises = blog.exercises && blog.exercises.length > 0;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#1e293b] font-[Be_Vietnam_Pro,sans-serif] flex flex-col">
      <Navbar />

      <div className="container mx-auto px-16 max-md:px-8 max-sm:px-6 max-w-4xl py-12 flex-grow">
        
        {/* Back link */}
        <Link to="/blogs" className="inline-flex items-center gap-2 text-slate-500 hover:text-[#ff4f5a] font-bold text-sm no-underline mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Danh sách bài viết</span>
        </Link>

        {/* Blog Header */}
        <header className="mb-10">
          <span className="inline-block bg-[#ff4f5a]/10 text-[#ff4f5a] text-xs font-extrabold uppercase px-3 py-1 rounded-md mb-4 tracking-wider">
            {blog.category}
          </span>
          <h1 className="text-4xl max-sm:text-2xl font-black text-[#0f172a] leading-tight mb-6">
            {blog.title}
          </h1>

          <div className="flex items-center gap-6 text-slate-500 text-sm font-medium border-y border-slate-150 py-4">
            <span className="flex items-center gap-2">
              <User className="w-4 h-4 text-[#ff4f5a]" />
              <span className="text-[#0f172a] font-bold">{blog.author}</span>
            </span>
            <span className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span>{new Date(blog.createdAt).toLocaleDateString("vi-VN")}</span>
            </span>
            {hasExercises && (
              <span className="flex items-center gap-2 text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full text-xs font-bold border border-emerald-100">
                <Award className="w-4 h-4" />
                <span>Có bài tập thực hành</span>
              </span>
            )}
          </div>
        </header>

        {/* Thumbnail Image */}
        {blog.thumbnail && (
          <div className="rounded-3xl overflow-hidden aspect-video mb-10 shadow-sm border border-slate-150">
            <img src={getImageUrl(blog.thumbnail)} alt={blog.title} className="w-full h-full object-cover" />
          </div>
        )}

        {/* Content Body */}
        <article 
          className="prose prose-slate max-w-none mb-16 text-slate-700 leading-relaxed text-[16px] space-y-6"
          dangerouslySetInnerHTML={{ __html: blog.content }}
        />

        {/* Exercises Section */}
        {hasExercises && (
          <section className="bg-white rounded-3xl border border-slate-200/80 p-8 md:p-10 shadow-sm mb-12 relative overflow-hidden">
            
            {/* Background design */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#ff4f5a]/5 rounded-bl-full pointer-events-none"></div>

            <div className="flex items-center gap-3.5 mb-8 border-b border-slate-100 pb-5">
              <div className="w-10 h-10 bg-gradient-to-br from-[#ff4f5a] to-[#ff7e86] rounded-xl flex items-center justify-center text-white shadow-md">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-black text-[#0f172a]">Bài Tập Rèn Luyện</h3>
                <p className="text-xs text-slate-500 mt-0.5">Kiểm tra ngay mức độ tiếp thu kiến thức của bạn qua các câu hỏi sau.</p>
              </div>
            </div>

            {/* If NOT logged in */}
            {!isAuthenticated ? (
              <div className="text-center py-10 bg-slate-50/60 border border-slate-200 rounded-2xl p-6">
                <LogIn className="w-12 h-12 text-[#ff4f5a] mx-auto mb-4 animate-bounce" />
                <h4 className="font-extrabold text-[#0f172a] text-lg mb-2">Đăng nhập để làm bài tập</h4>
                <p className="text-slate-500 text-sm max-w-sm mx-auto mb-6">
                  Bạn cần tài khoản học viên để tiến hành làm bài tập rèn luyện, chấm điểm tự động và xem giải thích chi tiết.
                </p>
                <Link to="/login" className="inline-flex items-center gap-2 bg-gradient-to-r from-[#ff4f5a] to-[#ff7e86] hover:brightness-110 text-white font-bold px-7 py-3 rounded-xl border-none cursor-pointer text-sm shadow-md transition-all">
                  Đăng nhập ngay
                </Link>
              </div>
            ) : (
              /* If logged in */
              <div>
                
                {/* Score panel if already submitted */}
                {quizResults && !isRedoing && (
                  <div className="mb-10 bg-emerald-50/70 border border-emerald-200 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-4 text-center sm:text-left">
                      <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 text-2xl font-black">
                        {quizResults.score}/{quizResults.totalQuestions}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-emerald-950 text-base">Bài tập đã hoàn thành!</h4>
                        <p className="text-xs text-emerald-700 mt-0.5">
                          Tỷ lệ chính xác: {Math.round((quizResults.score / quizResults.totalQuestions) * 100)}%. Bạn có thể xem chi tiết đáp án bên dưới.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleRedo}
                      className="inline-flex items-center gap-2 bg-[#0f172a] hover:bg-slate-800 text-white font-bold px-5 py-3 rounded-xl border-none text-xs cursor-pointer shadow transition-all active:scale-95 whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Làm lại bài tập
                    </button>
                  </div>
                )}

                {/* Show quiz questions */}
                <div className="space-y-8">
                  {blog.exercises.map((ex, qIdx) => {
                    const selectedOpt = userAnswers[qIdx];
                    const isSubmitted = quizResults && !isRedoing;
                    
                    // Detail fields if submitted
                    const detailedResult = isSubmitted && quizResults.results ? quizResults.results[qIdx] : null;
                    const isCorrect = detailedResult ? detailedResult.isCorrect : false;
                    const correctAnsIdx = detailedResult ? detailedResult.correctAnswer : (isSubmitted && quizResults.answers ? quizResults.answers[qIdx] : null);

                    return (
                      <div 
                        key={ex._id || qIdx} 
                        className={`p-6 rounded-2xl border transition-all ${
                          isSubmitted
                            ? isCorrect
                              ? "bg-emerald-50/20 border-emerald-200"
                              : "bg-rose-50/15 border-rose-200"
                            : "bg-slate-50/50 border-slate-200/60"
                        }`}
                      >
                        <h4 className="font-extrabold text-[#0f172a] text-sm leading-snug mb-4 flex gap-2">
                          <span className="text-[#ff4f5a]">Câu {qIdx + 1}:</span>
                          <span>{ex.question}</span>
                        </h4>

                        {/* Options */}
                        <div className="space-y-2.5">
                          {ex.options.map((opt, optIdx) => {
                            const isSelected = isSubmitted 
                              ? (detailedResult ? detailedResult.userAnswer === optIdx : quizResults.answers[qIdx] === optIdx)
                              : selectedOpt === optIdx;

                            let optionStyle = "border-slate-200/80 bg-white hover:border-[#ff4f5a]/30";
                            if (isSelected) {
                              optionStyle = "border-[#ff4f5a] bg-[#ff4f5a]/5 text-[#ff4f5a] font-semibold";
                            }
                            
                            // Color scheme for submitted state
                            if (isSubmitted) {
                              if (optIdx === correctAnsIdx) {
                                optionStyle = "border-emerald-500 bg-emerald-500/10 text-emerald-800 font-bold";
                              } else if (isSelected && !isCorrect) {
                                optionStyle = "border-rose-500 bg-rose-50 text-rose-800 font-bold";
                              } else {
                                optionStyle = "border-slate-105 bg-slate-50 text-slate-450 opacity-60";
                              }
                            }

                            return (
                              <label
                                key={optIdx}
                                onClick={() => !isSubmitted && handleOptionSelect(qIdx, optIdx)}
                                className={`flex items-center gap-3.5 p-3.5 rounded-xl border text-sm transition-all ${
                                  !isSubmitted ? "cursor-pointer active:scale-[0.99]" : "cursor-default"
                                } ${optionStyle}`}
                              >
                                <input
                                  type="radio"
                                  name={`question_${qIdx}`}
                                  checked={isSelected}
                                  disabled={isSubmitted}
                                  onChange={() => {}}
                                  className="w-4 h-4 text-[#ff4f5a] focus:ring-[#ff4f5a] border-slate-300 shrink-0"
                                />
                                <span className="flex-1">{opt}</span>

                                {/* Icon indicators after submission */}
                                {isSubmitted && isSelected && (
                                  isCorrect ? (
                                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                                  ) : (
                                    <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                                  )
                                )}
                                {isSubmitted && optIdx === correctAnsIdx && !isSelected && (
                                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                                )}
                              </label>
                            );
                          })}
                        </div>

                        {/* Explanation Box */}
                        {isSubmitted && detailedResult && detailedResult.explanation && (
                          <div className="mt-4 bg-blue-50/50 border border-blue-200/60 rounded-xl p-4 flex gap-3 text-xs text-blue-900 animate-in fade-in slide-in-from-top-1 duration-300 font-sans">
                            <Lightbulb className="w-5 h-5 text-amber-500 shrink-0" />
                            <div>
                              <p className="font-extrabold text-[#032b53] mb-1">Lời giải chi tiết:</p>
                              <p className="leading-relaxed font-medium">{detailedResult.explanation}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Submission CTA */}
                {(!quizResults || isRedoing) && (
                  <div className="mt-10 border-t border-slate-100 pt-6 text-right">
                    <button
                      onClick={handleQuizSubmit}
                      disabled={submittingQuiz}
                      className="bg-gradient-to-r from-[#ff4f5a] to-[#ff7e86] hover:brightness-110 text-white font-bold px-8 py-3.5 rounded-xl border-none text-sm cursor-pointer shadow-md transition-all active:scale-95 disabled:opacity-50"
                    >
                      {submittingQuiz ? "Đang gửi bài..." : "Nộp bài làm"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </div>

      <Footer />
    </div>
  );
}
