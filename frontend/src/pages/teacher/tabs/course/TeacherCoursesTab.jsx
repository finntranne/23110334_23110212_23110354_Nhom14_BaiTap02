import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import teacherAPI from "../../../../services/teacherAPI";
import { getImageUrl } from "../../../../util/imageUrl";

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
  overview: "",
  slug: "",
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
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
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

  const openAdd = () => navigate("/teacher/courses/new");
  const openEdit = (c) => navigate(`/teacher/courses/edit/${c.slug}`);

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
    navigate(`/teacher/courses/${c.slug}/content`);
  };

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
                  <img src={getImageUrl(course.thumbnail)} alt="" className="w-full h-full object-cover" onError={(e) => { e.target.style.display = 'none' }} />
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
