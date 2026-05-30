import React from "react";
import { Link } from "react-router-dom";

const HEADER_COLORS = ["navy", "blue", "green", "purple", "teal"];

const renderStars = (rating) => {
  const count = typeof rating === "number" ? Math.round(rating) : 5;
  return (
    <div style={{ display: "inline-flex", gap: "2px" }}>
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

const CourseCard = ({ course, index = 0 }) => {
  const colorClass = HEADER_COLORS[index % HEADER_COLORS.length];

  const typeLabel = course.type === "zoom" ? "ZOOM" : "VIDEO";
  const badgeClass =
    course.type === "zoom" ? "home-badge-zoom" : "home-badge-video";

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
    course.originalPrice && course.originalPrice > course.price
      ? Math.round((1 - course.price / course.originalPrice) * 100)
      : null;

  const headerStyle = course.thumbnail
    ? {
        backgroundImage: `linear-gradient(rgba(0,0,0,0.3), rgba(0,0,0,0.7)), url(/images/courses/${course.thumbnail})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }
    : {};

  return (
    <Link
      to={`/course/${course.slug || course.id}`}
      className="bg-white rounded-[16px] overflow-hidden border border-[#E8ECF0] flex flex-col transition-all duration-[400ms] hover:-translate-y-2 hover:shadow-[0_20px_35px_rgba(4,44,83,0.08)] no-underline text-inherit h-full"
    >
      <div
        className={`h-[100px] px-4 py-3.5 flex flex-col justify-between relative transition-all duration-300 ${
          colorClass === "navy"
            ? "bg-gradient-to-br from-[#021B33] to-[#042C53]"
            : colorClass === "blue"
            ? "bg-gradient-to-br from-[#0C447C] to-[#062b50]"
            : colorClass === "green"
            ? "bg-gradient-to-br from-[#173803] to-[#27500A]"
            : colorClass === "purple"
            ? "bg-gradient-to-br from-[#251e5e] to-[#3C3489]"
            : "bg-gradient-to-br from-[#03362b] to-[#085041]"
        }`}
        style={headerStyle}
      >
        <div className="absolute inset-0 bg-[rgba(0,0,0,0.2)] z-[1] transition-colors duration-300 group-hover:bg-[rgba(0,0,0,0.35)]"></div>
        <div className="flex gap-1.5 justify-end relative z-[5]">
          <span className={`text-[9px] font-semibold px-2 py-[3px] rounded-[4px] tracking-[0.5px] uppercase ${
            course.type === "zoom"
              ? "bg-[#0C447C] text-[#B5D4F4]"
              : "bg-[#085041] text-[#9FE1CB]"
          }`}>{typeLabel}</span>
          {discountPct && (
            <span className="text-[9px] font-semibold px-2 py-[3px] rounded-[4px] tracking-[0.5px] uppercase bg-[#E24B4A] text-white shadow-[0_2px_6px_rgba(226,75,74,0.3)]">-{discountPct}%</span>
          )}
        </div>
        <div className="text-[13.5px] text-white font-semibold leading-[1.45] relative z-[5]" style={{ textShadow: "0 2px 4px rgba(0,0,0,0.5)" }}>{course.title}</div>
      </div>

      <div className="p-4 flex flex-col flex-grow">
        <div className="text-[11.5px] text-[#718096] mb-[5px] font-medium">
          {course.category && (
            <span className="bg-[#E6F1FB] text-[#185FA5] px-2 py-0.5 rounded text-[10px] font-semibold uppercase inline-block">{course.category}</span>
          )}
        </div>
        <div className="text-[11.5px] text-[#A0AEC0] mb-2.5">
          {course.schedule || (course.description ? course.description.split(".")[0] : "")}
        </div>
        <div className="text-[11.5px] flex items-center gap-1.5 mb-3">
          {renderStars(course.rating || 5)}{" "}
          <span className="text-[#718096] font-medium">({course.reviewCount || 0})</span>
        </div>
        <div className="text-[16px] font-bold text-[#185FA5] mt-auto flex items-baseline flex-wrap">
          {priceFormatted}
          {oldPriceFormatted && (
            <span className="text-[11.5px] font-normal text-[#A0AEC0] line-through ml-2">{oldPriceFormatted}</span>
          )}
        </div>
      </div>
    </Link>
  );
};

export default CourseCard;
