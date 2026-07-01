import "./HorizontalCourseSlider.css";
import React, { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import CourseCard from "./courses/CourseCard";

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
    if (i + itemsPerPage > courses.length && courses.length > itemsPerPage) {
      pages.push(courses.slice(courses.length - itemsPerPage));
    } else {
      pages.push(courses.slice(i, i + itemsPerPage));
    }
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
              {pageItems.map((course) => {
                return (
                  <CourseCard
                    key={course.id}
                    course={course}
                    metricType={type}
                  />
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
