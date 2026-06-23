import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import AdminSidebar from "./components/AdminSidebar";
import {
  fetchAdminCourses, createAdminCourse, updateAdminCourse,
  fetchAdminCategories
} from "../../services/adminAPI";
import { getImageUrl } from "../../util/imageUrl";
import api from "../../services/api";

const EMPTY_FORM = {
  title: "", description: "", originalPrice: 0, discountPercent: 0,
  categoryId: "", thumbnail: "", thumbnailFile: null,
  status: "published", approvalStatus: "approved",
  isNew: false, isBestSeller: false, type: "video",
  teacherId: "",
  slug: "",
  createdAt: ""
};

function toSlug(str) {
  if (!str) return "";
  let slug = str.toLowerCase();
  slug = slug.replace(/[áàảãạăắằẳẵặâấầẩẫậ]/g, "a");
  slug = slug.replace(/[éèẻẽẹêếềểễệ]/g, "e");
  slug = slug.replace(/[íìỉĩị]/g, "i");
  slug = slug.replace(/[óòỏõọôốồổỗộơớờởỡợ]/g, "o");
  slug = slug.replace(/[úùủũụưứừửữự]/g, "u");
  slug = slug.replace(/[ýỳỷỹỵ]/g, "y");
  slug = slug.replace(/đ/g, "d");
  slug = slug.replace(/\+\+/g, "pp");
  slug = slug.replace(/#/g, "sharp");
  slug = slug.replace(/[^a-z0-9]/g, "-");
  slug = slug.replace(/-+/g, "-");
  slug = slug.replace(/^-+|-+$/g, "");
  return slug;
}

function Switch({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative inline-flex w-10 h-5 rounded-full transition-colors duration-200 focus:outline-none ${checked ? "bg-indigo-500" : "bg-gray-300"}`}>
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${checked ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
}

export default function AdminCourseFormPage() {
  const { user, isAuthenticated } = useSelector(state => state.auth);
  const navigate = useNavigate();
  const { slug: routeSlug } = useParams();
  const courseId = routeSlug;
  const isEdit = Boolean(courseId);

  const [form, setForm] = useState({ ...EMPTY_FORM, originalPrice: "", discountPercent: "" });
  const [categories, setCategories] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [isSlugTouched, setIsSlugTouched] = useState(isEdit);

  // Guard
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user && user.role?.toLowerCase() !== "admin") return <Navigate to="/" replace />;

  // Load categories & teachers
  const loadCategories = useCallback(async () => {
    try {
      const r = await fetchAdminCategories();
      setCategories(r.data.data || []);
    } catch (e) { console.error(e); }
  }, []);

  const loadTeachers = useCallback(async () => {
    try {
      const r = await api.get("/admin/users", { params: { role: "teacher", limit: 200 } });
      const list = r.data?.data?.users || r.data?.data || r.data || [];
      setTeachers(Array.isArray(list) ? list.filter(u => u.role?.toLowerCase() === "teacher") : []);
    } catch (e) { console.error("Load teachers error:", e); }
  }, []);

  // Load course data for edit mode
  const loadCourseData = useCallback(async () => {
    if (!isEdit) return;
    setLoading(true);
    try {
      const res = await api.get(`/course/${courseId}`);
      const found = res.data?.data || res.data;
      if (found) {
        setForm({
          title: found.title || "",
          description: found.description || "",
          originalPrice: found.originalPrice !== undefined && found.originalPrice !== 0 ? found.originalPrice : "",
          discountPercent: found.discountPercent !== undefined && found.discountPercent !== 0 ? found.discountPercent : "",
          categoryId: found.categoryId?._id || found.categoryId || "",
          thumbnail: found.thumbnail || "",
          thumbnailFile: null,
          status: found.status || "published",
          approvalStatus: found.approvalStatus || "approved",
          isNew: !!found.isNew,
          isBestSeller: !!found.isBestSeller,
          type: found.type || "video",
          teacherId: found.teacherId?._id || found.teacherId || "",
          slug: found.slug || "",
          createdAt: found.createdAt || ""
        });
        setIsSlugTouched(true);
      }
    } catch (e) {
      console.error("Load course error:", e);
    } finally {
      setLoading(false);
    }
  }, [courseId, isEdit]);

  useEffect(() => { loadCategories(); }, [loadCategories]);
  useEffect(() => { loadTeachers(); }, [loadTeachers]);
  useEffect(() => { loadCourseData(); }, [loadCourseData]);

  const handleSave = async () => {
    if (!form.title || !form.categoryId) {
      alert("Vui lòng điền tên khóa học và chọn danh mục!");
      return;
    }
    if (!form.slug?.trim()) {
      alert("Vui lòng nhập đường dẫn khóa học (slug)!");
      return;
    }
    setSaving(true);
    try {
      let payload = {
        ...form,
        originalPrice: form.originalPrice === "" ? 0 : Number(form.originalPrice),
        discountPercent: form.discountPercent === "" ? 0 : Number(form.discountPercent)
      };
      delete payload.thumbnailFile;
      delete payload.createdAt;

      // Upload thumbnail if selected
      if (form.thumbnailFile) {
        const courseSlug = form.slug || toSlug(form.title);
        const fd = new FormData();
        fd.append("file", form.thumbnailFile);
        fd.append("fileType", "thumbnail");
        if (courseSlug) fd.append("slug", courseSlug);
        if (form.createdAt) fd.append("createdAt", form.createdAt);

        const uploadRes = await api.post("/teacher/upload", fd, {
          headers: { "Content-Type": "multipart/form-data" },
          timeout: 1800000,
        });
        if (uploadRes.data?.success) {
          payload.thumbnail = uploadRes.data.fileName;
        } else {
          alert("Lỗi tải ảnh: " + (uploadRes.data?.message || "Unknown"));
          setSaving(false);
          return;
        }
      }

      if (isEdit) {
        await updateAdminCourse(courseId, payload);
      } else {
        await createAdminCourse(payload);
      }

      window.dispatchEvent(new Event("admin-notification-update"));
      navigate("/admin/products");
    } catch (e) {
      alert("Lỗi: " + (e.response?.data?.message || e.message));
    }
    setSaving(false);
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <AdminSidebar activeTab="products" />

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between px-8 py-4 bg-white border-b border-gray-100"
          style={{ boxShadow: "0 2px 20px rgba(0,0,0,0.06)" }}>
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/admin/products")}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-all text-sm font-medium">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Quay lại
            </button>
            <div className="w-px h-6 bg-gray-200" />
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                {isEdit ? "✏️ Chỉnh sửa khóa học" : "➕ Thêm khóa học mới"}
              </h1>
              <p className="text-xs text-gray-400 mt-0.5">
                {isEdit ? `Đang chỉnh sửa · ID: ${courseId}` : "Tạo khóa học mới trong hệ thống"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/admin/products")}
              className="px-5 py-2 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-100 transition">
              Hủy
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !form.title || !form.categoryId}
              className="px-6 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow hover:shadow-md disabled:opacity-50 transition-all flex items-center gap-2">
              {saving ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Đang lưu...
                </>
              ) : isEdit ? "💾 Lưu thay đổi" : "➕ Tạo khóa học"}
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-8">
          {loading ? (
            <div className="flex items-center justify-center min-h-[400px]">
              <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 rounded-full border-4 border-indigo-400 border-t-transparent animate-spin" />
                <p className="text-sm text-gray-400">Đang tải dữ liệu khóa học...</p>
              </div>
            </div>
          ) : (
            <div className="max-w-5xl mx-auto">
              {/* Breadcrumb */}
              <div className="flex items-center gap-2 text-xs text-gray-400 mb-6">
                <span
                  onClick={() => navigate("/admin/products")}
                  className="hover:text-indigo-600 cursor-pointer transition-colors">
                  📚 Quản lý khóa học
                </span>
                <span>›</span>
                <span className="text-gray-700 font-medium">
                  {isEdit ? "Chỉnh sửa khóa học" : "Thêm khóa học mới"}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left column - Main info */}
                <div className="lg:col-span-2 space-y-5">
                  {/* Basic Info Card */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h2 className="text-sm font-bold text-gray-800 mb-5 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-indigo-100 flex items-center justify-center text-xs">📝</span>
                      Thông tin cơ bản
                    </h2>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">
                          Tên khóa học <span className="text-red-500">*</span>
                        </label>
                        <input
                          value={form.title}
                          onChange={e => {
                            const newTitle = e.target.value;
                            const nextForm = { ...form, title: newTitle };
                            if (!isSlugTouched) {
                              nextForm.slug = toSlug(newTitle);
                            }
                            setForm(nextForm);
                          }}
                          placeholder="VD: Lập trình Python cơ bản cho người mới bắt đầu"
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30 transition"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">
                          Đường dẫn khóa học (Slug) <span className="text-red-500">*</span>
                        </label>
                        <input
                          value={form.slug}
                          onChange={e => {
                            setIsSlugTouched(true);
                            setForm(f => ({ ...f, slug: toSlug(e.target.value) }));
                          }}
                          placeholder="VD: lap-trinh-python-co-ban"
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30 transition font-mono text-xs"
                        />
                        <p className="text-[10px] text-gray-400 mt-1">
                          Đường dẫn URL sẽ hiển thị dạng: <code>/course/{form.slug || "ten-khoa-hoc"}</code>
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">Mô tả khóa học</label>
                        <textarea
                          rows={5}
                          value={form.description}
                          onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                          placeholder="Mô tả chi tiết về nội dung, mục tiêu và đối tượng của khóa học..."
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none bg-gray-50/30 transition"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1.5">
                            Danh mục <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={form.categoryId}
                            onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
                            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30">
                            <option value="">— Chọn danh mục —</option>
                            {categories.map((cat, idx) => (
                              <option key={cat._id || `cat-${idx}`} value={cat._id}>{cat.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1.5">Loại khóa học</label>
                          <select
                            value={form.type}
                            onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30">
                            <option value="video">📹 Video có sẵn</option>
                            <option value="zoom">🎥 Zoom Live</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">👨‍🏫 Giảng viên phụ trách</label>
                        <select
                          value={form.teacherId}
                          onChange={e => setForm(f => ({ ...f, teacherId: e.target.value }))}
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30">
                          <option value="">— Chưa chỉ định giảng viên —</option>
                          {teachers.map(t => (
                            <option key={t._id || t.id} value={t._id || t.id}>
                              {t.fullName || t.name || t.email}
                            </option>
                          ))}
                        </select>
                        {teachers.length === 0 && (
                          <p className="text-xs text-gray-400 mt-1">Không tìm thấy giáo viên nào trong hệ thống.</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Pricing Card */}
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
                          placeholder="0"
                          value={form.originalPrice}
                          onChange={e => setForm(f => ({ ...f, originalPrice: e.target.value === "" ? "" : Number(e.target.value) }))}
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">Giảm giá (%)</label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          placeholder="0"
                          value={form.discountPercent}
                          onChange={e => setForm(f => ({ ...f, discountPercent: e.target.value === "" ? "" : Number(e.target.value) }))}
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30"
                        />
                      </div>
                    </div>
                    {(form.originalPrice && form.discountPercent) ? (
                      <div className="mt-3 p-3 rounded-xl bg-green-50 border border-green-100 flex items-center gap-2">
                        <span className="text-green-600 text-xs font-bold">💵 Giá sau giảm:</span>
                        <span className="text-green-700 font-bold text-sm">
                          {Number(Number(form.originalPrice) * (1 - Number(form.discountPercent) / 100)).toLocaleString("vi-VN")}đ
                        </span>
                        <span className="ml-auto text-xs text-gray-400 line-through">
                          {Number(form.originalPrice).toLocaleString("vi-VN")}đ
                        </span>
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Right column */}
                <div className="space-y-5">
                  {/* Thumbnail Card */}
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
                        id="admin-thumbnail-upload"
                        accept="image/*"
                        onChange={e => setForm(f => ({ ...f, thumbnailFile: e.target.files?.[0] || null }))}
                        className="hidden"
                      />
                      <label
                        htmlFor="admin-thumbnail-upload"
                        className="cursor-pointer w-full text-center px-4 py-2 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-600 shadow-sm transition">
                        {(form.thumbnailFile || (form.thumbnail && form.thumbnail.trim())) ? "🔄 Chọn ảnh khác" : "📤 Tải ảnh lên"}
                      </label>
                    </div>
                  </div>

                  {/* Status Card */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h2 className="text-sm font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-blue-100 flex items-center justify-center text-xs">⚙️</span>
                      Trạng thái
                    </h2>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">Trạng thái bán</label>
                        <select
                          value={form.status}
                          onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                          className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30">
                          <option value="published">✅ Đang bán</option>
                          <option value="hidden">🔒 Ẩn</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">Trạng thái duyệt</label>
                        <select
                          value={form.approvalStatus}
                          onChange={e => setForm(f => ({ ...f, approvalStatus: e.target.value }))}
                          className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30">
                          <option value="approved">✅ Đã duyệt</option>
                          <option value="pending">⏳ Chờ duyệt</option>
                          <option value="rejected">❌ Từ chối</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Tags Card */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h2 className="text-sm font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-yellow-100 flex items-center justify-center text-xs">🏷️</span>
                      Nhãn hiển thị
                    </h2>
                    <div className="space-y-4">
                      <label className="flex items-center justify-between cursor-pointer select-none group">
                        <div>
                          <span className="text-sm font-medium text-gray-700">🆕 Khóa học mới</span>
                          <p className="text-xs text-gray-400 mt-0.5">Hiển thị nhãn "Mới" trên khóa học</p>
                        </div>
                        <Switch checked={form.isNew} onChange={v => setForm(f => ({ ...f, isNew: v }))} />
                      </label>
                      <div className="border-t border-gray-100" />
                      <label className="flex items-center justify-between cursor-pointer select-none group">
                        <div>
                          <span className="text-sm font-medium text-gray-700">🔥 Bán chạy</span>
                          <p className="text-xs text-gray-400 mt-0.5">Hiển thị nhãn "Best Seller"</p>
                        </div>
                        <Switch checked={form.isBestSeller} onChange={v => setForm(f => ({ ...f, isBestSeller: v }))} />
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom action bar */}
              <div className="mt-6 flex items-center justify-between p-5 bg-white rounded-2xl border border-gray-100 shadow-sm">
                <button
                  onClick={() => navigate("/admin/products")}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-100 transition">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Hủy & Quay lại
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving || !form.title || !form.categoryId}
                  className="flex items-center gap-2 px-8 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-md hover:shadow-lg hover:scale-105 disabled:opacity-50 disabled:scale-100 transition-all">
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
