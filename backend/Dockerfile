# Sử dụng Node.js LTS (bản alpine rút gọn để giảm dung lượng)
FROM node:20-alpine

# Thiết lập thư mục làm việc trong container
WORKDIR /app

# Sao chép các file quản lý dependency trước
COPY package*.json ./

# Cài đặt các thư viện cần thiết (chỉ cài dependencies dùng cho production)
RUN npm ci --only=production

# Sao chép toàn bộ mã nguồn
COPY . .

# Expose cổng mà Express app đang lắng nghe (mặc định là 3000)
EXPOSE 3000

# Chạy server Node.js khi khởi động container
CMD ["node", "src/server.js"]
