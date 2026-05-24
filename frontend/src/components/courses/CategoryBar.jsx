import React from "react";

const CategoryBar = ({ categories, selectedCategory, onSelectCategory }) => {
  return (
    <div className="flex items-center flex-wrap gap-3 mb-8">
      <span className="font-bold text-[#1B2A4E] text-[14px] whitespace-nowrap">
        Danh mục:
      </span>
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => onSelectCategory(cat)}
            className={`text-[13px] px-4 py-2 rounded-[20px] cursor-pointer border font-medium whitespace-nowrap transition-all duration-300 ${
              selectedCategory === cat
                ? "bg-gradient-to-r from-[#E6F1FB] to-[#CBE0F8] text-[#0C447C] font-semibold border-[#378ADD] shadow-[0_4px_10px_rgba(12,68,124,0.1)]"
                : "bg-white text-[#4A5568] border-[#E2E8F0] hover:bg-[#F8FAFC] hover:border-[#CBD5E1] hover:text-[#0C447C] hover:-translate-y-0.5"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
    </div>
  );
};

export default CategoryBar;
