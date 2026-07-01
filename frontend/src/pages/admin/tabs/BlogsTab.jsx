import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { fetchBlogs, deleteBlogAPI } from "../../../services/blogAPI";
import { Plus, Edit2, Trash2, BookOpen } from "lucide-react";
import toast from "react-hot-toast";
import { getImageUrl } from "../../../util/imageUrl";

export default function BlogsTab() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const isTeacher = user?.role?.toLowerCase() === "teacher";
  const pathPrefix = isTeacher ? "/teacher/blogs" : "/admin/blogs";

  const loadBlogs = async () => {
    setLoading(true);
    try {
      const res = await fetchBlogs();
      if (res.success && res.data) {
        if (isTeacher) {
          const myBlogs = res.data.filter(b => b.authorId === user?.id || b.authorId === user?._id);
          setBlogs(myBlogs);
        } else {
          setBlogs(res.data);
        }
      }
    } catch (err) {
      console.error(err);
      toast.error("Không thể tải danh sách bài viết");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBlogs();
  }, []);

  const handleDeleteClick = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa bài viết này cùng tất cả bài tập liên quan không?")) return;
    try {
      const res = await deleteBlogAPI(id);
      if (res.success) {
        toast.success("Xóa bài viết thành công!");
        loadBlogs();
      }
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi xóa bài viết");
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 min-h-[500px]">
      
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Quản lý bài viết & Bài tập</h2>
          <p className="text-xs text-slate-500 mt-1">Soạn thảo các bài viết kiến thức lập trình kèm bài tập rèn luyện nâng cao cho học viên.</p>
        </div>
        
        <button
          onClick={() => navigate(`${pathPrefix}/new`)}
          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer shadow-sm border-0 transition-all"
        >
          <Plus className="w-4 h-4" />
          Viết bài mới
        </button>
      </div>

      {/* Blog List Table */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-slate-500 text-xs">Đang tải...</p>
        </div>
      ) : blogs.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                <th className="py-4 px-4">Bài viết</th>
                <th className="py-4 px-4">Danh mục</th>
                <th className="py-4 px-4">Tác giả</th>
                <th className="py-4 px-4 text-center">Số bài tập</th>
                <th className="py-4 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {blogs.map((b) => (
                <tr key={b._id} className="text-slate-700 hover:bg-slate-50/50 transition-colors">
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={b.thumbnail ? getImageUrl(b.thumbnail) : "https://images.unsplash.com/photo-1516116211223-5c359a36298a?w=120"}
                        alt={b.title}
                        className="w-12 h-8 object-cover rounded-md border border-slate-100 shadow-sm"
                      />
                      <div>
                        <p className="font-bold text-sm text-slate-800 line-clamp-1">{b.title}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Slug: {b.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span className="text-xs font-semibold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full">
                      {b.category}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-xs font-semibold text-slate-600">
                    {b.author}
                  </td>
                  <td className="py-4 px-4 text-center text-xs font-extrabold text-slate-800">
                    {b.exerciseCount > 0 ? (
                      <span className="text-indigo-600 flex items-center justify-center gap-1">
                        <BookOpen className="w-3.5 h-3.5" />
                        {b.exerciseCount}
                      </span>
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </td>
                  <td className="py-4 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => navigate(`${pathPrefix}/edit/${b.slug}`)}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border-0 cursor-pointer"
                        title="Sửa bài viết"
                      >
                        <Edit2 className="w-4.5 h-4.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(b._id)}
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors border-0 cursor-pointer"
                        title="Xóa bài viết"
                      >
                        <Trash2 className="w-4.5 h-4.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-20 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-sm font-bold text-slate-650">Chưa có bài viết nào</h3>
          <p className="text-slate-400 text-xs mt-1">Bấm nút "Viết bài mới" để đăng tải kiến thức chia sẻ đầu tiên.</p>
        </div>
      )}

    </div>
  );
}
