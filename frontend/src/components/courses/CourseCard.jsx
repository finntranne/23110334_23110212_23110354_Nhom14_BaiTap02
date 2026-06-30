import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { addToCartThunk } from "../../redux/slices/cartSlice";
import { getImageUrl } from "../../util/imageUrl";
import toast from "react-hot-toast";
import { Flame, Eye } from "lucide-react";

const renderStars = (rating) => {
  const count = Math.min(5, Math.max(0, Math.round(Number(rating || 0))));
  return (
    <div className="inline-flex gap-[2px]">
      {[...Array(5)].map((_, i) => (
        <svg
          key={i}
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill={i < count ? "#EF9F27" : "none"}
          stroke="#EF9F27"
          strokeWidth="2"
          style={{ verticalAlign: "middle" }}
        >
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </div>
  );
};

const parseCourseDetails = (course) => {
  let lessonCount = course.lessonCount || 0;
  if (course.description && course.description.includes("bài")) {
    const match = course.description.match(/(\d+)\s*bài/);
    if (match) lessonCount = match[1];
  }

  let startDate = "Linh hoạt";
  if (course.startDate) {
    startDate = new Date(course.startDate).toLocaleDateString("vi-VN");
  } else if (course.description && course.description.includes("Khai giảng")) {
    const match = course.description.match(/Khai giảng\s*([\d/]+)/);
    if (match) startDate = match[1];
  }

  let scheduleDays = "Linh hoạt (Video)";
  if (course.schedule) {
    const parts = course.schedule.split("·");
    let daysRaw = parts[0]?.trim() || "";
    scheduleDays = daysRaw
      .replace(/\bT2\b/g, "Thứ 2")
      .replace(/\bT3\b/g, "Thứ 3")
      .replace(/\bT4\b/g, "Thứ 4")
      .replace(/\bT5\b/g, "Thứ 5")
      .replace(/\bT6\b/g, "Thứ 6")
      .replace(/\bT7\b/g, "Thứ 7")
      .replace(/\bCN\b/g, "Chủ Nhật");
  } else if (course.description && course.description.includes("Lịch học")) {
    const match = course.description.match(/Lịch học:\s*([^·]+)/);
    if (match) {
      scheduleDays = match[1].trim()
        .replace(/\bT2\b/g, "Thứ 2")
        .replace(/\bT3\b/g, "Thứ 3")
        .replace(/\bT4\b/g, "Thứ 4")
        .replace(/\bT5\b/g, "Thứ 5")
        .replace(/\bT6\b/g, "Thứ 6")
        .replace(/\bT7\b/g, "Thứ 7")
        .replace(/\bCN\b/g, "Chủ Nhật");
    }
  }

  let classHours = "Tự học";
  if (course.schedule && course.schedule.includes("·")) {
    classHours = course.schedule.split("·")[1]?.trim() || "Tự học";
  } else if (course.description && course.description.includes("·")) {
    const parts = course.description.split("·");
    const lastPart = parts[parts.length - 1]?.trim() || "";
    if (lastPart.includes("h")) {
      classHours = lastPart.replace(/\.$/, "").trim();
    }
  }

  return { lessonCount, startDate, scheduleDays, classHours };
};

const CourseCard = ({ course, rank, metricType }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { lessonCount, startDate, scheduleDays, classHours } = parseCourseDetails(course);

  const priceFormatted = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(course.price || 0);

  const oldPriceFormatted = course.originalPrice && course.originalPrice > course.price
    ? new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(course.originalPrice)
    : null;

  const discountPct =
    course.discountPercent || (course.originalPrice && course.originalPrice > course.price
      ? Math.round((1 - course.price / course.originalPrice) * 100)
      : null);

  return (
    <Link
      to={`/course/${course.slug || course.id}`}
      className="group bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 no-underline text-inherit flex flex-col relative h-full"
    >

      <div className="relative h-[180px] overflow-hidden bg-slate-900 flex-shrink-0">
        {/* Circle logo top-left */}
        <div className="absolute top-3.5 left-3.5 z-10 w-9 h-9 rounded-full bg-white border border-slate-100 flex items-center justify-center shadow-md overflow-hidden">
          <img src="/logo.jpg" className="p-1 w-full h-full object-contain" onError={(e) => { e.target.src = "/logo.jpg"; }} />
        </div>

        <img
          src={getImageUrl(course.thumbnail)}
          alt={course.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = "https://picsum.photos/400/250";
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-80"></div>

        {/* Purple starburst tilted discount badge in the top-right */}
        {discountPct && (
          <div className="absolute top-3.5 right-3.5 z-20 bg-discount-purple text-white font-extrabold text-[12px] w-[56px] h-[56px] rounded-full flex flex-col items-center justify-center shadow-lg border-2 border-white leading-none transform rotate-[-8deg]">
            <span>Giảm</span>
            <span className="text-[13px] mt-0.5">-{discountPct}%</span>
          </div>
        )}
      </div>

      <div className="p-5 flex flex-col flex-grow">
        <div className="flex items-center gap-1.5 mb-2.5">
          {renderStars(course.rating)}
          <span className="text-[12.5px] text-text-muted font-medium">({course.reviewCount || 0} Đánh giá)</span>
        </div>

        <h4 className="text-[16px] font-extrabold text-text-navy group-hover:text-primary transition-colors line-clamp-2 leading-snug mb-4">
          {course.title}
        </h4>

        {metricType && (
          <div className="mb-4">
            {metricType === "sales" ? (
              <div className="inline-flex items-center gap-1 bg-primary/5 text-primary text-[12px] font-bold px-2.5 py-1 rounded-lg border border-primary/10">
                <Flame size={13} className="animate-pulse" />
                <span>Đã bán: {course.sales || 0} lượt</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1 bg-sky-500/5 text-sky-600 text-[12px] font-bold px-2.5 py-1 rounded-lg border border-sky-500/10">
                <Eye size={13} />
                <span>Lượt xem: {course.views || 0}</span>
              </div>
            )}
          </div>
        )}

        <ul className="space-y-2.5 mb-5 text-[13px] text-[#475569] border-b border-slate-100 pb-5">
          <li className="flex items-center gap-2">
            <svg className="w-5 h-5 text-accent-cyan flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"></path>
            </svg>
            <span className="text-slate-500"><strong className="text-slate-700">{lessonCount}</strong> Bài giảng</span>
          </li>
          <li className="flex items-center gap-2">
            <svg className="w-5 h-5 text-accent-cyan flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5m-9-6h.008v.008H12v-.008zM12 15h.008v.008H12V15zm0 2.25h.008v.008H12v-.008zM9.75 15h.008v.008H9.75V15zm0 2.25h.008v.008H9.75v-.008zM7.5 15h.008v.008H7.5V15zm0 2.25h.008v.008H7.5v-.008zm6.75-4.5h.008v.008h-.008v-.008zm0 2.25h.008v.008h-.008V15zm0 2.25h.008v.008h-.008v-.008zm2.25-4.5h.008v.008H16.5v-.008zm0 2.25h.008v.008H16.5V15z"></path>
            </svg>
            <span className="text-slate-500">Khai giảng: <strong className="text-slate-700">{startDate}</strong></span>
          </li>
          <li className="flex items-center gap-2">
            <svg className="w-5 h-5 text-accent-cyan flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5m-9-6h.008v.008H12v-.008zM12 15h.008v.008H12V15zm0 2.25h.008v.008H12v-.008zM9.75 15h.008v.008H9.75V15zm0 2.25h.008v.008H9.75v-.008zM7.5 15h.008v.008H7.5V15zm0 2.25h.008v.008H7.5v-.008zm6.75-4.5h.008v.008h-.008v-.008zm0 2.25h.008v.008h-.008V15zm0 2.25h.008v.008h-.008v-.008zm2.25-4.5h.008v.008H16.5v-.008zm0 2.25h.008v.008H16.5V15z"></path>
            </svg>
            <span className="text-slate-500">Lịch học: <strong className="text-slate-700">{scheduleDays}</strong></span>
          </li>
          <li className="flex items-center gap-2">
            <svg className="w-5 h-5 text-accent-cyan flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <span className="text-slate-500">Giờ học: <strong className="text-slate-700">{classHours}</strong></span>
          </li>
        </ul>

        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center overflow-hidden border border-slate-200/80 shadow-sm">
            <img src="/logo.jpg" className="p-1 w-full h-full object-contain" />
          </div>
          <span className="text-[13px] font-bold text-text-navy">Đội Ngũ UTE Tech</span>
        </div>

        <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
          <div className="flex items-baseline gap-2.5">
            <span className="text-[19px] font-extrabold text-text-navy">{priceFormatted}</span>
            {oldPriceFormatted && (
              <span className="text-[13px] font-semibold text-slate-400 line-through">{oldPriceFormatted}</span>
            )}
          </div>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              dispatch(addToCartThunk(course.id || course._id))
                .unwrap()
                .then(() => {
                  toast.success("Đã thêm vào giỏ hàng");
                  navigate("/cart");
                })
                .catch((err) => toast.error(err || "Lỗi khi thêm vào giỏ hàng"));
            }}
            className="w-8 h-8 rounded-full bg-primary/5 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors cursor-pointer border-none"
            title="Thêm vào giỏ hàng"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15"></path>
            </svg>
          </button>
        </div>
      </div>
    </Link>
  );
};

export default CourseCard;
