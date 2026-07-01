const errorHandler = (err, req, res, next) => {
  console.error("❌ Hệ thống gặp lỗi:", err);

  const status = err.status || 500;
  const message = err.message || "Lỗi server nội bộ";

  return res.status(status).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && { error: err.stack })
  });
};

module.exports = errorHandler;
