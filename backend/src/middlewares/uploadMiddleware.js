const multer = require("multer");

// Configure multer to store files in memory (for streaming to R2)
const storage = multer.memoryStorage();

// File size limits
const MAX_VIDEO_SIZE = 1024 * 1024 * 500; // 500MB
const MAX_IMAGE_SIZE = 1024 * 1024 * 10; // 10MB

const fileFilter = (req, file, cb) => {
  const videoMimes = ["video/mp4", "video/mpeg", "video/quicktime", "video/x-msvideo"];
  const imageMimes = ["image/jpeg", "image/png", "image/gif", "image/webp"];

  // Get file type from request body
  const fileType = req.body?.fileType || file.fieldname;

  // Check if it's for video or image upload based on fileType parameter
  if (fileType === "video") {
    if (videoMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Định dạng video không hợp lệ. Vui lòng tải lên MP4, MOV, AVI hoặc MPEG."), false);
    }
  } else if (fileType === "thumbnail") {
    if (imageMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Định dạng ảnh không hợp lệ. Vui lòng tải lên JPEG, PNG, GIF hoặc WebP."), false);
    }
  } else {
    cb(null, true); // Allow any file for now, will validate based on MIME type
  }
};

// Multer configuration for video and image uploads
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_VIDEO_SIZE, // Use larger limit for video
  },
});

module.exports = upload;
