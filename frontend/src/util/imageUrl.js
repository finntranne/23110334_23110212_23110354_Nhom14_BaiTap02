/**
 * Convert R2 direct URL to proxy URL
 * @param {string} url - Original URL (direct R2 or relative)
 * @returns {string} - Proxy URL or relative URL
 */
export const getImageUrl = (url) => {
  if (!url) return "https://picsum.photos/400/250";

  const backendUrl = (import.meta.env.VITE_BACKEND_URL || "http://localhost:3000").replace(/\/$/, "");

  // If already a relative/proxy URL, prepend backend URL
  if (url.startsWith("/api")) {
    return `${backendUrl}${url}`;
  }

  // If it's a local image path, return as-is
  if (url.startsWith("/images")) return url;

  // If it's a direct R2 URL, extract filename and convert to proxy URL
  if (url.includes("r2.cloudflarestorage.com")) {
    // Extract filename from URL
    const fileName = url.split("/").pop();
    return `${backendUrl}/api/r2-file/${fileName}`;
  }

  // If base64 data URL, return as-is
  if (url.startsWith("data:")) return url;

  // If already HTTP/HTTPS URL but not R2, return as-is
  if (url.startsWith("http")) return url;

  // If it's a plain R2 key (e.g. courses/unique-file.png), convert to proxy URL
  if (url && typeof url === "string" && !url.startsWith("http") && !url.startsWith("/") && !url.startsWith("data:")) {
    return `${backendUrl}/api/r2-file/${url}`;
  }

  // Default fallback
  return "https://picsum.photos/400/250";
};

/**
 * Convert any R2 file or relative path to absolute URL
 * @param {string} url - Original URL
 * @returns {string} - Resolved URL
 */
export const getFileUrl = (url) => {
  if (!url) return "";

  const backendUrl = (import.meta.env.VITE_BACKEND_URL || "http://localhost:3000").replace(/\/$/, "");

  // If already a relative/proxy URL, prepend backend URL
  if (url.startsWith("/api")) {
    return `${backendUrl}${url}`;
  }

  // If it's a direct R2 URL, convert to proxy URL
  if (url.includes("r2.cloudflarestorage.com")) {
    const fileName = url.split("/").pop();
    return `${backendUrl}/api/r2-file/${fileName}`;
  }

  // If it's a plain R2 key, convert to proxy URL
  if (url && typeof url === "string" && !url.startsWith("http") && !url.startsWith("/") && !url.startsWith("data:")) {
    return `${backendUrl}/api/r2-file/${url}`;
  }

  // Otherwise return as-is
  return url;
};

