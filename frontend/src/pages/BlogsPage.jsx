import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Navbar, Footer } from "../components/common";
import { fetchBlogs } from "../services/blogAPI";
import { Search, Calendar, User, ArrowRight, BookOpen, AlertCircle, HelpCircle } from "lucide-react";
import toast from "react-hot-toast";
import { getImageUrl } from "../util/imageUrl";

export default function BlogsPage() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    const loadBlogs = async () => {
      try {
        const res = await fetchBlogs();
        if (res.success && res.data) {
          setBlogs(res.data);
        }
      } catch (err) {
        console.error("Error loading blogs:", err);
        toast.error("Không thể tải danh sách bài viết");
      } finally {
        setLoading(false);
      }
    };
    loadBlogs();
  }, []);

  // Filter categories
  const categories = ["all", ...new Set(blogs.map(b => b.category).filter(Boolean))];

  const filteredBlogs = blogs.filter(blog => {
    const matchesSearch = blog.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || blog.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#1e293b] font-[Be_Vietnam_Pro,sans-serif] flex flex-col">
      <Navbar />

      {/* Hero Banner */}
      <div className="bg-[#0f172a] text-white py-14 border-b border-white/5 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-20" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.03) 1px, transparent 0)', backgroundSize: '20px 20px' }}></div>
        <div className="absolute top-1/2 right-1/4 w-80 h-80 bg-[#ff4f5a] rounded-full filter blur-[150px] opacity-10 pointer-events-none"></div>
        <div className="container mx-auto px-16 max-md:px-8 max-sm:px-6 max-w-7xl relative z-10 text-center md:text-left">
          <div className="inline-block text-[11px] font-bold text-[#ff4f5a] bg-[#ff4f5a]/10 border border-[#ff4f5a]/20 rounded-full px-4 py-1 tracking-wider uppercase mb-4">
            Blog & Kiến thức Lập Trình
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight mb-4">
            Kho Bài Viết & Bài Tập Rèn Luyện
          </h1>
          <p className="text-slate-400 text-base max-w-2xl leading-relaxed">
            Đọc bài viết chia sẻ kiến thức, mẹo lập trình thực chiến từ đội ngũ UTE Tech và thực hành làm các bài tập trắc nghiệm đính kèm để củng cố kỹ năng ngay lập tức.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-grow container mx-auto px-16 max-md:px-8 max-sm:px-6 max-w-7xl py-12">
        
        {/* Search and Filters Bar */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-12 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          
          {/* Categories Select Dropdown */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap max-sm:hidden">
              Lọc theo danh mục:
            </span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#ff4f5a]/20 focus:border-[#ff4f5a] cursor-pointer"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>
                  {cat === "all" ? "Tất cả danh mục" : cat}
                </option>
              ))}
            </select>
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-80">
            <input
              type="text"
              placeholder="Tìm kiếm bài viết..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#ff4f5a]/20 focus:border-[#ff4f5a] text-[#0f172a]"
            />
            <Search className="absolute left-3.5 top-3 text-slate-400 w-4 h-4" />
          </div>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center">
            <div className="w-10 h-10 border-4 border-[#ff4f5a] border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-slate-500 text-sm">Đang tải danh sách bài viết...</p>
          </div>
        ) : filteredBlogs.length > 0 ? (
          <div className="grid grid-cols-3 max-[1120px]:grid-cols-2 max-sm:grid-cols-1 gap-8">
            {filteredBlogs.map((blog) => (
              <article 
                key={blog._id} 
                className="bg-white rounded-2xl border border-slate-150 overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col group hover:-translate-y-1.5"
              >
                {/* Image / Thumbnail */}
                <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
                  <img
                    src={blog.thumbnail ? getImageUrl(blog.thumbnail) : "https://images.unsplash.com/photo-1516116211223-5c359a36298a?w=800&auto=format&fit=crop"}
                    alt={blog.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {/* Category Badge */}
                  <span className="absolute top-4 left-4 bg-gradient-to-r from-[#ff4f5a] to-[#ff7e86] text-white text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-md shadow-sm">
                    {blog.category}
                  </span>
                  
                  {/* Exercise Count Badge */}
                  {blog.exerciseCount > 0 && (
                    <span className="absolute bottom-4 right-4 bg-[#0f172a]/95 text-[#38bdf8] text-[10px] font-extrabold px-2.5 py-1 rounded-md flex items-center gap-1 shadow-sm border border-slate-700/50">
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>{blog.exerciseCount} Bài tập</span>
                    </span>
                  )}
                </div>

                {/* Body Content */}
                <div className="p-6 flex-grow flex flex-col">
                  {/* Metadata */}
                  <div className="flex items-center gap-4 text-slate-500 text-xs mb-3 font-medium">
                    <span className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" />
                      {blog.author}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(blog.createdAt).toLocaleDateString("vi-VN")}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="text-[18px] font-extrabold text-[#0f172a] line-clamp-2 leading-snug mb-3 group-hover:text-[#ff4f5a] transition-colors">
                    <Link to={`/blog/${blog.slug}`} className="no-underline text-inherit">
                      {blog.title}
                    </Link>
                  </h3>

                  {/* Snippet */}
                  <p className="text-slate-500 text-sm leading-relaxed line-clamp-3 mb-6">
                    Đọc bài viết chi tiết để tích lũy kiến thức bổ ích này. Bài tập kiểm tra đi kèm sẵn sàng bên dưới để bạn rèn luyện.
                  </p>

                  {/* Action Link */}
                  <Link
                    to={`/blog/${blog.slug}`}
                    className="mt-auto inline-flex items-center gap-1.5 text-[#ff4f5a] font-bold text-sm no-underline group-hover:gap-2.5 transition-all"
                  >
                    <span>Xem chi tiết</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 p-16 text-center shadow-sm max-w-xl mx-auto">
            <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-700 mb-1">Không tìm thấy bài viết</h3>
            <p className="text-slate-400 text-sm">Vui lòng thử tìm kiếm lại với từ khóa khác.</p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
