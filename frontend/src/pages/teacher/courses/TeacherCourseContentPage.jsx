import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import TeacherSidebar from "../components/TeacherSidebar";
import teacherAPI from "../../../services/teacherAPI";

const TYPE_ICON = { video: "🎬", quiz: "📝", article: "📄", doc: "📄" };

export default function TeacherCourseContentPage() {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const { slug } = useParams();
  const courseId = slug;

  const [course, setCourse] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedChapter, setExpandedChapter] = useState(null);
  const [showAddLesson, setShowAddLesson] = useState(null);
  const [newLesson, setNewLesson] = useState({ title: "", type: "video", questions: [], videoQuestions: [], duration: "", isPreview: false });

  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  const [editingLessonId, setEditingLessonId] = useState(null);
  const [editLessonForm, setEditLessonForm] = useState({ title: "", type: "video", questions: [], videoQuestions: [], duration: "", isPreview: false });

  const [showQuizModal, setShowQuizModal] = useState(false);
  const [quizModalTarget, setQuizModalTarget] = useState(null); // 'new' | 'edit'
  const [quizQuestions, setQuizQuestions] = useState([]);

  // Guard
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  const role = user?.role?.toLowerCase();
  if (role !== "teacher" && role !== "admin") return <Navigate to="/" replace />;

  const fetchCourseDetail = useCallback(async () => {
    try {
      const res = await teacherAPI.getCourses();
      if (res.success) {
        const found = res.data.find((c) => c._id === courseId || c.slug === courseId);
        if (found) {
          setCourse(found);
        } else {
          alert("Không tìm thấy khóa học này!");
          navigate("/teacher/courses");
        }
      }
    } catch (err) {
      console.error("Lỗi lấy thông tin khóa học:", err);
    }
  }, [courseId, navigate]);

  const fetchSections = useCallback(async () => {
    try {
      const res = await teacherAPI.getCourseSections(courseId);
      if (res.success) {
        setChapters(res.data);
        if (res.data.length > 0 && !expandedChapter) {
          setExpandedChapter(res.data[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [courseId, expandedChapter]);

  useEffect(() => {
    fetchCourseDetail();
    fetchSections();
  }, [fetchCourseDetail, fetchSections]);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const addLesson = async (sectionId) => {
    if (!newLesson.title) return;
    setUploading(true);
    try {
      let fileUrl = "";
      if (selectedFile && newLesson.type !== "quiz") {
        const uploadRes = await teacherAPI.uploadFile(selectedFile, newLesson.type === "video" ? "video" : "document");
        if (uploadRes.success) {
          fileUrl = uploadRes.url;
        } else {
          alert("Lỗi tải lên tệp: " + uploadRes.message);
          setUploading(false);
          return;
        }
      }

      const payload = {
        sectionId,
        title: newLesson.title,
        type: newLesson.type,
        isPreview: newLesson.isPreview || false,
      };

      if (newLesson.type === "video") {
        payload.videoUrl = fileUrl;
        payload.videoQuestions = newLesson.videoQuestions || [];
        payload.duration = newLesson.duration || "";
      } else if (newLesson.type === "quiz") {
        payload.content = JSON.stringify(newLesson.questions || []);
      } else {
        payload.content = fileUrl;
      }

      const res = await teacherAPI.createLesson(payload);
      if (res.success) {
        fetchSections();
        setNewLesson({ title: "", type: "video", questions: [], videoQuestions: [], duration: "" });
        setSelectedFile(null);
        setShowAddLesson(null);
      }
    } catch (err) {
      alert("Lỗi thêm bài học: " + (err.response?.data?.message || err.message));
    } finally {
      setUploading(false);
    }
  };

  const startEditLesson = (lesson) => {
    let questions = [];
    if ((lesson.type || lesson.lessonType) === "quiz" && lesson.content) {
      try {
        questions = JSON.parse(lesson.content);
      } catch (err) {
        console.error("Failed to parse quiz questions:", err);
      }
    }
    setEditingLessonId(lesson.id);
    setEditLessonForm({
      title: lesson.title,
      type: lesson.type || "video",
      videoUrl: lesson.videoUrl || "",
      content: lesson.content || "",
      questions: questions,
      videoQuestions: lesson.videoQuestions || [],
      duration: lesson.duration || "",
      isPreview: lesson.isPreview || false,
    });
    setSelectedFile(null);
  };

  const saveEditedLesson = async (lessonId) => {
    if (!editLessonForm.title) return;
    setUploading(true);
    try {
      let payload = { ...editLessonForm };
      delete payload.questions;

      if (editLessonForm.type === "quiz") {
        payload.content = JSON.stringify(editLessonForm.questions || []);
        payload.videoUrl = "";
      } else if (selectedFile) {
        const uploadRes = await teacherAPI.uploadFile(selectedFile, editLessonForm.type === "video" ? "video" : "document");
        if (uploadRes.success) {
          if (editLessonForm.type === "video") {
            payload.videoUrl = uploadRes.url;
            payload.content = "";
          } else {
            payload.content = uploadRes.url;
            payload.videoUrl = "";
          }
        } else {
          alert("Lỗi tải tệp: " + uploadRes.message);
          setUploading(false);
          return;
        }
      }

      const res = await teacherAPI.updateLesson(lessonId, payload);
      if (res.success) {
        fetchSections();
        setEditingLessonId(null);
        setSelectedFile(null);
      }
    } catch (err) {
      alert("Lỗi sửa bài học: " + (err.response?.data?.message || err.message));
    } finally {
      setUploading(false);
    }
  };

  const handleSaveQuiz = (updatedQuestions) => {
    if (quizModalTarget === "new") {
      setNewLesson({ ...newLesson, questions: updatedQuestions });
    } else if (quizModalTarget === "edit") {
      setEditLessonForm({ ...editLessonForm, questions: updatedQuestions });
    } else if (quizModalTarget === "new_video") {
      setNewLesson({ ...newLesson, videoQuestions: updatedQuestions });
    } else if (quizModalTarget === "edit_video") {
      setEditLessonForm({ ...editLessonForm, videoQuestions: updatedQuestions });
    }
    setShowQuizModal(false);
  };

  const removeLesson = async (lessonId) => {
    if (!confirm("Bạn chắc chắn muốn xóa bài học này?")) return;
    try {
      const res = await teacherAPI.deleteLesson(lessonId);
      if (res.success) {
        fetchSections();
      }
    } catch (err) {
      alert("Lỗi xóa bài học: " + (err.response?.data?.message || err.message));
    }
  };

  const addChapter = async () => {
    const title = prompt("Tên chương mới:");
    if (!title) return;
    try {
      const res = await teacherAPI.createSection({
        courseId: course?._id || courseId,
        title,
        orderIndex: chapters.length + 1
      });
      if (res.success) {
        fetchSections();
      }
    } catch (err) {
      alert("Lỗi thêm chương: " + (err.response?.data?.message || err.message));
    }
  };

  const removeSection = async (sectionId) => {
    if (!confirm("Xóa chương này sẽ xóa toàn bộ bài học bên trong. Bạn chắc chắn chứ?")) return;
    try {
      const res = await teacherAPI.deleteSection(sectionId);
      if (res.success) {
        fetchSections();
      }
    } catch (err) {
      alert("Lỗi xóa chương: " + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <TeacherSidebar activeTab="courses" />

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header
          className="sticky top-0 z-30 flex items-center justify-between px-8 py-4 bg-white border-b border-gray-100"
          style={{ boxShadow: "0 2px 20px rgba(0,0,0,0.06)" }}
        >
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/teacher/courses")}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-all text-sm font-medium"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Quay lại
            </button>
            <div className="w-px h-6 bg-gray-200" />
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                📖 Quản lý nội dung học tập
              </h1>
              <p className="text-xs text-gray-400 mt-0.5">
                {course ? course.title : "Đang tải..."}
              </p>
            </div>
          </div>

          <div>
            <button
              onClick={addChapter}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-semibold hover:brightness-110 transition shadow-md"
              style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
            >
              + Thêm chương mới
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-8 max-w-5xl w-full mx-auto">
          {loading ? (
            <div className="flex items-center justify-center min-h-[300px]">
              <div className="flex flex-col items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full border-4 border-t-transparent animate-spin"
                  style={{ borderColor: "#06b6d4 transparent transparent transparent" }}
                />
                <p className="text-sm text-gray-400">Đang tải nội dung...</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-gray-800 text-lg">Cấu trúc bài học</h3>
                  <p className="text-sm text-gray-500">
                    {chapters.length} chương · {chapters.reduce((a, c) => a + (c.lessons?.length || 0), 0)} bài học
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {chapters.map((ch, ci) => (
                  <div key={ch.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    {/* Chapter Header */}
                    <div
                      className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50/50 transition text-left"
                    >
                      <button
                        onClick={() => setExpandedChapter(expandedChapter === ch.id ? null : ch.id)}
                        className="flex flex-1 items-center gap-3"
                      >
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                          style={{ background: "linear-gradient(135deg,#06b6d4,#3b82f6)" }}
                        >
                          {ci + 1}
                        </span>
                        <span className="font-semibold text-gray-800 text-sm">{ch.title}</span>
                        <span className="text-xs text-gray-400">{(ch.lessons || []).length} bài</span>
                        <span className="text-gray-400 text-xs">{expandedChapter === ch.id ? "▲" : "▼"}</span>
                      </button>
                      <button
                        onClick={() => removeSection(ch.id)}
                        className="text-xs text-red-500 hover:text-red-700 transition px-2"
                        title="Xóa chương này"
                      >
                        Xóa chương
                      </button>
                    </div>

                    {/* Lessons */}
                    {expandedChapter === ch.id && (
                      <div className="border-t border-gray-100">
                        {(ch.lessons || []).map((lesson, li) => (
                          <div key={lesson.id}>
                            {editingLessonId === lesson.id ? (
                              /* Edit Lesson Form inline */
                              <div className="px-8 py-4 bg-gray-50 border-b border-gray-100 flex flex-col gap-3">
                                <div className="flex items-center gap-3">
                                  <input
                                    value={editLessonForm.title}
                                    onChange={(e) => setEditLessonForm({ ...editLessonForm, title: e.target.value })}
                                    placeholder="Tên bài học..."
                                    className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
                                  />

                                  <select
                                    value={editLessonForm.type}
                                    onChange={(e) => {
                                      setEditLessonForm({ ...editLessonForm, type: e.target.value });
                                      setSelectedFile(null);
                                    }}
                                    className="border border-gray-200 rounded-lg px-2 py-2 text-sm bg-white focus:outline-none"
                                  >
                                    <option value="video">Video</option>
                                    <option value="quiz">Quiz</option>
                                    <option value="article">Tài liệu</option>
                                  </select>
                                </div>

                                {editLessonForm.type !== "quiz" ? (
                                  <div className="flex flex-col gap-3 bg-white p-3 rounded-lg border border-gray-100">
                                    {(editLessonForm.videoUrl || editLessonForm.content) && (
                                      <div className="mb-1 text-xs text-gray-500 truncate max-w-lg">
                                        📄 Tệp hiện tại: <a href={editLessonForm.videoUrl || editLessonForm.content} target="_blank" rel="noreferrer" className="text-cyan-600 hover:underline">{editLessonForm.videoUrl || editLessonForm.content}</a>
                                      </div>
                                    )}
                                    <div className="flex items-center gap-3 text-xs">
                                      <label className="font-semibold text-gray-600">Thay đổi tệp đính kèm:</label>
                                      <input
                                        type="file"
                                        accept={editLessonForm.type === "video" ? "video/*" : ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"}
                                        onChange={handleFileChange}
                                        className="text-xs text-gray-500"
                                      />
                                      {selectedFile && (
                                        <button type="button" onClick={() => setSelectedFile(null)} className="text-[10px] text-red-500 font-bold hover:underline">Hủy chọn</button>
                                      )}
                                    </div>
                                    {editLessonForm.type === "video" && (
                                      <div className="flex items-center gap-3 border-t border-gray-100 pt-3 text-xs">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setQuizModalTarget("edit_video");
                                            setQuizQuestions(editLessonForm.videoQuestions || []);
                                            setShowQuizModal(true);
                                          }}
                                          className="px-4 py-2 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-700 text-xs font-semibold hover:bg-cyan-100 transition flex items-center gap-1.5"
                                        >
                                          ⚙️ Thiết lập câu hỏi tương tác video ({editLessonForm.videoQuestions?.length || 0} câu)
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div className="flex flex-col gap-1.5 text-xs text-gray-600 bg-white p-3 rounded-lg border border-gray-100">
                                    <div className="flex items-center gap-3">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setQuizModalTarget("edit");
                                          setQuizQuestions(editLessonForm.questions || []);
                                          setShowQuizModal(true);
                                        }}
                                        className="px-4 py-2 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-700 text-xs font-semibold hover:bg-cyan-100 transition flex items-center gap-1.5"
                                      >
                                        ⚙️ Thiết lập câu hỏi Quiz ({editLessonForm.questions?.length || 0} câu)
                                      </button>
                                    </div>
                                  </div>
                                )}

                                 <div className="flex items-center gap-2 text-xs py-1">
                                   <input
                                     type="checkbox"
                                     id={`edit-preview-${lesson.id}`}
                                     checked={editLessonForm.isPreview || false}
                                     onChange={(e) => setEditLessonForm({ ...editLessonForm, isPreview: e.target.checked })}
                                     className="w-4 h-4 rounded text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                                   />
                                   <label htmlFor={`edit-preview-${lesson.id}`} className="font-semibold text-gray-700 cursor-pointer select-none">Cho phép học thử (Preview)</label>
                                 </div>

                                <div className="flex gap-2 justify-end">
                                  <button
                                    onClick={() => setEditingLessonId(null)}
                                    className="px-3.5 py-1.5 rounded-lg border border-gray-200 text-gray-500 text-xs font-semibold hover:bg-white transition"
                                    disabled={uploading}
                                  >
                                    Hủy
                                  </button>
                                  <button
                                    onClick={() => saveEditedLesson(lesson.id)}
                                    className="px-4 py-1.5 rounded-lg text-white text-xs font-semibold disabled:opacity-60 flex items-center gap-1.5"
                                    style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
                                    disabled={uploading || !editLessonForm.title}
                                  >
                                    {uploading ? (
                                      <>
                                        <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        Đang tải...
                                      </>
                                    ) : (
                                      "Lưu"
                                    )}
                                  </button>
                                </div>
                              </div>
                            ) : (
                              /* Display Lesson Item */
                              <div className="flex items-center gap-3 px-5 py-3 hover:bg-cyan-50/30 transition border-b border-gray-50 last:border-0">
                                <span className="text-gray-400 text-xs w-5 text-center">{li + 1}</span>
                                <span className="text-lg">{TYPE_ICON[lesson.type] || "📄"}</span>
                                <span className="flex-1 text-sm text-gray-700 flex items-center gap-2 flex-wrap">
                                  {lesson.title}
                                  {lesson.isPreview && (
                                    <span className="text-[10px] text-emerald-600 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider scale-90 select-none">Học thử</span>
                                  )}
                                </span>
                                <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-lg">
                                  {lesson.type === "article" ? "Tài liệu" : lesson.type}
                                </span>
                                {(lesson.videoUrl || lesson.content) && (
                                  <span className="text-xs text-gray-400 line-clamp-1 max-w-[150px]">
                                    🔗 {lesson.type === "video" ? "Video đã tải lên" : "Tệp đính kèm"}
                                  </span>
                                )}
                                {lesson.duration && lesson.duration !== "—" && (
                                  <span className="text-xs text-gray-400">⏱ {lesson.duration}</span>
                                )}
                                <div className="flex items-center gap-2 ml-1">
                                  <button
                                    onClick={() => startEditLesson(lesson)}
                                    className="text-xs text-blue-500 hover:text-blue-700 hover:underline px-1.5 transition"
                                  >
                                    Sửa
                                  </button>
                                  <button
                                    onClick={() => removeLesson(lesson.id)}
                                    className="text-xs text-red-400 hover:text-red-650 transition px-1.5"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}

                        {/* Add Lesson */}
                        {showAddLesson === ch.id ? (
                          <div className="px-5 py-4 bg-cyan-50 border-t border-cyan-100 flex flex-col gap-3">
                            <div className="flex items-center gap-3">
                              <input
                                value={newLesson.title}
                                onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })}
                                placeholder="Tên bài học..."
                                className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                              />

                              <select
                                value={newLesson.type}
                                onChange={(e) => {
                                  setNewLesson({ ...newLesson, type: e.target.value });
                                  setSelectedFile(null);
                                }}
                                className="border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none"
                              >
                                <option value="video">Video</option>
                                <option value="quiz">Quiz</option>
                                <option value="article">Tài liệu</option>
                              </select>
                            </div>

                            {/* File Upload Selector */}
                            {newLesson.type !== "quiz" ? (
                              <div className="flex flex-col gap-3 bg-white p-3 rounded-lg border border-gray-100 w-full">
                                <div className="flex items-center gap-3">
                                  <label className="text-xs font-semibold text-gray-600">
                                    {newLesson.type === "video" ? "Tải lên Video (Cloudflare R2):" : "Đính kèm tệp (pdf, word,...) :"}
                                  </label>
                                  <input
                                    type="file"
                                    accept={newLesson.type === "video" ? "video/*" : ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"}
                                    onChange={handleFileChange}
                                    className="text-xs text-gray-500"
                                  />
                                  {selectedFile && (
                                    <button
                                      type="button"
                                      onClick={() => setSelectedFile(null)}
                                      className="text-xs text-red-500 font-semibold"
                                    >
                                      Hủy chọn tệp
                                    </button>
                                  )}
                                </div>
                                {newLesson.type === "video" && (
                                  <div className="flex items-center gap-3 border-t border-gray-100 pt-3">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setQuizModalTarget("new_video");
                                        setQuizQuestions(newLesson.videoQuestions || []);
                                        setShowQuizModal(true);
                                      }}
                                      className="px-4 py-2 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-700 text-xs font-semibold hover:bg-cyan-100 transition flex items-center gap-1.5"
                                    >
                                      ⚙️ Thiết lập câu hỏi tương tác video ({newLesson.videoQuestions?.length || 0} câu)
                                    </button>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setQuizModalTarget("new");
                                    setQuizQuestions(newLesson.questions || []);
                                    setShowQuizModal(true);
                                  }}
                                  className="px-4 py-2 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-700 text-xs font-semibold hover:bg-cyan-100 transition flex items-center gap-1.5"
                                >
                                  ⚙️ Thiết lập câu hỏi Quiz ({newLesson.questions?.length || 0} câu)
                                </button>
                              </div>
                            )}

                             <div className="flex items-center gap-2 text-xs bg-white p-3 rounded-lg border border-gray-100 w-full">
                               <input
                                 type="checkbox"
                                 id="new-preview"
                                 checked={newLesson.isPreview || false}
                                 onChange={(e) => setNewLesson({ ...newLesson, isPreview: e.target.checked })}
                                 className="w-4 h-4 rounded text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                               />
                               <label htmlFor="new-preview" className="font-semibold text-gray-700 cursor-pointer select-none">Cho phép học thử (Preview)</label>
                             </div>

                            <div className="flex gap-2 justify-end mt-1">
                              <button
                                onClick={() => setShowAddLesson(null)}
                                className="px-3 py-2 rounded-lg border border-gray-200 text-gray-500 text-xs font-semibold hover:bg-white transition"
                                disabled={uploading}
                              >
                                Hủy
                              </button>
                              <button
                                onClick={() => addLesson(ch.id)}
                                className="px-4 py-2 rounded-lg text-white text-xs font-semibold disabled:opacity-60 flex items-center gap-1.5"
                                style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
                                disabled={uploading || !newLesson.title}
                              >
                                {uploading ? (
                                  <>
                                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    Đang tải...
                                  </>
                                ) : (
                                  "Thêm bài học"
                                )}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setShowAddLesson(ch.id);
                              setNewLesson({ title: "", type: "video", questions: [], videoQuestions: [], duration: "" });
                              setSelectedFile(null);
                            }}
                            className="w-full px-5 py-3 text-xs text-cyan-600 font-semibold hover:bg-cyan-50 transition text-left border-t border-gray-50"
                          >
                            + Thêm bài học
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      <QuizBuilderModal
        isOpen={showQuizModal}
        onClose={() => setShowQuizModal(false)}
        onSave={handleSaveQuiz}
        initialQuestions={quizQuestions}
        isVideo={quizModalTarget?.includes("video")}
      />
    </div>
  );
}

const parseTimestamp = (val) => {
  if (!val) return 0;
  const parts = val.toString().split(":");
  if (parts.length === 2) {
    const m = parseInt(parts[0], 10);
    const s = parseInt(parts[1], 10);
    if (!isNaN(m) && !isNaN(s)) {
      return m * 60 + s;
    }
  }
  const parsed = parseInt(val, 10);
  return isNaN(parsed) ? 0 : parsed;
};

const formatTime = (seconds) => {
  if (isNaN(seconds) || seconds < 0) return "00:00";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
};

function QuizBuilderModal({ isOpen, onClose, onSave, initialQuestions, isVideo }) {
  const [questions, setQuestions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (initialQuestions && Array.isArray(initialQuestions)) {
      setQuestions(JSON.parse(JSON.stringify(initialQuestions))); // deep copy
    } else {
      setQuestions([]);
    }
    setActiveIndex(0);
  }, [initialQuestions, isOpen]);

  if (!isOpen) return null;

  const handleAddQuestion = () => {
    const newQ = {
      question: "Câu hỏi mới",
      options: ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
      correctAnswer: 0,
      explanation: "",
    };
    if (isVideo) {
      newQ.timestamp = 10;
    }
    setQuestions([...questions, newQ]);
    setActiveIndex(questions.length);
  };

  const handleDeleteQuestion = (index, e) => {
    e.stopPropagation();
    const updated = questions.filter((_, i) => i !== index);
    setQuestions(updated);
    if (activeIndex >= updated.length) {
      setActiveIndex(Math.max(0, updated.length - 1));
    }
  };

  const handleUpdateQuestionField = (field, value) => {
    const updated = [...questions];
    updated[activeIndex][field] = value;
    setQuestions(updated);
  };

  const handleUpdateOption = (optIndex, value) => {
    const updated = [...questions];
    updated[activeIndex].options[optIndex] = value;
    setQuestions(updated);
  };

  const activeQ = questions[activeIndex];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 text-gray-800">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-cyan-600 to-blue-600 text-white flex items-center justify-between">
          <h3 className="font-bold text-lg flex items-center gap-2">
            {isVideo ? "🎬 Thiết lập câu hỏi tương tác Video" : "📝 Thiết lập bộ câu hỏi Quiz"} ({questions.length} câu)
          </h3>
          <button onClick={onClose} className="text-white hover:text-cyan-100 transition text-2xl font-bold">&times;</button>
        </div>

        {/* Body */}
        <div className="flex-1 flex overflow-hidden min-h-[400px]">
          {/* Left panel: List of questions */}
          <div className="w-1/3 border-r border-gray-100 overflow-y-auto p-4 flex flex-col justify-between bg-gray-50/50">
            <div className="space-y-2">
              {questions.map((q, idx) => (
                <div
                  key={idx}
                  onClick={() => setActiveIndex(idx)}
                  className={`flex items-center justify-between p-3 rounded-xl cursor-pointer border transition text-sm ${activeIndex === idx
                      ? "bg-cyan-50 border-cyan-300 text-cyan-750 font-semibold"
                      : "bg-white border-gray-200 hover:bg-gray-50 text-gray-755"
                    }`}
                >
                  <span className="truncate flex-1">
                    Câu {idx + 1}: {q.question || "(Trống)"} {isVideo && `(${formatTime(q.timestamp || 0)})`}
                  </span>
                  <button
                    onClick={(e) => handleDeleteQuestion(idx, e)}
                    className="text-xs text-red-400 hover:text-red-655 transition px-1 ml-2 font-bold"
                  >
                    ✕
                  </button>
                </div>
              ))}
              {questions.length === 0 && (
                <div className="text-center py-10 text-gray-400 text-xs italic">
                  Chưa có câu hỏi nào. Nhấn nút bên dưới để bắt đầu.
                </div>
              )}
            </div>

            <button
              onClick={handleAddQuestion}
              className="mt-4 w-full py-2.5 rounded-xl border-2 border-dashed border-cyan-300 text-cyan-600 text-sm font-semibold hover:bg-cyan-50/50 transition text-center"
            >
              + Thêm câu hỏi
            </button>
          </div>

          {/* Right panel: Edit question details */}
          <div className="w-2/3 p-6 overflow-y-auto bg-white">
            {activeQ ? (
              <div className="space-y-5">
                {isVideo && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-gray-755 mb-1.5 block">Thời điểm xuất hiện (MM:SS hoặc số giây) *</label>
                      <input
                        type="text"
                        value={activeQ.timeInput !== undefined ? activeQ.timeInput : formatTime(activeQ.timestamp || 0)}
                        onChange={(e) => {
                          const val = e.target.value;
                          const parsedSeconds = parseTimestamp(val);
                          const updated = [...questions];
                          updated[activeIndex].timestamp = parsedSeconds;
                          updated[activeIndex].timeInput = val; // track temp string value
                          setQuestions(updated);
                        }}
                        placeholder="Ví dụ: 01:30 hoặc 90"
                        className="w-full border border-gray-205 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                      />
                    </div>
                    <div className="flex items-end">
                      <span className="text-xs text-gray-500 font-semibold mb-2.5">
                        = {activeQ.timestamp || 0} giây ({formatTime(activeQ.timestamp || 0)})
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-xs font-bold text-gray-755 mb-1.5 block">Nội dung câu hỏi *</label>
                  <textarea
                    value={activeQ.question}
                    onChange={(e) => handleUpdateQuestionField("question", e.target.value)}
                    rows={3}
                    placeholder="Nhập nội dung câu hỏi trắc nghiệm..."
                    className="w-full border border-gray-205 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-bold text-gray-755 block">Các đáp án lựa chọn & Đánh dấu đáp án đúng *</label>
                  {activeQ.options.map((opt, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-3">
                      <input
                        type="radio"
                        name={`correctAnswer_${activeIndex}`}
                        checked={activeQ.correctAnswer === oIdx}
                        onChange={() => handleUpdateQuestionField("correctAnswer", oIdx)}
                        className="w-4 h-4 text-cyan-600 focus:ring-cyan-500 border-gray-300"
                      />
                      <span className="text-sm font-bold text-gray-450 w-4">
                        {String.fromCharCode(65 + oIdx)}
                      </span>
                      <input
                        value={opt}
                        onChange={(e) => handleUpdateOption(oIdx, e.target.value)}
                        placeholder={`Đáp án ${String.fromCharCode(65 + oIdx)}`}
                        className="flex-1 border border-gray-250 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-gray-50/20"
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-755 mb-1.5 block">Giải thích đáp án đúng (Không bắt buộc)</label>
                  <textarea
                    value={activeQ.explanation || ""}
                    onChange={(e) => handleUpdateQuestionField("explanation", e.target.value)}
                    rows={2}
                    placeholder="Giải thích vì sao đáp án này đúng để giúp học sinh ôn tập..."
                    className="w-full border border-gray-205 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  />
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-450">
                <span className="text-5xl mb-2">👈</span>
                <p className="text-sm font-medium">Vui lòng chọn hoặc thêm câu hỏi mới từ thanh bên trái</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-150 flex justify-end gap-3 bg-gray-50">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl border border-gray-250 text-gray-655 text-sm font-semibold hover:bg-white transition"
          >
            Hủy
          </button>
          <button
            onClick={() => onSave(questions.map(({ timeInput, ...rest }) => rest))}
            className="px-6 py-2 rounded-xl text-white text-sm font-semibold shadow-md hover:brightness-110 transition bg-gradient-to-r from-cyan-600 to-blue-600"
          >
            Lưu bộ câu hỏi
          </button>
        </div>
      </div>
    </div>
  );
}
