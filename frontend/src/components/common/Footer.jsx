import React from "react";
import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="bg-[#0f172a] px-16 pt-16 pb-12 max-md:px-8 max-sm:px-6 max-sm:flex-col flex justify-between items-start max-sm:gap-8 border-t border-[rgba(255,255,255,0.06)] text-[#94a3b8]">
      <div className="flex flex-col gap-3.5 max-w-[340px] max-sm:max-w-full">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 bg-gradient-to-r from-[#ff4f5a] to-[#ff7e86] rounded-[10px] flex items-center justify-center text-[14px] font-bold text-white tracking-[-0.5px] shadow-[0_4px_10px_rgba(255,79,90,0.3)]">UTE</div>
          <div className="text-white text-[19px] font-bold tracking-[0.5px]">UTE Tech</div>
        </div>
        <p className="text-[13px] text-[#94a3b8] leading-[1.65] opacity-90">
          Nền tảng học lập trình thực chiến đỉnh cao của cộng đồng lập trình viên Đại học Sư phạm Kỹ thuật TP.HCM (UTE).
        </p>
        <div className="flex gap-3.5 mt-2">
          {["YT", "FB", "DC", "ZL"].map((icon) => (
            <div key={icon} className="w-9 h-9 rounded-[8px] bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)] flex items-center justify-center text-[12px] font-bold text-[#94a3b8] cursor-pointer transition-all hover:bg-[#ff4f5a] hover:text-white hover:-translate-y-1 hover:border-transparent">{icon}</div>
          ))}
        </div>
        <div className="text-[12px] text-[#64748b] mt-4 font-medium">© 2026 UTE Tech. Become A Better Developer.</div>
      </div>

      <div className="flex gap-20 max-sm:flex-wrap max-sm:gap-8">
        <div className="flex flex-col gap-3">
          <h4 className="text-white text-[13.5px] font-bold uppercase tracking-[0.5px] mb-2">Khóa Học</h4>
          <Link to="/courses" className="text-[13px] text-[#94a3b8] no-underline hover:text-white hover:pl-1 transition-all">Khóa học Zoom</Link>
          <Link to="/courses" className="text-[13px] text-[#94a3b8] no-underline hover:text-white hover:pl-1 transition-all">Khóa học Video</Link>
          <Link to="/blogs" className="text-[13px] text-[#94a3b8] no-underline hover:text-white hover:pl-1 transition-all">Blog Lập Trình</Link>
          <a href="#tutorial" className="text-[13px] text-[#94a3b8] no-underline hover:text-white hover:pl-1 transition-all">Tutorial</a>
        </div>
        <div className="flex flex-col gap-3">
          <h4 className="text-white text-[13.5px] font-bold uppercase tracking-[0.5px] mb-2">Hỗ Trợ</h4>
          <a href="#about" className="text-[13px] text-[#94a3b8] no-underline hover:text-white hover:pl-1 transition-all">Về chúng tôi</a>
          <a href="#policy" className="text-[13px] text-[#94a3b8] no-underline hover:text-white hover:pl-1 transition-all">Chính sách bảo mật</a>
          <a href="#support" className="text-[13px] text-[#94a3b8] no-underline hover:text-white hover:pl-1 transition-all">Hỗ trợ học viên</a>
          <a href="#contact" className="text-[13px] text-[#94a3b8] no-underline hover:text-white hover:pl-1 transition-all">Liên hệ</a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
