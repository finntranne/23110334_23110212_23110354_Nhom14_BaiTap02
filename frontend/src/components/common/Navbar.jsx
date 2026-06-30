import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logout } from "../../redux/slices/authSlice";
import { fetchProfile } from "../../redux/slices/profileSlice";
import NotificationDropdown from "./NotificationDropdown";
import { getImageUrl } from "../../util/imageUrl";

const Navbar = () => {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const { user: profileUser } = useSelector((state) => state.profile);
  const cartItems = useSelector((state) => state.cart.items || []);
  const dispatch = useDispatch();
  const location = useLocation();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const handleLogout = () => {
    dispatch(logout());
    setIsDropdownOpen(false);
  };

  useEffect(() => {
    if (isAuthenticated && !profileUser) {
      dispatch(fetchProfile());
    }
  }, [isAuthenticated, profileUser, dispatch]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest(".home-user-nav-tw")) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("click", handleClickOutside);

    const handleScroll = () => {
      if (window.scrollY > 10) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll);

    return () => {
      document.removeEventListener("click", handleClickOutside);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const activePath = location.pathname;

  return (
    <>
      <nav className={`flex items-center justify-between px-16 max-md:px-8 max-sm:px-6 max-sm:flex-col max-sm:gap-4 max-sm:py-4 h-[76px] max-sm:h-auto border-b border-[rgba(133,183,235,0.15)] fixed top-0 left-0 right-0 w-full z-[1000] transition-all duration-300 bg-[#0f172a] ${
        isScrolled 
          ? "py-3 shadow-[0_10px_30px_rgba(0,0,0,0.3)]" 
          : "py-4 shadow-lg"
      }`}>
        <Link to="/" className="flex items-center gap-3 cursor-pointer transition-transform hover:scale-[1.02] no-underline">
          <div className="w-10 h-10 bg-gradient-to-r from-primary to-primary-hover rounded-[10px] flex items-center justify-center text-[14px] font-bold text-white shadow-[0_4px_12px_rgba(255,79,90,0.35)]">UTE</div>
          <div>
            <div className="text-white text-[19px] font-bold tracking-[0.5px]">UTE Tech</div>
            <div className="text-white/80 text-[11px] font-normal opacity-90">Become A Better Developer</div>
          </div>
        </Link>

        <div className="flex items-center gap-9 max-sm:flex-wrap max-sm:justify-center max-sm:gap-5">
          <Link
            to="/"
            className={`text-[14.5px] no-underline relative pb-1.5 transition-all duration-300 ${activePath === "/"
                ? "text-white font-semibold after:scale-x-100"
                : "text-white/90 font-medium hover:text-white after:scale-x-0 hover:after:scale-x-100"
              } after:absolute after:bottom-0 after:left-0 after:w-full after:h-[2px] after:bg-primary after:transition-transform after:duration-300`}
          >
            Trang chủ
          </Link>
          <Link
            to="/courses"
            className={`text-[14.5px] no-underline relative pb-1.5 transition-all duration-300 ${activePath === "/courses"
                ? "text-white font-semibold after:scale-x-100"
                : "text-white/90 font-medium hover:text-white after:scale-x-0 hover:after:scale-x-100"
              } after:absolute after:bottom-0 after:left-0 after:w-full after:h-[2px] after:bg-primary after:transition-transform after:duration-300`}
          >
            Khóa học
          </Link>
          <Link
            to="/blogs"
            className={`text-[14.5px] no-underline relative pb-1.5 transition-all duration-300 ${activePath === "/blogs"
                ? "text-white font-semibold after:scale-x-100"
                : "text-white/90 font-medium hover:text-white after:scale-x-0 hover:after:scale-x-100"
              } after:absolute after:bottom-0 after:left-0 after:w-full after:h-[2px] after:bg-primary after:transition-transform after:duration-300`}
          >
            Blog
          </Link>
          <a href="#tutorial" className="text-white/90 text-[14.5px] font-medium no-underline hover:text-white transition-colors">Tutorial</a>
          <a href="http://oj.28tech.com.vn/" target="_blank" rel="noreferrer" className="text-white/90 text-[14.5px] font-medium no-underline hover:text-white transition-colors">Web Chấm Bài</a>
        </div>

        <div className="home-user-nav-tw flex items-center gap-4 relative">
          {isAuthenticated ? (
            <>
              <NotificationDropdown />
              <Link to="/cart" className="relative text-white/90 hover:text-white no-underline p-2 rounded-full bg-[rgba(255,255,255,0.05)] hover:bg-[rgba(255,255,255,0.1)] transition-all hover:scale-105">
                <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
                {cartItems.length > 0 && <span className="absolute -top-0.5 -right-0.5 bg-primary text-white text-[9px] font-bold px-[5px] py-[2px] rounded-[10px] leading-none shadow-[0_0_10px_rgba(255,79,90,0.5)]">{cartItems.length}</span>}
              </Link>
              <div className="relative">
                <button
                  className="flex items-center gap-2 cursor-pointer bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] px-2.5 py-1 pr-2.5 pl-1 rounded-[20px] transition-all hover:bg-[rgba(255,255,255,0.12)]"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  aria-expanded={isDropdownOpen}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary-hover flex items-center justify-center text-white text-[13px] font-semibold border border-[rgba(255,255,255,0.2)] overflow-hidden">
                    {user?.image || profileUser?.image ? (
                      <img src={getImageUrl(user?.image || profileUser?.image)} alt="avatar" className="w-full h-full rounded-full object-cover" />
                    ) : (
                      (profileUser?.full_name || user?.fullName || user?.email || "User").substring(0, 1).toUpperCase()
                    )}
                  </div>
                  <svg className={`text-white/90 transition-transform duration-300 ${isDropdownOpen ? 'rotate-180 text-white' : ''}`} width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"></polyline></svg>
                </button>

                {isDropdownOpen && (
                  <div className="absolute top-[calc(100%+10px)] right-0 bg-[#0f172a] border border-[rgba(255,255,255,0.1)] rounded-[12px] shadow-[0_15px_35px_rgba(0,0,0,0.4)] min-w-[230px] py-2 z-[1100] animate-[dropdownIn_0.3s_cubic-bezier(0.19,1,0.22,1)_forwards]">
                    {user?.role?.toLowerCase() === "admin" && (
                      <>
                        <Link to="/admin" className="flex items-center px-5 py-3 text-[13.5px] text-[#cbd5e1] no-underline bg-transparent hover:bg-[rgba(255,255,255,0.05)] hover:text-white transition-all border-l-4 border-transparent hover:border-primary font-semibold text-primary">
                          Trang quản trị (Admin)
                        </Link>
                        <div className="h-px bg-[rgba(255,255,255,0.08)] my-1.5"></div>
                      </>
                    )}
                    {user?.role?.toLowerCase() === "teacher" && (
                      <>
                        <Link to="/teacher" className="flex items-center px-5 py-3 text-[13.5px] text-[#67e8f9] no-underline bg-transparent hover:bg-[rgba(255,255,255,0.05)] hover:text-white transition-all border-l-4 border-transparent hover:border-cyan-400 font-semibold">
                          🎓 Trang giảng viên
                        </Link>
                        <div className="h-px bg-[rgba(255,255,255,0.08)] my-1.5"></div>
                      </>
                    )}
                    <Link to="/profile" className="flex items-center px-5 py-3 text-[13.5px] text-[#cbd5e1] no-underline bg-transparent hover:bg-[rgba(255,255,255,0.05)] hover:text-white transition-all border-l-4 border-transparent hover:border-primary">Thông tin cá nhân</Link>
                    <Link to="/my-courses" className="flex items-center px-5 py-3 text-[13.5px] text-[#cbd5e1] no-underline bg-transparent hover:bg-[rgba(255,255,255,0.05)] hover:text-white transition-all border-l-4 border-transparent hover:border-primary">Khóa học của tôi</Link>
                    <div className="h-px bg-[rgba(255,255,255,0.08)] my-1.5"></div>
                    <button onClick={handleLogout} className="flex items-center w-full text-left px-5 py-3 text-[13.5px] text-[#cbd5e1] bg-transparent border-none cursor-pointer hover:bg-[rgba(255,255,255,0.05)] hover:text-white transition-all border-l-4 border-transparent hover:border-primary">Đăng xuất</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="text-white/90 text-[13px] font-medium no-underline bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.15)] px-[18px] py-[7px] rounded-[10px] transition-all hover:bg-[rgba(255,255,255,0.1)] hover:text-white hover:border-white">Đăng nhập</Link>
              <Link to="/register" className="bg-gradient-to-r from-primary to-primary-hover hover:brightness-110 text-white text-[13px] font-semibold px-[22px] py-[10px] rounded-[8px] border-none cursor-pointer no-underline shadow-[0_4px_12px_rgba(255,79,90,0.3)] transition-all">Đăng ký</Link>
            </>
          )}
        </div>
      </nav>
      {/* Spacer to prevent content from hiding behind the fixed navbar */}
      <div className="h-[76px] max-sm:h-[180px]"></div>
    </>
  );
};

export default Navbar;
