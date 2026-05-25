import React from "react";
import CourseCard from "./CourseCard";

const CourseGrid = ({ courses, loading, isInitialLoad }) => {
  if (isInitialLoad && loading) {
    return (
      <div className="text-center py-10 text-[#85B7EB] text-lg flex flex-col items-center gap-2.5 w-full">
        <div className="border-4 border-[rgba(133,183,235,0.3)] border-t-[#378ADD] rounded-full w-10 h-10 animate-spin"></div>
        Đang tải khóa học...
      </div>
    );
  }

  if (courses.length === 0 && !loading) {
    return (
      <div className="text-center py-10 text-[#64748B] text-lg w-full">
        Không tìm thấy khóa học nào phù hợp với tìm kiếm của bạn.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-4 max-[1120px]:grid-cols-3 max-md:grid-cols-2 max-sm:grid-cols-1 gap-5 w-full">
      {courses.map((course, idx) => (
        <CourseCard key={`${course.id}-${idx}`} course={course} index={idx} />
      ))}
    </div>
  );
};

export default CourseGrid;
