import React, { useState, useEffect } from "react";
import teacherAPI from "../../../services/teacherAPI";
import { getImageUrl } from "../../../util/imageUrl";

const STATUS_LABELS = {
  published: { label: "Đã xuất bản", color: "bg-emerald-100 text-emerald-700" },
  draft: { label: "Bản nháp", color: "bg-gray-100 text-gray-600" },
  hidden: { label: "Đã ẩn", color: "bg-red-100 text-red-600" },
};

const APPROVAL_LABELS = {
  approved: { label: "Đã duyệt", color: "bg-green-100 text-green-700" },
  pending: { label: "Chờ duyệt", color: "bg-yellow-100 text-yellow-700" },
  rejected: { label: "Từ chối", color: "bg-red-100 text-red-700" },
};

const EMPTY_FORM = {
  title: "",
  description: "",
  originalPrice: "",
  discountPercent: "",
  status: "published",
  categoryId: "",
  newCategoryName: "",
  thumbnail: "",
  thumbnailFile: null,
  type: "video",
};

function formatVND(n) {
  if (!n) return "Miễn phí";
  return Number(n).toLocaleString("vi-VN") + "đ";
}

export default function TeacherCoursesTab() {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editCourse, setEditCourse] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [activeSubTab, setActiveSubTab] = useState("list"); // list | content
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => {
    fetchCoursesAndCategories();
  }, []);

  const fetchCoursesAndCategories = async () => {
    try {
      const [coursesRes, catsRes] = await Promise.all([
        teacherAPI.getCourses(),
        teacherAPI.getCategories()
      ]);
      if (coursesRes.success) setCourses(coursesRes.data);
      if (catsRes.success) setCategories(catsRes.data);
    } catch (err) {
      console.error("Error loading teacher courses/categories:", err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = courses.filter(
    (c) =>
      !search ||
      c.title.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setEditCourse(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEdit = (c) => {
    setEditCourse(c);
    setForm({
      title: c.title || "",
      description: c.description || "",
      originalPrice: c.originalPrice !== undefined ? c.originalPrice : "",
      discountPercent: c.discountPercent !== undefined ? c.discountPercent : "",
      status: c.status || "published",
      categoryId: c.categoryId?._id || c.categoryId || "",
      newCategoryName: "",
      thumbnail: c.thumbnail || "",
      thumbnailFile: null,
      type: c.type || "video",
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      let formData = { ...form };

      // Upload thumbnail if a new file is selected
      if (form.thumbnailFile) {
        const uploadRes = await teacherAPI.uploadFile(form.thumbnailFile, "thumbnail");
        if (uploadRes.success) {
          formData.thumbnail = uploadRes.url;
        } else {
          alert("Lỗi tải lên hình ảnh: " + uploadRes.message);
          return;
        }
      } else if (editCourse && !form.thumbnail) {
        // Keep existing thumbnail if editing and no new file selected
        formData.thumbnail = editCourse.thumbnail || "";
      }

      // Remove file objects from form before sending to backend
      delete formData.thumbnailFile;
      
      // Only include thumbnail if it has values
      if (!formData.thumbnail) delete formData.thumbnail;

      if (editCourse) {
        const res = await teacherAPI.updateCourse(editCourse._id, formData);
        if (res.success) {
          fetchCoursesAndCategories();
        }
      } else {
        const res = await teacherAPI.createCourse(formData);
        if (res.success) {
          fetchCoursesAndCategories();
        }
      }
      setShowModal(false);
    } catch (err) {
      alert("Lỗi lưu khóa học: " + (err.response?.data?.message || err.message));
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await teacherAPI.deleteCourse(id);
      if (res.success) {
        fetchCoursesAndCategories();
      }
      setDeleteConfirm(null);
    } catch (err) {
      alert("Lỗi xóa khóa học: " + (err.response?.data?.message || err.message));
    }
  };

  const openContent = (c) => {
    setSelectedCourse(c);
    setActiveSubTab("content");
  };

  if (activeSubTab === "content" && selectedCourse) {
    return <CourseContentManager course={selectedCourse} onBack={() => setActiveSubTab("list")} />;
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Khóa học của tôi</h2>
          <p className="text-sm text-gray-500">{courses.length} khóa học</p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-md transition hover:brightness-110 hover:scale-105"
          style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
        >
          + Tạo khóa học mới
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm kiếm khóa học..."
          className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-white"
        />
      </div>

      {/* Course Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((course) => {
          const statusInfo = STATUS_LABELS[course.status] || STATUS_LABELS.published;
          const approvalInfo = APPROVAL_LABELS[course.approvalStatus] || APPROVAL_LABELS.pending;
          const salePrice = Math.round(
            course.originalPrice * (1 - (course.discountPercent || 0) / 100)
          );
          return (
            <div
              key={course._id}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col"
            >
              {/* Thumbnail */}
              <div
                className="h-36 flex items-center justify-center text-4xl overflow-hidden"
                style={{ background: "linear-gradient(135deg,#e0f2fe,#dbeafe)" }}
              >
                {course.thumbnail && course.thumbnail.trim() ? (
                  <img src={getImageUrl(course.thumbnail)} alt="" className="w-full h-full object-cover" onError={(e) => {e.target.style.display = 'none'}} />
                ) : (
                  "📚"
                )}
              </div>

              <div className="p-4 flex flex-col flex-1">
                <div className="flex items-start gap-2 mb-2">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusInfo.color}`}>
                    {statusInfo.label}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${approvalInfo.color}`}>
                    {approvalInfo.label}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-gray-800 leading-snug mb-1 line-clamp-2">
                  {course.title}
                </h3>
                <p className="text-xs text-gray-500 line-clamp-2 flex-1">{course.description}</p>

                <div className="flex items-center gap-3 mt-3 text-xs text-gray-500">
                  <span>👨‍🎓 {course.students}</span>
                  {course.rating > 0 && <span>⭐ {course.rating}</span>}
                  <span>📖 {course.lessons} bài</span>
                </div>

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                  <div>
                    <span className="text-sm font-bold text-cyan-600">{formatVND(salePrice)}</span>
                    {course.discountPercent > 0 && (
                      <span className="text-xs text-gray-400 line-through ml-1.5">
                        {formatVND(course.originalPrice)}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => openContent(course)}
                      className="px-2.5 py-1 rounded-lg bg-cyan-50 text-cyan-600 text-xs font-semibold hover:bg-cyan-100 transition"
                    >
                      Nội dung
                    </button>
                    <button
                      onClick={() => openEdit(course)}
                      className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 text-xs font-semibold hover:bg-blue-100 transition"
                    >
                      Sửa
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(course._id)}
                      className="px-2.5 py-1 rounded-lg bg-red-50 text-red-500 text-xs font-semibold hover:bg-red-100 transition"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="col-span-full flex flex-col items-center py-16 text-gray-400">
            <span className="text-5xl mb-3">📭</span>
            <p className="text-sm">Chưa có khóa học nào</p>
          </div>
        )}
      </div>

      {/* Modal - Create/Edit Course */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
            <div
              className="px-6 py-4 text-white flex items-center justify-between"
              style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
            >
              <h3 className="font-bold text-lg flex items-center gap-2">
                {editCourse ? "✏️ Chỉnh sửa khóa học" : "➕ Tạo khóa học mới"}
              </h3>
              <button 
                onClick={() => setShowModal(false)}
                className="text-white hover:text-cyan-100 transition text-2xl font-semibold leading-none"
              >
                &times;
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Cột trái: Thông tin cơ bản */}
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-gray-700 mb-1.5 block">Tên khóa học *</label>
                    <input
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="VD: Lập trình Python cơ bản"
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent transition bg-gray-50/30"
                    />
                  </div>
                  
                  <div>
                    <label className="text-xs font-bold text-gray-700 mb-1.5 block">Mô tả khóa học</label>
                    <textarea
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      rows={5}
                      placeholder="Mô tả chi tiết về khóa học của bạn..."
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent transition resize-none bg-gray-50/30"
                    />
                  </div>
                  
                  <div>
                    <label className="text-xs font-bold text-gray-700 mb-1.5 block">Danh mục *</label>
                    <select
                      value={form.categoryId === "new" ? "new" : form.categoryId}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "new") {
                          setForm({ ...form, categoryId: "new", newCategoryName: "" });
                        } else {
                          setForm({ ...form, categoryId: val, newCategoryName: undefined });
                        }
                      }}
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent transition bg-gray-50/30"
                    >
                      <option value="">-- Chọn danh mục --</option>
                      {categories.map((cat) => (
                        <option key={cat._id} value={cat._id}>
                          {cat.name}
                        </option>
                      ))}
                      <option value="new">+ Nhập danh mục mới...</option>
                    </select>
                  </div>
                  
                  {form.categoryId === "new" && (
                    <div className="animate-fadeIn">
                      <label className="text-xs font-bold text-gray-700 mb-1.5 block">Tên danh mục mới *</label>
                      <input
                        value={form.newCategoryName || ""}
                        onChange={(e) => setForm({ ...form, newCategoryName: e.target.value })}
                        placeholder="Nhập tên danh mục mới..."
                        className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent transition bg-gray-50/30"
                      />
                    </div>
                  )}
                </div>

                {/* Cột phải: Giá cả, hình ảnh, trạng thái */}
                <div className="space-y-4 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold text-gray-700 mb-1.5 block">Giá gốc (đ)</label>
                        <input
                          type="number"
                          value={form.originalPrice === 0 ? "" : form.originalPrice}
                          onChange={(e) => setForm({ ...form, originalPrice: e.target.value === "" ? "" : Number(e.target.value) })}
                          placeholder="0"
                          className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent transition bg-gray-50/30"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-gray-700 mb-1.5 block">Giảm giá (%)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={form.discountPercent === 0 ? "" : form.discountPercent}
                          onChange={(e) => setForm({ ...form, discountPercent: e.target.value === "" ? "" : Number(e.target.value) })}
                          placeholder="0"
                          className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent transition bg-gray-50/30"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-gray-700 mb-1.5 block">Hình ảnh đại diện (Thumbnail)</label>
                      <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 flex flex-col items-center justify-center gap-3 bg-gray-50/50 hover:bg-gray-50 transition">
                        {(form.thumbnailFile || (form.thumbnail && form.thumbnail.trim())) ? (
                          <div className="relative group w-full h-36 rounded-lg overflow-hidden border border-gray-200 bg-white">
                            <img
                              src={form.thumbnailFile ? URL.createObjectURL(form.thumbnailFile) : getImageUrl(form.thumbnail)}
                              alt="Thumbnail preview"
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                              <span className="text-white text-xs font-semibold">Thay đổi ảnh</span>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-4">
                            <span className="text-4xl block mb-2">🖼️</span>
                            <span className="text-xs text-gray-400">Chưa có ảnh đại diện nào được chọn</span>
                          </div>
                        )}
                        <input
                          type="file"
                          id="thumbnail-upload"
                          accept="image/*"
                          onChange={(e) => setForm({ ...form, thumbnailFile: e.target.files?.[0] || null })}
                          className="hidden"
                        />
                        <label
                          htmlFor="thumbnail-upload"
                          className="cursor-pointer px-4 py-2 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 shadow-sm transition inline-block text-center w-full"
                        >
                          {(form.thumbnailFile || (form.thumbnail && form.thumbnail.trim())) ? "Chọn ảnh khác" : "Tải ảnh lên"}
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-gray-700 mb-1.5 block">Loại khóa học</label>
                      <select
                        value={form.type}
                        onChange={(e) => setForm({ ...form, type: e.target.value })}
                        className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent transition bg-gray-50/30"
                      >
                        <option value="video">📹 Video có sẵn</option>
                        <option value="zoom">🎥 Zoom Live</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-gray-700 mb-1.5 block">Trạng thái</label>
                      <select
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value })}
                        className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent transition bg-gray-50/30"
                      >
                        <option value="published">Xuất bản</option>
                        <option value="hidden">Ẩn</option>
                      </select>
                    </div>
                  </div>

                  {!editCourse && (
                    <div className="bg-yellow-50 border border-yellow-100 rounded-xl p-3 text-xs text-yellow-800 flex gap-2 items-start mt-4">
                      <span>⚠️</span>
                      <p>Khóa học mới sẽ được gửi lên Admin để xem xét và phê duyệt trước khi xuất bản.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex gap-3 justify-end bg-gray-50/50">
              <button
                onClick={() => setShowModal(false)}
                className="px-6 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-100 transition"
              >
                Hủy
              </button>
              <button
                onClick={handleSave}
                disabled={!form.title || !form.categoryId || (form.categoryId === "new" && !form.newCategoryName?.trim())}
                className="px-6 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-50 transition hover:brightness-110 shadow-md"
                style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
              >
                {editCourse ? "Lưu thay đổi" : "Tạo khóa học"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 shadow-2xl max-w-sm mx-4 text-center">
            <div className="text-4xl mb-3">🗑️</div>
            <h3 className="font-bold text-gray-900 mb-2">Xóa khóa học?</h3>
            <p className="text-sm text-gray-500 mb-5">Hành động này không thể hoàn tác.</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-5 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition"
              >
                Hủy
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="px-5 py-2 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-600 transition"
              >
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================
   Course Content Manager
======================== */
const MOCK_CHAPTERS = [
  {
    id: "ch1",
    title: "Giới thiệu",
    lessons: [
      { id: "l1", title: "Tổng quan khóa học", type: "video", duration: "5:30" },
      { id: "l2", title: "Cài đặt môi trường", type: "video", duration: "12:00" },
    ],
  },
  {
    id: "ch2",
    title: "Chương 1: Cơ bản",
    lessons: [
      { id: "l3", title: "Biến và kiểu dữ liệu", type: "video", duration: "18:45" },
      { id: "l4", title: "Cấu trúc điều kiện", type: "video", duration: "22:10" },
      { id: "l5", title: "Quiz: Bài kiểm tra chương 1", type: "quiz", duration: "—" },
    ],
  },
  {
    id: "ch3",
    title: "Chương 2: Nâng cao",
    lessons: [
      { id: "l6", title: "Hàm và module", type: "video", duration: "30:20" },
      { id: "l7", title: "OOP cơ bản", type: "doc", duration: "—" },
    ],
  },
];

const TYPE_ICON = { video: "🎬", quiz: "📝", article: "📄", doc: "📄" };

function CourseContentManager({ course, onBack }) {
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedChapter, setExpandedChapter] = useState(null);
  const [showAddLesson, setShowAddLesson] = useState(null);
  const [newLesson, setNewLesson] = useState({ title: "", type: "video" });

  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  const [editingLessonId, setEditingLessonId] = useState(null);
  const [editLessonForm, setEditLessonForm] = useState({ title: "", type: "video" });

  useEffect(() => {
    fetchSections();
  }, [course._id]);

  const fetchSections = async () => {
    try {
      const res = await teacherAPI.getCourseSections(course._id);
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
  };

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
      if (selectedFile) {
        // Upload via teacher upload API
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
      };

      if (newLesson.type === "video") {
        payload.videoUrl = fileUrl;
      } else {
        payload.content = fileUrl; // URL for pdf/word/document
      }

      const res = await teacherAPI.createLesson(payload);
      if (res.success) {
        fetchSections();
        setNewLesson({ title: "", type: "video" });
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
    setEditingLessonId(lesson.id);
    setEditLessonForm({
      title: lesson.title,
      type: lesson.type || "video",
      videoUrl: lesson.videoUrl || "",
      content: lesson.content || "",
    });
    setSelectedFile(null);
  };

  const saveEditedLesson = async (lessonId) => {
    if (!editLessonForm.title) return;
    setUploading(true);
    try {
      let payload = { ...editLessonForm };
      
      if (selectedFile) {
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
        courseId: course._id,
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

  if (loading) {
    return <div className="text-center py-10 text-gray-500">Đang tải nội dung...</div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition"
        >
          ← Quay lại
        </button>
        <div className="h-4 w-px bg-gray-300" />
        <div>
          <h2 className="text-base font-bold text-gray-900">📖 Nội dung: {course.title}</h2>
          <p className="text-xs text-gray-500">{chapters.length} chương · {chapters.reduce((a, c) => a + c.lessons.length, 0)} bài học</p>
        </div>
        <button
          onClick={addChapter}
          className="ml-auto flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-semibold hover:brightness-110 transition"
          style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
        >
          + Thêm chương
        </button>
      </div>

      <div className="space-y-3">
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
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold animate-pulse"
                  style={{ background: "linear-gradient(135deg,#06b6d4,#3b82f6)" }}
                >
                  {ci + 1}
                </span>
                <span className="font-semibold text-gray-800 text-sm">{ch.title}</span>
                <span className="text-xs text-gray-400">{ch.lessons.length} bài</span>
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
                {ch.lessons.map((lesson, li) => (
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

                        {editLessonForm.type !== "quiz" && (
                          <div className="flex flex-col gap-1.5 text-xs text-gray-600 bg-white p-3 rounded-lg border border-gray-100">
                            {(editLessonForm.videoUrl || editLessonForm.content) && (
                              <div className="mb-1 text-gray-500 truncate max-w-lg">
                                📄 Tệp hiện tại: <a href={editLessonForm.videoUrl || editLessonForm.content} target="_blank" rel="noreferrer" className="text-cyan-600 hover:underline">{editLessonForm.videoUrl || editLessonForm.content}</a>
                              </div>
                            )}
                            <div className="flex items-center gap-3">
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
                          </div>
                        )}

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
                        <span className="flex-1 text-sm text-gray-700">{lesson.title}</span>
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
                            className="text-xs text-red-400 hover:text-red-600 transition px-1.5"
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
                    {newLesson.type !== "quiz" && (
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
                    )}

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
                      setNewLesson({ title: "", type: "video" });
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
  );
}
