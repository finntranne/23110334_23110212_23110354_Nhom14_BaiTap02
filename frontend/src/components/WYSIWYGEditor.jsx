import React, { useRef, useEffect } from "react";
import {
  AlignLeft,
  AlignCenter,
  AlignRight
} from "lucide-react";

const cleanHtmlOfColors = (html) => {
  if (!html) return "";
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");

  // 1. Clean style attributes
  const elementsWithStyle = doc.querySelectorAll("[style]");
  elementsWithStyle.forEach((el) => {
    const remainingStyle = el.getAttribute("style") || "";
    const cleanedStyle = remainingStyle
      .split(";")
      .map((s) => s.trim())
      .filter((s) => {
        const parts = s.split(":");
        const prop = parts[0]?.trim().toLowerCase();
        return prop && prop !== "color" && prop !== "background-color" && prop !== "background";
      })
      .join("; ");

    if (cleanedStyle.trim()) {
      el.setAttribute("style", cleanedStyle);
    } else {
      el.removeAttribute("style");
    }
  });

  // 2. Remove color attribute from <font> tags
  const fontElements = doc.querySelectorAll("font");
  fontElements.forEach((el) => {
    el.removeAttribute("color");
  });

  return doc.body.innerHTML;
};

export default function WYSIWYGEditor({ value, onChange, placeholder }) {
  const editorRef = useRef(null);
  const isEditing = useRef(false);

  // Sync value from parent to editor div when not active editing
  useEffect(() => {
    if (editorRef.current && !isEditing.current) {
      if (editorRef.current.innerHTML !== value) {
        editorRef.current.innerHTML = value || "";
      }
    }
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      isEditing.current = true;
      const rawHTML = editorRef.current.innerHTML;
      const cleanedHTML = cleanHtmlOfColors(rawHTML);
      onChange(cleanedHTML);
      // Reset isEditing ref asynchronously after React render cycle
      setTimeout(() => {
        isEditing.current = false;
      }, 0);
    }
  };

  const handleBlur = () => {
    if (editorRef.current) {
      const rawHTML = editorRef.current.innerHTML;
      const cleanedHTML = cleanHtmlOfColors(rawHTML);
      if (editorRef.current.innerHTML !== cleanedHTML) {
        editorRef.current.innerHTML = cleanedHTML;
      }
      onChange(cleanedHTML);
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    const html = e.clipboardData.getData("text/html");

    if (html) {
      const cleanedHtml = cleanHtmlOfColors(html);
      document.execCommand("insertHTML", false, cleanedHtml);
    } else {
      document.execCommand("insertText", false, text);
    }
  };

  const execCmd = (command, val = null) => {
    document.execCommand(command, false, val);
    handleInput();
  };

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm focus-within:ring-2 focus-within:ring-cyan-400 focus-within:border-cyan-400 transition-all">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 bg-gray-50 border-b border-gray-200 px-3 py-2 text-gray-600 select-none">
        <button
          type="button"
          onClick={() => execCmd("bold")}
          className="p-1.5 rounded hover:bg-gray-200 hover:text-gray-900 transition font-bold text-sm w-8 h-8 flex items-center justify-center"
          title="In đậm (Ctrl+B)"
        >
          B
        </button>
        <button
          type="button"
          onClick={() => execCmd("italic")}
          className="p-1.5 rounded hover:bg-gray-200 hover:text-gray-900 transition italic text-sm font-serif w-8 h-8 flex items-center justify-center"
          title="In nghiêng (Ctrl+I)"
        >
          I
        </button>
        <button
          type="button"
          onClick={() => execCmd("underline")}
          className="p-1.5 rounded hover:bg-gray-200 hover:text-gray-900 transition underline text-sm w-8 h-8 flex items-center justify-center"
          title="Gạch chân (Ctrl+U)"
        >
          U
        </button>
        <button
          type="button"
          onClick={() => execCmd("strikeThrough")}
          className="p-1.5 rounded hover:bg-gray-200 hover:text-gray-900 transition line-through text-sm w-8 h-8 flex items-center justify-center"
          title="Gạch ngang"
        >
          S
        </button>

        <div className="w-px h-5 bg-gray-200 mx-1.5" />

        <button
          type="button"
          onClick={() => execCmd("insertUnorderedList")}
          className="p-1.5 rounded hover:bg-gray-200 hover:text-gray-900 transition text-sm min-w-8 h-8 flex items-center justify-center px-2 gap-1"
          title="Danh sách không thứ tự"
        >
          • Danh sách
        </button>
        <button
          type="button"
          onClick={() => execCmd("insertOrderedList")}
          className="p-1.5 rounded hover:bg-gray-200 hover:text-gray-900 transition text-sm min-w-8 h-8 flex items-center justify-center px-2 gap-1"
          title="Danh sách có thứ tự"
        >
          1. Danh sách
        </button>

        <div className="w-px h-5 bg-gray-200 mx-1.5" />

        <button
          type="button"
          onClick={() => execCmd("justifyLeft")}
          className="p-1.5 rounded hover:bg-gray-200 hover:text-gray-900 transition w-8 h-8 flex items-center justify-center"
          title="Căn trái"
        >
          <AlignLeft size={16} />
        </button>

        <button
          type="button"
          onClick={() => execCmd("justifyCenter")}
          className="p-1.5 rounded hover:bg-gray-200 hover:text-gray-900 transition w-8 h-8 flex items-center justify-center"
          title="Căn giữa"
        >
          <AlignCenter size={16} />
        </button>

        <button
          type="button"
          onClick={() => execCmd("justifyRight")}
          className="p-1.5 rounded hover:bg-gray-200 hover:text-gray-900 transition w-8 h-8 flex items-center justify-center"
          title="Căn phải"
        >
          <AlignRight size={16} />
        </button>

        <button
          type="button"
          onClick={() => execCmd("removeFormat")}
          className="p-1.5 rounded hover:bg-gray-200 hover:text-red-600 transition text-xs ml-auto"
          title="Xóa định dạng"
        >
          Xóa định dạng
        </button>
      </div>

      {/* Editor Content Area */}
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onBlur={handleBlur}
        onPaste={handlePaste}
        placeholder={placeholder}
        className="px-4 py-3 min-h-[160px] max-h-[350px] overflow-y-auto focus:outline-none text-sm leading-relaxed prose prose-sm max-w-none text-gray-800"
        style={{ outline: "none" }}
      />
    </div>
  );
}
