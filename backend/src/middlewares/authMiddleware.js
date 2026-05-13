const { verifyToken } = require('../utils/jwtService');

/**
 * Middleware xác thực JWT token
 */
const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Token không được cung cấp'
      });
    }

    const token = authHeader.slice(7);
    const decoded = verifyToken(token);

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: error.message
    });
  }
};

/**
 * Middleware kiểm tra lỗi xác thực
 */
const errorHandler = (err, req, res, next) => {
  console.error('Lỗi:', err);

  const status = err.status || 500;
  const message = err.message || 'Lỗi server nội bộ';

  res.status(status).json({
    success: false,
    message: message,
    ...(process.env.NODE_ENV === 'development' && { error: err })
  });
};

module.exports = {
  authenticate,
  errorHandler
};
