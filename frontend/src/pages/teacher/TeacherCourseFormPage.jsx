import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import TeacherSidebar from "./components/TeacherSidebar";
import teacherAPI from "../../services/teacherAPI";
import { getImageUrl } from "../../util/imageUrl";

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

export default function TeacherCourseFormPage() {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const { courseId } = useParams();
  const isEdit = Boolean(courseId);

  const [form, setForm] = useState(EMPTY_FORM);
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);

  // Guard
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  const role = user?.role?.toLowerCase();
  if (role !== "teacher" && role !== "admin") return <Navigate to="/" replace />;

  // Load categories
  const loadCategories = useCallback(async () => {
    try {
      const res = await teacherAPI.getCategories();
      if (res.success) setCategories(res.data);
    } catch (e) {
      console.error("Load categories error:", e);
    }
  }, []);

  // Load course data for edit mode
  const loadCourseData = useCallback(async () => {
    if (!isEdit) return;
    setLoading(true);
    try {
      const res = await teacherAPI.getCourses();
      if (res.success) {
        const found = res.data.find((c) => c._id === courseId);
        if (found) {
          setForm({
            title: found.title || "",
            description: found.description || "",
            originalPrice: found.originalPrice !== undefined ? found.originalPrice : "",
            discountPercent: found.discountPercent !== undefined ? found.discountPercent : "",
            status: found.status || "published",
            categoryId: found.categoryId?._id || found.categoryId || "",
            newCategoryName: "",
            thumbnail: found.thumbnail || "",
            thumbnailFile: null,
            type: found.type || "video",
          });
        }
      }
    } catch (e) {
      console.error("Load course error:", e);
    } finally {
      setLoading(false);
    }
  }, [courseId, isEdit]);

  useEffect(() => { loadCategories(); }, [loadCategories]);
  useEffect(() => { loadCourseData(); }, [loadCourseData]);

  const handleSave = async () => {
    if (!form.title || !form.categoryId) {
      alert("Vui lòng điền tên khóa học và chọn danh mục!");
      return;
    }
    if (form.categoryId === "new" && !form.newCategoryName?.trim()) {
      alert("Vui lòng nhập tên danh mục mới!");
      return;
    }
    setSaving(true);
    try {
      let formData = { ...form };

      // Upload thumbnail if a new file is selected
      if (form.thumbnailFile) {
        const uploadRes = await teacherAPI.uploadFile(form.thumbnailFile, "thumbnail");
        if (uploadRes.success) {
          formData.thumbnail = uploadRes.url;
        } else {
          alert("Lỗi tải lên hình ảnh: " + uploadRes.message);
          setSaving(false);
          return;
        }
      }

      // Remove file objects before sending
      delete formData.thumbnailFile;
      if (!formData.thumbnail) delete formData.thumbnail;

      if (isEdit) {
        const res = await teacherAPI.updateCourse(courseId, formData);
        if (res.success) navigate("/teacher/courses");
        else alert("Lỗi lưu: " + res.message);
      } else {
        const res = await teacherAPI.createCourse(formData);
        if (res.success) navigate("/teacher/courses");
        else alert("Lỗi tạo: " + res.message);
      }
    } catch (err) {
      alert("Lỗi: " + (err.response?.data?.message || err.message));
    }
    setSaving(false);
  };

  const canSave = form.title && form.categoryId &&
    !(form.categoryId === "new" && !form.newCategoryName?.trim());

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
                {isEdit ? "✏️ Chỉnh sửa khóa học" : "➕ Tạo khóa học mới"}
              </h1>
              <p className="text-xs text-gray-400 mt-0.5">
                {isEdit ? `Đang chỉnh sửa · ID: ${courseId}` : "Tạo khóa học mới của bạn"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/teacher/courses")}
              className="px-5 py-2 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-100 transition"
            >
              Hủy
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !canSave}
              className="px-6 py-2 rounded-xl text-white text-sm font-semibold shadow hover:shadow-md disabled:opacity-50 transition-all flex items-center gap-2"
              style={{ background: saving || !canSave ? "#94a3b8" : "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
            >
              {saving ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Đang lưu...
                </>
              ) : isEdit ? "💾 Lưu thay đổi" : "🚀 Tạo khóa học"}
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-8">
          {loading ? (
            <div className="flex items-center justify-center min-h-[400px]">
              <div className="flex flex-col items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full border-4 border-t-transparent animate-spin"
                  style={{ borderColor: "#06b6d4 transparent transparent transparent" }}
                />
                <p className="text-sm text-gray-400">Đang tải dữ liệu khóa học...</p>
              </div>
            </div>
          ) : (
            <div className="max-w-5xl mx-auto">
              {/* Breadcrumb */}
              <div className="flex items-center gap-2 text-xs text-gray-400 mb-6">
                <span
                  onClick={() => navigate("/teacher/courses")}
                  className="hover:text-cyan-600 cursor-pointer transition-colors"
                >
                  📚 Quản lý khóa học
                </span>
                <span>›</span>
                <span className="text-gray-700 font-medium">
                  {isEdit ? "Chỉnh sửa khóa học" : "Tạo khóa học mới"}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left — Main info */}
                <div className="lg:col-span-2 space-y-5">

                  {/* Basic Info */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h2 className="text-sm font-bold text-gray-800 mb-5 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-cyan-100 flex items-center justify-center text-xs">📝</span>
                      Thông tin cơ bản
                    </h2>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">
                          Tên khóa học <span className="text-red-500">*</span>
                        </label>
                        <input
                          value={form.title}
                          onChange={(e) => setForm({ ...form, title: e.target.value })}
                          placeholder="VD: Lập trình Python cơ bản cho người mới bắt đầu"
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-gray-50/30 transition"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">Mô tả khóa học</label>
                        <textarea
                          rows={5}
                          value={form.description}
                          onChange={(e) => setForm({ ...form, description: e.target.value })}
                          placeholder="Mô tả chi tiết về nội dung, mục tiêu và đối tượng học viên..."
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 resize-none bg-gray-50/30 transition"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1.5">
                            Danh mục <span className="text-red-500">*</span>
                          </label>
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
                            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-gray-50/30"
                          >
                            <option value="">— Chọn danh mục —</option>
                            {categories.map((cat, idx) => (
                              <option key={cat._id || `cat-${idx}`} value={cat._id}>{cat.name}</option>
                            ))}
                            <option value="new">+ Nhập danh mục mới...</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1.5">Loại khóa học</label>
                          <select
                            value={form.type}
                            onChange={(e) => setForm({ ...form, type: e.target.value })}
                            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-gray-50/30"
                          >
                            <option value="video">📹 Video có sẵn</option>
                            <option value="zoom">🎥 Zoom Live</option>
                          </select>
                        </div>
                      </div>

                      {form.categoryId === "new" && (
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1.5">
                            Tên danh mục mới <span className="text-red-500">*</span>
                          </label>
                          <input
                            value={form.newCategoryName || ""}
                            onChange={(e) => setForm({ ...form, newCategoryName: e.target.value })}
                            placeholder="Nhập tên danh mục mới..."
                            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-gray-50/30 transition"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Pricing */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h2 className="text-sm font-bold text-gray-800 mb-5 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-green-100 flex items-center justify-center text-xs">💰</span>
                      Giá & Khuyến mãi
                    </h2>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">Giá gốc (đ)</label>
                        <input
                          type="number"
                          placeholder="0 = Miễn phí"
                          value={form.originalPrice === 0 ? "" : form.originalPrice}
                          onChange={(e) => setForm({ ...form, originalPrice: e.target.value === "" ? "" : Number(e.target.value) })}
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-gray-50/30"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">Giảm giá (%)</label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          placeholder="0"
                          value={form.discountPercent === 0 ? "" : form.discountPercent}
                          onChange={(e) => setForm({ ...form, discountPercent: e.target.value === "" ? "" : Number(e.target.value) })}
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-gray-50/30"
                        />
                      </div>
                    </div>
                    {(form.originalPrice && form.discountPercent) ? (
                      <div className="mt-3 p-3 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center gap-2">
                        <span className="text-cyan-600 text-xs font-bold">💵 Giá sau giảm:</span>
                        <span className="text-cyan-700 font-bold text-sm">
                          {Number(Number(form.originalPrice) * (1 - Number(form.discountPercent) / 100)).toLocaleString("vi-VN")}đ
                        </span>
                        <span className="ml-auto text-xs text-gray-400 line-through">
                          {Number(form.originalPrice).toLocaleString("vi-VN")}đ
                        </span>
                      </div>
                    ) : null}
                  </div>

                  {/* Notice for new course */}
                  {!isEdit && (
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3 items-start">
                      <span className="text-xl mt-0.5">⚠️</span>
                      <div>
                        <p className="text-sm font-semibold text-amber-800">Lưu ý về quy trình duyệt</p>
                        <p className="text-xs text-amber-700 mt-1">
                          Khóa học mới sẽ được gửi lên Admin để xem xét và phê duyệt trước khi hiển thị công khai trên hệ thống.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right column */}
                <div className="space-y-5">
                  {/* Thumbnail */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h2 className="text-sm font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-purple-100 flex items-center justify-center text-xs">🖼️</span>
                      Hình ảnh đại diện
                    </h2>
                    <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 flex flex-col items-center gap-3 bg-gray-50/50 hover:bg-gray-50 transition">
                      {(form.thumbnailFile || (form.thumbnail && form.thumbnail.trim())) ? (
                        <div className="relative group w-full h-44 rounded-xl overflow-hidden border border-gray-200 bg-white">
                          <img
                            src={form.thumbnailFile ? URL.createObjectURL(form.thumbnailFile) : getImageUrl(form.thumbnail)}
                            alt="Thumbnail preview"
                            className="w-full h-full object-cover"
                            onError={(e) => { 
                              if (e.target) {
                                e.target.style.display = "none";
                                // Show fallback text
                                if (e.target.nextElementSibling) {
                                  e.target.nextElementSibling.style.display = "flex";
                                }
                              }
                            }}
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                            <span className="text-white text-xs font-semibold">Thay đổi ảnh</span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <span className="text-5xl block mb-2">🖼️</span>
                          <span className="text-xs text-gray-400">Chưa có ảnh đại diện</span>
                        </div>
                      )}
                      <input
                        type="file"
                        id="teacher-thumbnail-upload"
                        accept="image/*"
                        onChange={(e) => setForm({ ...form, thumbnailFile: e.target.files?.[0] || null })}
                        className="hidden"
                      />
                      <label
                        htmlFor="teacher-thumbnail-upload"
                        className="cursor-pointer w-full text-center px-4 py-2 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-cyan-50 hover:border-cyan-300 hover:text-cyan-600 shadow-sm transition"
                      >
                        {(form.thumbnailFile || (form.thumbnail && form.thumbnail.trim())) ? "🔄 Chọn ảnh khác" : "📤 Tải ảnh lên"}
                      </label>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h2 className="text-sm font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-blue-100 flex items-center justify-center text-xs">⚙️</span>
                      Trạng thái
                    </h2>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5">Trạng thái hiển thị</label>
                      <select
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value })}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-gray-50/30"
                      >
                        <option value="published">✅ Xuất bản</option>
                        <option value="hidden">🔒 Ẩn</option>
                      </select>
                      <p className="text-xs text-gray-400 mt-1.5">
                        Trạng thái cuối cùng phụ thuộc vào phê duyệt của Admin.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom action bar */}
              <div className="mt-6 flex items-center justify-between p-5 bg-white rounded-2xl border border-gray-100 shadow-sm">
                <button
                  onClick={() => navigate("/teacher/courses")}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-100 transition"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Hủy & Quay lại
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving || !canSave}
                  className="flex items-center gap-2 px-8 py-2.5 rounded-xl text-white text-sm font-semibold shadow-md hover:shadow-lg hover:scale-105 disabled:opacity-50 disabled:scale-100 transition-all"
                  style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
                >
                  {saving ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Đang lưu...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      {isEdit ? "Lưu thay đổi" : "Tạo khóa học"}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
