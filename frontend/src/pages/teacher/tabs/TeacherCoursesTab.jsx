import React, { useState, useEffect } from "react";
import teacherAPI from "../../../services/teacherAPI";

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
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      if (editCourse) {
        const res = await teacherAPI.updateCourse(editCourse._id, form);
        if (res.success) {
          fetchCoursesAndCategories();
        }
      } else {
        const res = await teacherAPI.createCourse(form);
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
                className="h-36 flex items-center justify-center text-4xl"
                style={{ background: "linear-gradient(135deg,#e0f2fe,#dbeafe)" }}
              >
                {course.thumbnail ? (
                  <img src={course.thumbnail} alt="" className="w-full h-full object-cover" />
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">
            <div
              className="px-6 py-4 text-white"
              style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
            >
              <h3 className="font-bold text-lg">
                {editCourse ? "✏️ Chỉnh sửa khóa học" : "➕ Tạo khóa học mới"}
              </h3>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Tên khóa học *</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="VD: Lập trình Python cơ bản"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Mô tả</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3}
                  placeholder="Mô tả khóa học..."
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 resize-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Danh mục *</label>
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
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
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
                <div>
                  <label className="text-xs font-semibold text-gray-600 mb-1 block">Tên danh mục mới *</label>
                  <input
                    value={form.newCategoryName || ""}
                    onChange={(e) => setForm({ ...form, newCategoryName: e.target.value })}
                    placeholder="Nhập tên danh mục mới..."
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-gray-600 mb-1 block">Giá gốc (đ)</label>
                  <input
                    type="number"
                    value={form.originalPrice === 0 ? "" : form.originalPrice}
                    onChange={(e) => setForm({ ...form, originalPrice: e.target.value === "" ? "" : Number(e.target.value) })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600 mb-1 block">Giảm giá (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={form.discountPercent === 0 ? "" : form.discountPercent}
                    onChange={(e) => setForm({ ...form, discountPercent: e.target.value === "" ? "" : Number(e.target.value) })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Trạng thái</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                >
                  <option value="published">Xuất bản</option>
                  <option value="hidden">Ẩn</option>
                </select>
              </div>

              {!editCourse && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-xs text-yellow-700">
                  ⚠️ Khóa học mới sẽ được gửi lên Admin để xem xét và phê duyệt trước khi xuất bản.
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex gap-3 justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition"
              >
                Hủy
              </button>
              <button
                onClick={handleSave}
                disabled={!form.title || !form.categoryId || (form.categoryId === "new" && !form.newCategoryName?.trim())}
                className="px-5 py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-50 transition hover:brightness-110"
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

const TYPE_ICON = { video: "🎬", quiz: "📝", doc: "📄" };

function CourseContentManager({ course, onBack }) {
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedChapter, setExpandedChapter] = useState(null);
  const [showAddLesson, setShowAddLesson] = useState(null);
  const [newLesson, setNewLesson] = useState({ title: "", type: "video" });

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

  const addLesson = async (sectionId) => {
    if (!newLesson.title) return;
    try {
      const res = await teacherAPI.createLesson({
        sectionId,
        title: newLesson.title,
        type: newLesson.type,
      });
      if (res.success) {
        fetchSections();
        setNewLesson({ title: "", type: "video" });
        setShowAddLesson(null);
      }
    } catch (err) {
      alert("Lỗi thêm bài học: " + (err.response?.data?.message || err.message));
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
                  <div
                    key={lesson.id}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-cyan-50/30 transition border-b border-gray-50 last:border-0"
                  >
                    <span className="text-gray-400 text-xs w-5 text-center">{li + 1}</span>
                    <span className="text-lg">{TYPE_ICON[lesson.type] || "📄"}</span>
                    <span className="flex-1 text-sm text-gray-700">{lesson.title}</span>
                    <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-lg">{lesson.type}</span>
                    {lesson.duration && lesson.duration !== "—" && (
                      <span className="text-xs text-gray-400">⏱ {lesson.duration}</span>
                    )}
                    <button
                      onClick={() => removeLesson(lesson.id)}
                      className="text-xs text-red-400 hover:text-red-600 transition px-1.5"
                    >
                      ✕
                    </button>
                  </div>
                ))}

                {/* Add Lesson */}
                {showAddLesson === ch.id ? (
                  <div className="px-5 py-3 bg-cyan-50 border-t border-cyan-100 flex items-center gap-3">
                    <input
                      value={newLesson.title}
                      onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })}
                      placeholder="Tên bài học..."
                      className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                    />
                    <select
                      value={newLesson.type}
                      onChange={(e) => setNewLesson({ ...newLesson, type: e.target.value })}
                      className="border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none"
                    >
                      <option value="video">Video</option>
                      <option value="quiz">Quiz</option>
                      <option value="article">Tài liệu</option>
                    </select>
                    <button
                      onClick={() => addLesson(ch.id)}
                      className="px-3 py-2 rounded-lg text-white text-xs font-semibold"
                      style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
                    >
                      Thêm
                    </button>
                    <button
                      onClick={() => setShowAddLesson(null)}
                      className="text-gray-400 text-xs"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowAddLesson(ch.id)}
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
