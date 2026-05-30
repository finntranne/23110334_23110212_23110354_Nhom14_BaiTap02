import "./HorizontalCourseSlider.css";
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Eye, Flame } from "lucide-react";

const COURSE_STYLES = [
  { headerClass: "navy", fallbackGradient: "linear-gradient(135deg, #021B33 0%, #042C53 100%)" },
  { headerClass: "blue", fallbackGradient: "linear-gradient(135deg, #0C447C 0%, #062b50 100%)" },
  { headerClass: "green", fallbackGradient: "linear-gradient(135deg, #173803 0%, #27500A 100%)" },
  { headerClass: "purple", fallbackGradient: "linear-gradient(135deg, #251e5e 0%, #3C3489 100%)" },
  { headerClass: "teal", fallbackGradient: "linear-gradient(135deg, #03362b 0%, #085041 100%)" },
];

const renderStars = (rating) => {
  const count = Math.min(5, Math.max(0, Math.round(Number(rating || 5))));
  return (
    <div className="home-star-rating-container" style={{ display: "inline-flex", gap: "2px", color: "#EF9F27" }}>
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

const HorizontalCourseSlider = ({ title, courses = [], type = "sales", loading = false }) => {
  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(4);

  // Compute responsive items per page
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1200) {
        setItemsPerPage(4);
      } else if (window.innerWidth >= 992) {
        setItemsPerPage(3);
      } else if (window.innerWidth >= 768) {
        setItemsPerPage(2);
      } else {
        setItemsPerPage(1);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Reset page when itemsPerPage changes to avoid index out of bounds
  useEffect(() => {
    setCurrentPage(0);
  }, [itemsPerPage]);

  if (loading) {
    return (
      <div className="slider-section-container">
        <div className="slider-header-wrapper">
          <h2 className="home-section-title">{title}</h2>
        </div>
        <div className="slider-loading">
          <div className="spinner"></div>
          <span>Đang tải khóa học...</span>
        </div>
      </div>
    );
  }

  if (!courses || courses.length === 0) {
    return null;
  }

  const totalPages = Math.ceil(courses.length / itemsPerPage);

  const prevPage = () => {
    if (currentPage > 0) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  const nextPage = () => {
    if (currentPage < totalPages - 1) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  // Split courses into pages
  const pages = [];
  for (let i = 0; i < courses.length; i += itemsPerPage) {
    pages.push(courses.slice(i, i + itemsPerPage));
  }

  return (
    <div className="slider-section-container">
      {/* Slider Header */}
      <div className="slider-header-wrapper">
        <h2 className="home-section-title">{title}</h2>

        {/* Navigation Arrows */}
        {totalPages > 1 && (
          <div className="slider-nav-arrows">
            <button
              className={`slider-arrow-btn ${currentPage === 0 ? "disabled" : ""}`}
              onClick={prevPage}
              disabled={currentPage === 0}
              aria-label="Trang trước"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              className={`slider-arrow-btn ${currentPage === totalPages - 1 ? "disabled" : ""}`}
              onClick={nextPage}
              disabled={currentPage === totalPages - 1}
              aria-label="Trang sau"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </div>

      {/* Slider Track Wrapper */}
      <div className="slider-viewport">
        <div
          className="slider-track"
          style={{
            transform: `translateX(-${currentPage * (100 / totalPages)}%)`,
            width: `${totalPages * 100}%`,
          }}
        >
          {pages.map((pageItems, pageIdx) => (
            <div
              key={pageIdx}
              className="slider-page"
              style={{
                width: `${100 / totalPages}%`,
                gridTemplateColumns: `repeat(${itemsPerPage}, 1fr)`,
              }}
            >
              {pageItems.map((course, index) => {
                const idHash = course.id && typeof course.id === "string"
                  ? parseInt(course.id.substring(course.id.length - 6), 16)
                  : (Number(course.id) || 0);
                const styleIndex = (idHash + index) % COURSE_STYLES.length;
                const cardStyle = COURSE_STYLES[styleIndex] || COURSE_STYLES[0];

                const formattedPrice = new Intl.NumberFormat("vi-VN", {
                  style: "currency",
                  currency: "VND",
                }).format(course.price || 0);

                const formattedOriginalPrice = course.originalPrice && course.originalPrice > course.price
                  ? new Intl.NumberFormat("vi-VN", {
                    style: "currency",
                    currency: "VND",
                  }).format(course.originalPrice)
                  : null;

                const courseMeta = course.description ? course.description.split(".")[0] : "";
                const courseSchedule = course.description ? course.description.split(".").slice(1).join(".").trim() : "";

                return (
                  <Link
                    key={course.id}
                    to={`/course/${course.slug || course.id}`}
                    className="home-course-card slider-course-card"
                    style={{ textDecoration: "none" }}
                  >
                    {/* Badge indicator on top corner */}
                    <div className="slider-card-index">#{index + pageIdx * itemsPerPage + 1}</div>

                    <div
                      className={`home-card-header ${cardStyle.headerClass}`}
                      style={
                        course.thumbnail
                          ? {
                            backgroundImage: `linear-gradient(rgba(0,0,0,0.3), rgba(0,0,0,0.7)), url(/images/courses/${course.thumbnail})`,
                            backgroundSize: "cover",
                            backgroundPosition: "center",
                          }
                          : {
                            backgroundImage: cardStyle.fallbackGradient,
                          }
                      }
                    >
                      <div className="home-card-badges">
                        {/* Course Type Badge */}
                        <span
                          className={`home-badge ${course.type === "zoom" ? "home-badge-zoom" : "home-badge-video"
                            }`}
                        >
                          {course.type === "zoom" ? "ZOOM" : "VIDEO"}
                        </span>

                        {/* Discount Badge */}
                        {course.discountPercent > 0 && (
                          <span className="home-badge home-badge-sale">-{course.discountPercent}%</span>
                        )}
                      </div>
                      <div className="home-card-title-text">{course.title}</div>
                    </div>

                    <div className="home-card-body">
                      {/* Interactive Metrics Badge */}
                      {type === "sales" ? (
                        <div className="slider-card-metric sales-metric">
                          <Flame size={14} className="metric-icon" />
                          <span>Đã bán: <strong>{course.sales || 0}</strong> lượt</span>
                        </div>
                      ) : (
                        <div className="slider-card-metric views-metric">
                          <Eye size={14} className="metric-icon" />
                          <span>Lượt xem: <strong>{course.views || 0}</strong></span>
                        </div>
                      )}

                      <div className="home-card-meta">{courseMeta}</div>
                      <div className="home-card-schedule">{courseSchedule || course.schedule}</div>

                      <div className="home-card-rating">
                        {renderStars(course.rating || 5)}
                        <span>({course.reviewCount || 0})</span>
                      </div>

                      <div className="home-card-price">
                        {formattedPrice}
                        {formattedOriginalPrice && (
                          <span className="home-card-price-old">{formattedOriginalPrice}</span>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Slider Pagination Dots */}
      {totalPages > 1 && (
        <div className="slider-dots-wrapper">
          {Array.from({ length: totalPages }).map((_, idx) => (
            <button
              key={idx}
              className={`slider-dot-btn ${currentPage === idx ? "active" : ""}`}
              onClick={() => setCurrentPage(idx)}
              aria-label={`Đi tới trang ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default HorizontalCourseSlider;
