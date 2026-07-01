import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import AdminSidebar from "./components/AdminSidebar";
import TeacherSidebar from "../teacher/components/TeacherSidebar";
import { fetchBlogBySlug, createBlogAPI, updateBlogAPI, fetchBlogs } from "../../services/blogAPI";
import { getImageUrl } from "../../util/imageUrl";
import api from "../../services/api";
import {
  ArrowLeft, Save, X, PlusCircle, Trash2, HelpCircle,
  Eye, Edit3, Bold, Italic, Link2, Image as ImageIcon,
  Heading2, Heading3, List, Code, FileText, Upload, Sparkles
} from "lucide-react";
import toast from "react-hot-toast";

export default function AdminBlogFormPage() {
  const { user, isAuthenticated } = useSelector(state => state.auth);
  const navigate = useNavigate();
  const { id: editSlug } = useParams(); // can be slug or id
  const isEdit = Boolean(editSlug);

  const [blogId, setBlogId] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Lập trình");
  const [thumbnail, setThumbnail] = useState("");
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [content, setContent] = useState("");
  const [exercises, setExercises] = useState([]);
  const [existingCategories, setExistingCategories] = useState([]);
  const [categoryLowerMap, setCategoryLowerMap] = useState(new Map());

  // UI states
  const [activeWriteTab, setActiveWriteTab] = useState("write"); // "write" or "preview"
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const textareaRef = useRef(null);
  const contentImageInputRef = useRef(null);

  // Guard
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  const role = user?.role?.toLowerCase();
  if (role !== "teacher" && role !== "admin") return <Navigate to="/" replace />;

  const isTeacher = role === "teacher";
  const redirectPath = isTeacher ? "/teacher/blogs" : "/admin/blogs";

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await fetchBlogs();
        if (res.success && res.data) {
          const categoriesSet = new Set();
          const lowerMap = new Map();
          res.data.forEach(blog => {
            if (blog.category) {
              const cleaned = blog.category.trim().replace(/\s+/g, ' ');
              if (cleaned) {
                const lower = cleaned.toLowerCase();
                if (!lowerMap.has(lower)) {
                  lowerMap.set(lower, cleaned);
                }
                categoriesSet.add(cleaned);
              }
            }
          });
          setExistingCategories(Array.from(categoriesSet).sort());
          setCategoryLowerMap(lowerMap);
        }
      } catch (err) {
        console.error("Lỗi khi tải danh mục:", err);
      }
    };
    loadCategories();
  }, []);

  useEffect(() => {
    const loadBlogData = async () => {
      if (!isEdit) return;
      setLoading(true);
      try {
        const res = await fetchBlogBySlug(editSlug);
        if (res.success && res.data && res.data.blog) {
          const blog = res.data.blog;
          setBlogId(blog._id);
          setTitle(blog.title);
          setCategory(blog.category);
          setThumbnail(blog.thumbnail);
          setContent(blog.content);
          setExercises(blog.exercises || []);
        }
      } catch (err) {
        console.error(err);
        toast.error("Không thể tải thông tin bài viết");
        navigate(redirectPath);
      } finally {
        setLoading(false);
      }
    };
    loadBlogData();
  }, [editSlug, isEdit, navigate]);

  // Thumbnail upload to Cloudflare R2 /documents folder
  const handleThumbnailChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setThumbnailFile(file);

    const fd = new FormData();
    fd.append("file", file);
    fd.append("fileType", "blog-thumbnail");
    fd.append("slug", editSlug || "blog-post");

    setUploadingImage(true);
    try {
      const res = await api.post("/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 1800000
      });
      if (res.data && res.data.success) {
        setThumbnail(res.data.fileName);

      } else {
        toast.error("Lỗi khi tải ảnh lên!");
      }
    } catch (err) {
      console.error(err);
      toast.error("Lỗi kết nối tải ảnh lên R2!");
    } finally {
      setUploadingImage(false);
    }
  };

  // Content image upload to Cloudflare R2 /documents folder
  const handleContentImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fd = new FormData();
    fd.append("file", file);
    fd.append("fileType", "blog-thumbnail"); // goes to /documents
    fd.append("slug", editSlug || "blog-content");

    const loadingToast = toast.loading("Đang tải ảnh lên...");
    try {
      const res = await api.post("/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 1800000
      });
      if (res.data && res.data.success) {
        const imageUrl = getImageUrl(res.data.fileName);
        const imageTag = `\n<img src="${imageUrl}" alt="Ảnh bài viết" className="w-full rounded-2xl my-6 shadow-sm border" />\n`;
        insertFormatting(imageTag, "");
        toast.success("Tải ảnh và chèn thành công!", { id: loadingToast });
      } else {
        toast.error("Lỗi tải ảnh lên!", { id: loadingToast });
      }
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi tải ảnh lên!", { id: loadingToast });
    } finally {
      e.target.value = ""; // Reset input
    }
  };

  // Helper formatting insert
  const insertFormatting = (tagStart, tagEnd) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end);
    const replacement = tagStart + (selected || "văn bản") + tagEnd;

    setContent(text.substring(0, start) + replacement + text.substring(end));

    // Put focus back to textarea
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + tagStart.length, start + tagStart.length + (selected || "văn bản").length);
    }, 50);
  };

  // Quick toolbar handlers
  const handleToolbarAction = (action) => {
    switch (action) {
      case "bold":
        insertFormatting("<strong>", "</strong>");
        break;
      case "italic":
        insertFormatting("<em>", "</em>");
        break;
      case "link":
        insertFormatting('<a href="https://..." target="_blank">', "</a>");
        break;
      case "image":
        if (contentImageInputRef.current) {
          contentImageInputRef.current.click();
        }
        break;
      case "h2":
        insertFormatting("<h2>", "</h2>");
        break;
      case "h3":
        insertFormatting("<h3>", "</h3>");
        break;
      case "list":
        insertFormatting("<ul>\n  <li>Mục thứ nhất</li>\n  <li>Mục thứ hai</li>\n</ul>", "");
        break;
      case "code":
        insertFormatting("<pre><code>", "</code></pre>");
        break;
      default:
        break;
    }
  };

  // Exercises quiz helpers
  const handleAddQuestion = () => {
    setExercises([
      ...exercises,
      {
        question: "",
        options: ["", "", "", ""],
        correctAnswer: 0,
        explanation: ""
      }
    ]);
  };

  const handleRemoveQuestion = (idx) => {
    setExercises(exercises.filter((_, i) => i !== idx));
  };

  const handleQuestionTextChange = (qIdx, val) => {
    const updated = [...exercises];
    updated[qIdx].question = val;
    setExercises(updated);
  };

  const handleOptionChange = (qIdx, optIdx, val) => {
    const updated = [...exercises];
    updated[qIdx].options[optIdx] = val;
    setExercises(updated);
  };

  const handleCorrectAnswerChange = (qIdx, val) => {
    const updated = [...exercises];
    updated[qIdx].correctAnswer = parseInt(val, 10);
    setExercises(updated);
  };

  const handleExplanationChange = (qIdx, val) => {
    const updated = [...exercises];
    updated[qIdx].explanation = val;
    setExercises(updated);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error("Vui lòng nhập đầy đủ tiêu đề và nội dung bài viết!");
      return;
    }

    // Validate exercises
    for (let i = 0; i < exercises.length; i++) {
      const ex = exercises[i];
      if (!ex.question.trim()) {
        toast.error(`Vui lòng nhập nội dung câu hỏi cho Câu ${i + 1}`);
        return;
      }
      for (let j = 0; j < ex.options.length; j++) {
        if (!ex.options[j].trim()) {
          toast.error(`Vui lòng điền đáp án ${String.fromCharCode(65 + j)} của Câu ${i + 1}`);
          return;
        }
      }
    }

    setSaving(true);
    const cleanedCategory = category.trim().replace(/\s+/g, ' ');
    const lowerCategory = cleanedCategory.toLowerCase();
    const finalCategory = categoryLowerMap.has(lowerCategory) ? categoryLowerMap.get(lowerCategory) : cleanedCategory;

    const payload = {
      title,
      category: finalCategory || "Lập trình",
      thumbnail,
      content,
      exercises
    };

    try {
      let res;
      if (isEdit && blogId) {
        res = await updateBlogAPI(blogId, payload);
      } else {
        res = await createBlogAPI(payload);
      }

      if (res.success) {
        toast.success(isEdit ? "Cập nhật bài viết thành công!" : "Tạo bài viết thành công!");
        navigate(redirectPath);
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Lỗi khi lưu thông tin");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50 font-[Be_Vietnam_Pro,sans-serif]">
      {/* Sidebar */}
      {isTeacher ? (
        <TeacherSidebar activeTab="blogs" />
      ) : (
        <AdminSidebar activeTab="blogs" />
      )}

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Sticky Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between px-8 py-4 bg-white border-b border-gray-150 shadow-sm">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(redirectPath)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition border-0 cursor-pointer text-sm font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              Quay lại
            </button>
            <div className="w-px h-6 bg-slate-200" />
            <div>
              <h1 className="text-xl font-bold text-slate-850">
                {isEdit ? "✏️ Chỉnh sửa bài viết" : "➕ Viết bài mới"}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                {isEdit ? `Chỉnh sửa bài viết và bài tập của bạn` : "Tạo bài viết kiến thức mới chia sẻ với học viên"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(redirectPath)}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 bg-white text-sm font-bold hover:bg-slate-50 transition cursor-pointer"
            >
              Hủy
            </button>
            <button
              onClick={handleSave}
              disabled={saving || uploadingImage}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-bold shadow hover:shadow-md transition disabled:opacity-50 cursor-pointer flex items-center gap-2"
            >
              {saving ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Đang lưu...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Lưu bài viết
                </>
              )}
            </button>
          </div>
        </header>

        {/* Content Wrapper */}
        <main className="flex-1 p-8 overflow-y-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center min-h-[400px] py-16">
              <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-sm text-slate-400">Đang tải dữ liệu bài viết...</p>
            </div>
          ) : (
            <div className="max-w-5xl mx-auto">

              {/* Breadcrumb */}
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-6">
                <Link to={redirectPath} className="hover:text-indigo-600 no-underline text-inherit">
                  ✍️ Quản lý bài viết Blog
                </Link>
                <span>›</span>
                <span className="text-slate-700 font-bold">
                  {isEdit ? "Chỉnh sửa bài viết" : "Viết bài mới"}
                </span>
              </div>

              {/* Form Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Left Area - Main Form Details */}
                <div className="lg:col-span-2 space-y-6">

                  {/* Basic information */}
                  <div className="bg-white rounded-2xl border border-slate-150 shadow-sm p-6">
                    <h2 className="text-sm font-extrabold text-slate-800 mb-5 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-indigo-50 flex items-center justify-center text-xs text-indigo-500">📝</span>
                      Thông tin cơ bản
                    </h2>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                          Tiêu đề bài viết <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="Ví dụ: Lập trình hướng đối tượng (OOP) trong C++"
                          className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/10 transition"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                          Danh mục bài viết
                        </label>
                        <input
                          type="text"
                          list="categories-list"
                          required
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          placeholder="Ví dụ: C++, Cấu trúc dữ liệu, Thuật toán"
                          className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/10 transition"
                        />
                        <datalist id="categories-list">
                          {existingCategories.map((cat) => (
                            <option key={cat} value={cat} />
                          ))}
                        </datalist>
                      </div>
                    </div>
                  </div>

                  {/* Content writing & Preview section */}
                  <div className="bg-white rounded-2xl border border-slate-150 shadow-sm p-6">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-5">
                      <h2 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-emerald-50 flex items-center justify-center text-xs text-emerald-500">✍️</span>
                        Nội dung bài viết
                      </h2>

                      {/* Tab selection */}
                      <div className="flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setActiveWriteTab("write")}
                          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-bold border-0 cursor-pointer transition ${activeWriteTab === "write"
                              ? "bg-white text-indigo-600 shadow-sm"
                              : "text-slate-500 hover:text-slate-800"
                            }`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Soạn thảo
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveWriteTab("preview")}
                          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-bold border-0 cursor-pointer transition ${activeWriteTab === "preview"
                              ? "bg-white text-indigo-600 shadow-sm"
                              : "text-slate-500 hover:text-slate-800"
                            }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Xem trước
                        </button>
                      </div>
                    </div>

                    {activeWriteTab === "write" ? (
                      <div>
                        {/* Writing helper toolbar */}
                        <div className="flex items-center gap-1 bg-slate-50 p-2 rounded-t-xl border border-b-0 border-slate-200 overflow-x-auto">
                          <button
                            type="button"
                            onClick={() => handleToolbarAction("bold")}
                            className="p-2 hover:bg-slate-200 rounded-lg border-0 cursor-pointer text-slate-650"
                            title="Chữ in đậm <strong>"
                          >
                            <Bold className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToolbarAction("italic")}
                            className="p-2 hover:bg-slate-200 rounded-lg border-0 cursor-pointer text-slate-650"
                            title="Chữ in nghiêng <em>"
                          >
                            <Italic className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToolbarAction("link")}
                            className="p-2 hover:bg-slate-200 rounded-lg border-0 cursor-pointer text-slate-650"
                            title="Thêm liên kết <a>"
                          >
                            <Link2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToolbarAction("image")}
                            className="p-2 hover:bg-slate-200 rounded-lg border-0 cursor-pointer text-slate-650"
                            title="Tải ảnh lên R2 và chèn vào bài viết"
                          >
                            <ImageIcon className="w-4 h-4" />
                          </button>
                          <input
                            type="file"
                            ref={contentImageInputRef}
                            onChange={handleContentImageUpload}
                            accept="image/*"
                            className="hidden"
                          />
                          <div className="w-px h-5 bg-slate-250 mx-1" />
                          <button
                            type="button"
                            onClick={() => handleToolbarAction("h2")}
                            className="p-2 hover:bg-slate-200 rounded-lg border-0 cursor-pointer text-slate-650"
                            title="Tiêu đề lớn <h2>"
                          >
                            <Heading2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToolbarAction("h3")}
                            className="p-2 hover:bg-slate-200 rounded-lg border-0 cursor-pointer text-slate-650"
                            title="Tiêu đề phụ <h3>"
                          >
                            <Heading3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToolbarAction("list")}
                            className="p-2 hover:bg-slate-200 rounded-lg border-0 cursor-pointer text-slate-650"
                            title="Danh sách <ul>"
                          >
                            <List className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToolbarAction("code")}
                            className="p-2 hover:bg-slate-200 rounded-lg border-0 cursor-pointer text-slate-650"
                            title="Đoạn Code mẫu <pre><code>"
                          >
                            <Code className="w-4 h-4" />
                          </button>

                          <span className="ml-auto text-[10px] font-bold text-slate-400 mr-2 flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-amber-500" />
                            Hỗ trợ viết HTML/Markdown
                          </span>
                        </div>

                        <textarea
                          ref={textareaRef}
                          required
                          value={content}
                          onChange={(e) => setContent(e.target.value)}
                          placeholder="Nhập nội dung bài viết ở đây... Bạn có thể sử dụng các thẻ HTML như <h2>, <h3>, <p>, <ul>, <li> hoặc dùng thanh công cụ phía trên."
                          rows="18"
                          className="w-full px-4 py-3 rounded-b-xl border border-slate-200 text-sm font-sans focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 leading-relaxed resize-y"
                        />
                      </div>
                    ) : (
                      /* Rich Live HTML Preview */
                      <div className="bg-slate-50/50 rounded-xl border border-slate-150 p-6 min-h-[300px]">
                        {content.trim() ? (
                          <div
                            className="prose prose-slate max-w-none text-slate-700 leading-relaxed space-y-4"
                            dangerouslySetInnerHTML={{ __html: content }}
                          />
                        ) : (
                          <p className="text-slate-400 italic text-center py-10">Chưa có nội dung để hiển thị xem trước.</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Attached practice quiz questions */}
                  <div className="bg-white rounded-2xl border border-slate-150 shadow-sm p-6">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
                      <h2 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-amber-50 flex items-center justify-center text-xs text-amber-500">❓</span>
                        Bài tập trắc nghiệm rèn luyện ({exercises.length})
                      </h2>
                      <button
                        type="button"
                        onClick={handleAddQuestion}
                        className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold px-3.5 py-2 border border-slate-250/60 rounded-xl cursor-pointer transition"
                      >
                        <PlusCircle className="w-4 h-4 text-indigo-500" />
                        Thêm câu hỏi
                      </button>
                    </div>

                    {exercises.length > 0 ? (
                      <div className="space-y-6">
                        {exercises.map((ex, qIdx) => (
                          <div key={qIdx} className="bg-slate-50/40 border border-slate-200 rounded-2xl p-6 relative shadow-sm">

                            {/* Delete Button */}
                            <button
                              type="button"
                              onClick={() => handleRemoveQuestion(qIdx)}
                              className="absolute top-4 right-4 text-slate-400 hover:text-red-500 p-1.5 hover:bg-red-50 rounded-lg transition-colors border-0 cursor-pointer"
                              title="Xóa câu hỏi này"
                            >
                              <Trash2 className="w-4.5 h-4.5" />
                            </button>

                            <span className="inline-block text-[10px] font-extrabold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded uppercase tracking-wider mb-4 border border-indigo-100/50">
                              Câu hỏi {qIdx + 1}
                            </span>

                            {/* Question text */}
                            <div className="mb-4">
                              <label className="block text-xs font-bold text-slate-650 mb-1.5">Nội dung câu hỏi</label>
                              <input
                                type="text"
                                required
                                value={ex.question}
                                onChange={(e) => handleQuestionTextChange(qIdx, e.target.value)}
                                placeholder="Ví dụ: Khái niệm đóng gói trong OOP có tác dụng gì?"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                              />
                            </div>

                            {/* Option choices */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                              {ex.options.map((opt, optIdx) => (
                                <div key={optIdx}>
                                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                    Đáp án {String.fromCharCode(65 + optIdx)}
                                  </label>
                                  <input
                                    type="text"
                                    required
                                    value={opt}
                                    onChange={(e) => handleOptionChange(qIdx, optIdx, e.target.value)}
                                    placeholder={`Nội dung lựa chọn ${String.fromCharCode(65 + optIdx)}`}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2"
                                  />
                                </div>
                              ))}
                            </div>

                            {/* Correct index and explanations */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div>
                                <label className="block text-xs font-bold text-slate-650 mb-1.5">Lựa chọn đúng</label>
                                <select
                                  value={ex.correctAnswer}
                                  onChange={(e) => handleCorrectAnswerChange(qIdx, e.target.value)}
                                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none"
                                >
                                  <option value="0">Lựa chọn A</option>
                                  <option value="1">Lựa chọn B</option>
                                  <option value="2">Lựa chọn C</option>
                                  <option value="3">Lựa chọn D</option>
                                </select>
                              </div>

                              <div className="md:col-span-2">
                                <label className="block text-xs font-bold text-slate-650 mb-1.5">Giải thích chi tiết</label>
                                <input
                                  type="text"
                                  value={ex.explanation}
                                  onChange={(e) => handleExplanationChange(qIdx, e.target.value)}
                                  placeholder="Nhập phần giải thích lý do tại sao phương án này là chính xác..."
                                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                              </div>
                            </div>

                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-10 bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-slate-400 text-xs">
                        Bài viết này chưa được đính kèm bài tập trắc nghiệm rèn luyện. Hãy bấm nút "+ Thêm câu hỏi" để tạo bài tập.
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Area - Metadata and Image Uploads */}
                <div className="space-y-6">

                  {/* Image Thumbnail Upload to Cloudflare R2 */}
                  <div className="bg-white rounded-2xl border border-slate-150 shadow-sm p-6">
                    <h2 className="text-sm font-extrabold text-slate-800 mb-4 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-purple-50 flex items-center justify-center text-xs text-purple-500">🖼️</span>
                      Hình ảnh đại diện
                    </h2>

                    <div className="border-2 border-dashed border-slate-200 rounded-2xl p-4 flex flex-col items-center gap-4 bg-slate-50/50 hover:bg-slate-50 transition duration-300">

                      {thumbnail ? (
                        <div className="relative group w-full aspect-video rounded-xl overflow-hidden border border-slate-200 bg-white">
                          <img
                            src={getImageUrl(thumbnail)}
                            alt="Blog thumbnail"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition duration-200 flex items-center justify-center">
                            <span className="text-white text-xs font-bold">Chọn ảnh mới</span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-6">
                          <ImageIcon className="w-10 h-10 text-slate-350 mx-auto mb-2" />
                          <span className="text-xs text-slate-400">Chưa có ảnh thumbnail</span>
                        </div>
                      )}

                      <input
                        type="file"
                        id="blog-thumbnail-uploader"
                        accept="image/*"
                        disabled={uploadingImage}
                        onChange={handleThumbnailChange}
                        className="hidden"
                      />

                      <label
                        htmlFor="blog-thumbnail-uploader"
                        className={`cursor-pointer w-full text-center px-4 py-2.5 rounded-xl border text-xs font-bold shadow-sm transition flex items-center justify-center gap-1.5 ${uploadingImage
                            ? "bg-slate-100 border-slate-200 text-slate-450 cursor-not-allowed"
                            : "bg-white border-slate-200 text-slate-700 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600"
                          }`}
                      >
                        {uploadingImage ? (
                          <>
                            <span className="w-3.5 h-3.5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
                            Đang tải lên...
                          </>
                        ) : (
                          <>
                            <Upload className="w-3.5 h-3.5" />
                            {thumbnail ? "Thay đổi hình ảnh" : "Tải ảnh từ máy tính"}
                          </>
                        )}
                      </label>
                      <p className="text-[10px] text-slate-400 text-center">
                        Ảnh sẽ được lưu trữ an toàn trên Cloudflare R2 trong thư mục <strong>/documents</strong>
                      </p>
                    </div>
                  </div>

                  {/* Helpers Card */}
                  <div className="bg-white rounded-2xl border border-slate-150 shadow-sm p-6">
                    <h2 className="text-sm font-extrabold text-slate-800 mb-4 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-sky-50 flex items-center justify-center text-xs text-sky-500">💡</span>
                      Gợi ý định dạng
                    </h2>
                    <div className="text-xs text-slate-500 leading-relaxed space-y-3 font-sans">
                      <p>Bạn có thể copy paste các thẻ HTML mẫu sau để định dạng văn bản nhanh chóng:</p>
                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-150 font-mono text-[10.5px] space-y-1.5 select-all">
                        <div>&lt;h2&gt;1. Tiêu đề lớn&lt;/h2&gt;</div>
                        <div>&lt;p&gt;Đoạn văn chia sẻ...&lt;/p&gt;</div>
                        <div>&lt;strong&gt;Chữ in đậm&lt;/strong&gt;</div>
                        <div>&lt;pre&gt;&lt;code&gt;int a = 5;&lt;/code&gt;&lt;/pre&gt;</div>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-2">
                        💡 Bấm nút <strong>Xem trước</strong> phía trên khung nội dung bất kỳ lúc nào để xem trực quan kết quả hiển thị.
                      </p>
                    </div>
                  </div>

                </div>

              </div>

            </div>
          )}
        </main>

      </div>
    </div>
  );
}
