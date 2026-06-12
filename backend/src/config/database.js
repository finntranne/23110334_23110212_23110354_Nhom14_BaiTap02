const mongoose = require('mongoose');
const path = require('path');
const dns = require('dns');

// Cấu hình sử dụng DNS Google để tránh lỗi phân giải SRV records (querySrv ECONNREFUSED) trên một số mạng
try {
  dns.setServers(['8.8.8.8', '8.8.4.4']);
  console.log('  🌐 [DNS Resolver] Đã cấu hình Google DNS (8.8.8.8) để tránh lỗi SRV.');
} catch (e) {
  console.warn('⚠️ Cảnh báo: Không thể cấu hình DNS Resolver tự động:', e.message);
}

require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/learning-website';

// Thiết lập kết nối Mongoose
const connectDB = async () => {
  try {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(uri);
      console.log('  🟢 [MongoDB Atlas] Kết nối cơ sở dữ liệu thành công!');
    }
  } catch (err) {
    console.log(process.env.MONGODB_URI);
    console.error('\n  🔴 [MongoDB Atlas] Lỗi kết nối:', err.message);

    process.exit(1);
  }
};

// Hàm giả lập pool.query tương thích ngược nếu có bất kỳ nơi nào chưa kịp chuyển đổi
const dummyQuery = async (sql, values) => {
  console.warn(`⚠️ Cảnh báo: Truy vấn SQL thuần '${sql}' đã được gọi trên kết nối MongoDB. Cần kiểm tra lại repository.`);
  return [[]];
};

module.exports = {
  connectDB,
  uri,
  query: dummyQuery,
  mongoose
};
