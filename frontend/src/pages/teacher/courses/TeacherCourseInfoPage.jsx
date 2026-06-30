import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import TeacherSidebar from "../components/TeacherSidebar";
import teacherAPI from "../../../services/teacherAPI";
import { getImageUrl } from "../../../util/imageUrl";
import WYSIWYGEditor from "../../../components/WYSIWYGEditor";

const EMPTY_FORM = {
  title: "",
  description: "",
  overview: "",
  originalPrice: "",
  discountPercent: "",
  status: "published",
  categoryId: "",
  newCategoryName: "",
  thumbnail: "",
  thumbnailFile: null,
  type: "video",
  startDate: "",
  endDate: "",
  schedule: "",
  meetLink: "",
  courseObjectives: [],
  courseOutcomes: [],
  courseTargets: [],
  courseReasons: [],
  slug: "",
  createdAt: "",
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

function DynamicListInput({ label, items, onChange, placeholder }) {
  const [tempInput, setTempInput] = useState("");

  const handleAdd = () => {
    if (tempInput.trim()) {
      onChange([...items, tempInput.trim()]);
      setTempInput("");
    }
  };

  const handleRemove = (index) => {
    onChange(items.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold text-gray-700">{label}</label>
      <div className="flex gap-2">
        <input
          value={tempInput}
          onChange={(e) => setTempInput(e.target.value)}
          placeholder={placeholder}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAdd();
            }
          }}
          className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-gray-50/30 transition"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-xl text-xs font-semibold hover:brightness-110 shadow-sm transition"
        >
          Thêm
        </button>
      </div>
      {items.length > 0 && (
        <ul className="space-y-1.5 mt-2 bg-gray-50/50 p-3 rounded-xl border border-gray-100 max-h-48 overflow-y-auto">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-center justify-between text-sm text-gray-750 bg-white px-3 py-1.5 rounded-lg border border-gray-150 shadow-sm">
              <span className="flex-1 mr-2">{item}</span>
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                className="text-red-500 hover:text-red-700 text-xs font-bold transition px-1"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function TeacherCourseInfoPage() {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const { slug: routeSlug } = useParams();
  const courseId = routeSlug;
  const isEdit = Boolean(courseId);

  const [form, setForm] = useState(EMPTY_FORM);
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [isSlugTouched, setIsSlugTouched] = useState(isEdit);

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
      const res = await teacherAPI.getCourseDetail(courseId);
      if (res.success && res.data) {
        const found = res.data;
        setForm({
          title: found.title || "",
          description: found.description || "",
          overview: found.overview || "",
          originalPrice: found.originalPrice !== undefined ? found.originalPrice : "",
          discountPercent: found.discountPercent !== undefined ? found.discountPercent : "",
          status: found.status || "published",
          categoryId: found.categoryId?._id || found.categoryId || "",
          newCategoryName: "",
          thumbnail: found.thumbnail || "",
          thumbnailFile: null,
          type: found.type || "video",
          startDate: found.startDate ? new Date(found.startDate).toISOString().split('T')[0] : "",
          endDate: found.endDate ? new Date(found.endDate).toISOString().split('T')[0] : "",
          schedule: found.schedule || "",
          meetLink: found.meetLink || "",
          courseObjectives: found.objectives ? found.objectives.map(o => o.content) : [],
          courseOutcomes: found.outcomes ? found.outcomes.map(o => o.content) : [],
          courseTargets: found.targets ? found.targets.map(t => t.content) : [],
          courseReasons: found.reasons ? found.reasons.map(r => r.content) : [],
          slug: found.slug || "",
          createdAt: found.createdAt || "",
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
    if (form.categoryId === "new" && !form.newCategoryName?.trim()) {
      alert("Vui lòng nhập tên danh mục mới!");
      return;
    }
    if (form.type === "zoom") {
      if (!form.startDate || !form.endDate || !form.schedule?.trim()) {
        alert("Khóa học Google Meet phải có ngày bắt đầu, ngày kết thúc và lịch học!");
        return;
      }
    }
    setSaving(true);
    try {
      let formData = { ...form };

      // Upload thumbnail if a new file is selected
      if (form.thumbnailFile) {
        const courseSlug = form.slug || toSlug(form.title);
        const uploadRes = await teacherAPI.uploadFile(
          form.thumbnailFile,
          "thumbnail",
          courseSlug,
          form.createdAt
        );
        if (uploadRes.success) {
          formData.thumbnail = uploadRes.fileName;
        } else {
          alert("Lỗi tải lên hình ảnh: " + uploadRes.message);
          setSaving(false);
          return;
        }
      }

      // Remove file objects and custom UI-only keys before sending
      delete formData.thumbnailFile;
      delete formData.createdAt;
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
                          onChange={(e) => {
                            const newTitle = e.target.value;
                            const nextForm = { ...form, title: newTitle };
                            if (!isSlugTouched) {
                              nextForm.slug = toSlug(newTitle);
                            }
                            setForm(nextForm);
                          }}
                          placeholder="VD: Lập trình Python cơ bản cho người mới bắt đầu"
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-gray-50/30 transition"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">
                          Đường dẫn khóa học (Slug) <span className="text-red-500">*</span>
                        </label>
                        <input
                          value={form.slug}
                          onChange={(e) => {
                            setIsSlugTouched(true);
                            setForm({ ...form, slug: toSlug(e.target.value) });
                          }}
                          placeholder="VD: lap-trinh-python-co-ban"
                          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-gray-50/30 transition font-mono text-xs"
                        />
                        <p className="text-[10px] text-gray-400 mt-1">
                          Đường dẫn URL sẽ hiển thị dạng: <code>/course/{form.slug || "ten-khoa-hoc"}</code>
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">Mô tả khóa học</label>
                        <WYSIWYGEditor
                          value={form.description}
                          onChange={(val) => setForm({ ...form, description: val })}
                          placeholder="Mô tả chi tiết về nội dung khóa học..."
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
                            {categories.map((cat) => (
                              <option key={cat._id} value={cat._id}>{cat.name}</option>
                            ))}
                            <option value="new">+ Nhập danh mục mới...</option>
                          </select>

                          {form.categoryId === "new" && (
                            <div className="mt-3 animate-fadeIn">
                              <input
                                value={form.newCategoryName || ""}
                                onChange={(e) => setForm({ ...form, newCategoryName: e.target.value })}
                                placeholder="Nhập tên danh mục mới..."
                                className="w-full border border-cyan-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-white transition shadow-sm"
                              />
                            </div>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-700 mb-1.5">Loại khóa học</label>
                          <select
                            value={form.type}
                            onChange={(e) => setForm({ ...form, type: e.target.value })}
                            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-gray-50/30"
                          >
                            <option value="video">📹 Video có sẵn</option>
                            <option value="zoom">🟢 Google Meet Live</option>
                          </select>
                        </div>
                      </div>

                      {form.type === "zoom" && (
                        <div className="flex flex-col gap-4 p-4 rounded-xl border border-cyan-100 bg-cyan-50/10">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <label className="block text-xs font-bold text-gray-755 mb-1.5">
                                Ngày bắt đầu <span className="text-red-500">*</span>
                              </label>
                              <input
                                type="date"
                                value={form.startDate}
                                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-gray-755 mb-1.5">
                                Ngày kết thúc <span className="text-red-500">*</span>
                              </label>
                              <input
                                type="date"
                                value={form.endDate}
                                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-gray-755 mb-1.5">
                                Lịch học <span className="text-red-500">*</span>
                              </label>
                              <input
                                type="text"
                                value={form.schedule}
                                onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                                placeholder="VD: Thứ 2-4-6 từ 19:30"
                                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-white"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-gray-755 mb-1.5">
                              Liên kết học Google Meet trực tiếp (Google Meet URL)
                            </label>
                            <input
                              type="text"
                              value={form.meetLink || ""}
                              onChange={(e) => setForm({ ...form, meetLink: e.target.value })}
                              placeholder="Nhập liên kết Google Meet (ví dụ: https://meet.google.com/abc-defg-hij)"
                              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 bg-white"
                            />
                          </div>
                        </div>
                      )}



                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">Tổng quan khóa học</label>
                        <WYSIWYGEditor
                          value={form.overview}
                          onChange={(val) => setForm({ ...form, overview: val })}
                          placeholder="Tổng quan về khóa học, lợi ích, và tóm tắt nhanh..."
                        />
                      </div>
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

                  {/* Additional Details lists */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-6">
                    <h2 className="text-sm font-bold text-gray-800 flex items-center gap-2 border-b border-gray-100 pb-3">
                      <span className="w-6 h-6 rounded-lg bg-cyan-100 flex items-center justify-center text-xs">📋</span>
                      Chi tiết chương trình & Mục tiêu
                    </h2>

                    <DynamicListInput
                      label="Mục tiêu khóa học"
                      items={form.courseObjectives}
                      onChange={(newItems) => setForm({ ...form, courseObjectives: newItems })}
                      placeholder="Nhập mục tiêu khóa học và nhấn Thêm..."
                    />

                    <div className="h-px bg-gray-150 my-4" />

                    <DynamicListInput
                      label="Kết quả đạt được"
                      items={form.courseOutcomes}
                      onChange={(newItems) => setForm({ ...form, courseOutcomes: newItems })}
                      placeholder="Nhập kết quả đạt được và nhấn Thêm..."
                    />

                    <div className="h-px bg-gray-150 my-4" />

                    <DynamicListInput
                      label="Đối tượng học viên"
                      items={form.courseTargets}
                      onChange={(newItems) => setForm({ ...form, courseTargets: newItems })}
                      placeholder="Nhập đối tượng học viên và nhấn Thêm..."
                    />

                    <div className="h-px bg-gray-150 my-4" />

                    <DynamicListInput
                      label="Lý do nên học khóa học này"
                      items={form.courseReasons}
                      onChange={(newItems) => setForm({ ...form, courseReasons: newItems })}
                      placeholder="Nhập lý do học viên nên chọn khóa học và nhấn Thêm..."
                    />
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
                            onError={(e) => { e.target.style.display = "none"; }}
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
