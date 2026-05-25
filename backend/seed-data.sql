USE appdb;
-- ============================================
-- SEED DATA FOR LEARNING SYSTEM DATABASE
-- Password: Learning@2026 -> Hash: $2b$10$kOKJQnT8bjmV5Vp38DvbJ.nHdf5XRHvdnwQu1nL9wjp7rTG5ZtAue
-- ============================================

-- Insert Roles
INSERT INTO roles (id, name) VALUES
(1, 'Admin'),
(2, 'User');

-- Insert Users (Learning@2026 password hashed with bcrypt)
INSERT INTO users (id, email, password, fullName, address, phoneNumber, gender, image, isVerified, roleId, positionId, createdAt, updatedAt) VALUES
(1, 'nthau.91nvt@gmail.com', '$2b$10$kOKJQnT8bjmV5Vp38DvbJ.nHdf5XRHvdnwQu1nL9wjp7rTG5ZtAue', 'Nguyễn Văn Trường', '123 Main Street, Ho Chi Minh City, Vietnam', '0912345678', 1, NULL, 1, 1, 'admin', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'user1@example.com', '$2b$10$kOKJQnT8bjmV5Vp38DvbJ.nHdf5XRHvdnwQu1nL9wjp7rTG5ZtAue', 'John Doe', '456 Oak Avenue, Ha Noi, Vietnam', '0987654321', 1, NULL, 1, 2, 'developer', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 'user2@example.com', '$2b$10$kOKJQnT8bjmV5Vp38DvbJ.nHdf5XRHvdnwQu1nL9wjp7rTG5ZtAue', 'Jane Smith', '789 Pine Road, Da Nang, Vietnam', '0901234567', 0, NULL, 1, 2, 'designer', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(4, 'user3@example.com', '$2b$10$kOKJQnT8bjmV5Vp38DvbJ.nHdf5XRHvdnwQu1nL9wjp7rTG5ZtAue', 'Michael Johnson', '321 Elm Street, Can Tho, Vietnam', '0923456789', 1, NULL, 1, 2, 'tester', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(5, 'user4@example.com', '$2b$10$kOKJQnT8bjmV5Vp38DvbJ.nHdf5XRHvdnwQu1nL9wjp7rTG5ZtAue', 'Sarah Williams', '654 Maple Drive, Hai Phong, Vietnam', '0934567890', 0, NULL, 1, 2, 'manager', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 'user5@example.com', '$2b$10$kOKJQnT8bjmV5Vp38DvbJ.nHdf5XRHvdnwQu1nL9wjp7rTG5ZtAue', 'David Brown', '987 Cedar Lane, Ho Chi Minh City, Vietnam', '0945678901', 1, NULL, 1, 2, 'developer', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 'user6@example.com', '$2b$10$kOKJQnT8bjmV5Vp38DvbJ.nHdf5XRHvdnwQu1nL9wjp7rTG5ZtAue', 'Emily Davis', '111 Birch Street, Ha Noi, Vietnam', '0956789012', 0, NULL, 1, 2, 'designer', '2026-05-23 00:00:00', '2026-05-23 00:00:00');

-- Insert OTPs
INSERT INTO otps (userId, code, type, isUsed, expiresAt, createdAt) VALUES
(1, '123456', 'forgot_password', 0, '2026-05-23 00:15:00', '2026-05-23 00:00:00'),
(2, '654321', 'forgot_password', 0, '2026-05-23 00:15:00', '2026-05-23 00:00:00'),
(3, '111111', 'register', 0, '2026-05-23 00:15:00', '2026-05-23 00:00:00'),
(4, '222222', 'forgot_password', 0, '2026-05-23 00:15:00', '2026-05-23 00:00:00'),
(5, '333333', 'forgot_password', 1, '2026-05-22 23:00:00', '2026-05-22 22:00:00');

-- Insert Courses
INSERT INTO courses (id, title, description, overview, price, slug, thumbnail, status, type, category, rating, reviewCount, lessonCount, startDate, schedule, isFeatured, createdAt, updatedAt) VALUES
(1, 'Backend NodeJS 2026', '54 bài lập trình Backend với Node.js, Express.js, và các công nghệ hiện đại.', 'Khóa học hoàn chỉnh về Backend NodeJS từ cơ bản đến nâng cao. Bạn sẽ học cách xây dựng RESTful API, quản lý cơ sở dữ liệu, xử lý lỗi và triển khai ứng dụng.', 7200000.00, 'backend-nodejs-2026', 'thumbnail1.png', 'published', 'video', 'Backend', 4.8, 12, 54, '2026-05-22', 'T2, T4, T6 · 21h - 23h', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Fullstack Web 2026', '92 bài học về Frontend + Backend để trở thành Fullstack Developer.', 'Khóa học toàn diện về Fullstack Web Development. Học cách xây dựng các ứng dụng web hoàn chỉnh với Frontend (HTML, CSS, JavaScript, React) và Backend (Node.js, Express, MongoDB).', 12800000.00, 'fullstack-web-2026', 'thumbnail2.png', 'published', 'zoom', 'Fullstack', 4.9, 18, 92, '2026-04-04', 'T3, T5, T7 · 19h - 21h', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 'C++ Cơ bản → Nâng cao', '40 bài học C++ với các bài tập trên OJ (Online Judge).', 'Học lập trình C++ từ những kiến thức cơ bản nhất đến những kỹ năng nâng cao. Bạn sẽ hiểu rõ về con trỏ, quản lý bộ nhớ, STL và áp dụng vào giải quyết các bài toán phức tạp.', 2850000.00, 'cpp-co-ban-nang-cao', 'thumbnail3.png', 'published', 'video', 'C++', 4.7, 8, 40, NULL, 'Tự học - Bất cứ lúc nào', 0, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(4, 'Java Hướng Đối Tượng', '40 bài học Java OOP từ cơ bản đến ứng dụng thực tế.', 'Nắm vững các nguyên lý Lập trình Hướng Đối Tượng (OOP) thông qua Java. Bạn sẽ học về Class, Inheritance, Polymorphism, và cách áp dụng chúng vào các dự án thực tế.', 3000000.00, 'java-huong-doi-tuong', 'thumbnail4.png', 'published', 'zoom', 'Java', 4.6, 10, 40, '2026-05-25', 'T3, T5, T6 · 21h - 23h', 0, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(5, 'Cơ Sở Dữ Liệu & SQL', '26 bài học về SQL, Database Design và các khái niệm CSDL cơ bản.', 'Khóa học về Cơ Sở Dữ Liệu Quan Hệ và SQL. Từ các khái niệm cơ bản như bảng, khóa chính, khóa ngoài đến các truy vấn phức tạp và tối ưu hóa hiệu suất.', 2700000.00, 'co-so-du-lieu-sql', 'thumbnail5.png', 'published', 'video', 'Database', 4.5, 7, 26, NULL, 'Tự học - Bất cứ lúc nào', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 'Lập Trình Python AI/ML', '48 bài học Python cho Machine Learning và Artificial Intelligence.', 'Tìm hiểu về Machine Learning và Artificial Intelligence với Python. Bạn sẽ học các thư viện như NumPy, Pandas, Scikit-learn, TensorFlow và áp dụng vào các dự án thực tế.', 5200000.00, 'lap-trinh-python-ai-ml', 'thumbnail6.png', 'published', 'video', 'Python', 4.9, 15, 48, '2026-06-10', 'T2, T4, T6 · 19h - 21h', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 'ReactJS Từ Đầu', '35 bài học ReactJS - thư viện JavaScript hiện đại nhất.', 'Trở thành Frontend Developer giỏi với ReactJS. Bạn sẽ học Components, Hooks, State Management, Routing và cách xây dựng các Single Page Application (SPA) chuyên nghiệp.', 3100000.00, 'reactjs-tu-dau', 'thumbnail7.png', 'published', 'video', 'Frontend', 4.8, 14, 35, NULL, 'Tự học - Bất cứ lúc nào', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(8, 'DevOps & Docker', '30 bài học về Container, Docker, Kubernetes và CI/CD.', 'Nắm vững kỹ năng DevOps hiện đại. Học cách containerize ứng dụng với Docker, triển khai trên Kubernetes, và xây dựng CI/CD pipeline tự động.', 4800000.00, 'devops-docker', 'thumbnail8.png', 'published', 'zoom', 'DevOps', 4.7, 11, 30, '2026-06-15', 'T3, T6 · 20h - 22h', 0, '2026-05-23 00:00:00', '2026-05-23 00:00:00');

-- Insert Course Objectives
INSERT INTO course_objectives (courseId, content, orderIndex, createdAt, updatedAt) VALUES
(1, 'Hiểu rõ cấu trúc của Node.js và Event Loop', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(1, 'Xây dựng RESTful API với Express.js', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(1, 'Quản lý cơ sở dữ liệu với MongoDB hoặc MySQL', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(1, 'Xử lý xác thực người dùng với JWT', 4, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Làm chủ HTML, CSS và JavaScript', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Xây dựng giao diện người dùng đẹp mắt với React', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Phát triển Backend API mạnh mẽ', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Triển khai ứng dụng web lên production', 4, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 'Nắm vững cú pháp và cấu trúc cơ bản của C++', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 'Hiểu sâu về con trỏ và quản lý bộ nhớ', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 'Sử dụng Standard Template Library (STL)', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(4, 'Hiểu rõ các nguyên lý OOP', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(4, 'Xây dựng ứng dụng Java hoàn chỉnh', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(4, 'Làm việc với Database trong Java', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(5, 'Thiết kế và chuẩn hóa cơ sở dữ liệu', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(5, 'Viết các truy vấn SQL hiệu quả', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(5, 'Tối ưu hóa hiệu suất của cơ sở dữ liệu', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 'Hiểu các khái niệm cơ bản của Machine Learning', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 'Xây dựng mô hình ML với scikit-learn', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 'Deep Learning với TensorFlow và Keras', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 'Làm chủ React Hooks và Function Components', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 'Quản lý state với Redux hoặc Context API', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 'Xây dựng SPA chuyên nghiệp với React', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(8, 'Containerize ứng dụng với Docker', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(8, 'Triển khai với Kubernetes', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(8, 'Xây dựng CI/CD pipeline tự động', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00');

-- Insert Course Outcomes
INSERT INTO course_outcomes (courseId, content, orderIndex, createdAt, updatedAt) VALUES
(1, 'Có thể xây dựng API backend hoàn chỉnh với Node.js', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(1, 'Tự tin xin việc Junior Backend Developer', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(1, 'Có kiến thức để làm việc tại công ty tech', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Có thể xây dựng web application hoàn chỉnh từ A-Z', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Sẵn sàng làm Fullstack Developer tại công ty', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Có dự án portfolio để show CV', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 'Giải được các bài toán C++ trên OJ', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 'Tự tin tham gia các kỳ thi lập trình', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(4, 'Có nền tảng vững về OOP để học các framework Java', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(4, 'Có thể xin việc Java Developer', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(5, 'Thiết kế được schema database chuẩn', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(5, 'Viết được các truy vấn SQL tối ưu', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 'Có thể xây dựng mô hình Machine Learning đơn giản', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 'Sẵn sàng làm việc trong lĩnh vực AI/ML', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 'Xây dựng được SPA hiện đại với React', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 'Có thể xin việc Frontend Developer', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(8, 'Hiểu rõ quy trình DevOps hiện đại', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(8, 'Có thể triển khai ứng dụng trên cloud', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00');

-- Insert Course Reasons
INSERT INTO course_reasons (courseId, content, orderIndex, createdAt, updatedAt) VALUES
(1, 'Node.js là runtime JavaScript phổ biến nhất cho backend', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(1, 'Nhu cầu tuyển dụng Backend Developer rất cao', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(1, 'JavaScript cùng framework giúp fullstack dễ hơn', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Fullstack Developer có mức lương cao nhất hiện nay', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Công ty cần những developer hiểu cả frontend lẫn backend', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Bạn sẽ tự tin phát triển sản phẩm từ đầu', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 'C++ là nền tảng cho các lập trình viên chuyên nghiệp', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 'Cần học C++ để làm game dev, embedded systems', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(4, 'Java vẫn là ngôn ngữ được dùng nhiều trong doanh nghiệp', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(4, 'OOP là kiến thức cốt lõi mà mọi dev phải biết', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(5, 'Dữ liệu là tài sản quý giá của mọi công ty', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(5, 'Kỹ năng SQL được đánh giá cao trong các cuộc phỏng vấn', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 'AI/ML là tương lai và cơ hội nghề nghiệp lớn', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 'Python là ngôn ngữ #1 cho Data Science & ML', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 'React là thư viện frontend được yêu thích nhất thế giới', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 'Nhu cầu Frontend Developer rất cao', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(8, 'DevOps Engineer có mức lương cao và cơ hội việc tốt', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(8, 'Mọi công ty tech đều cần DevOps', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00');

-- Insert Course Targets
INSERT INTO course_targets (courseId, content, orderIndex, createdAt, updatedAt) VALUES
(1, 'Sinh viên muốn trở thành Backend Developer', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(1, 'Người mới bắt đầu nhưng đã biết JavaScript cơ bản', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(1, 'Lập trình viên muốn học Node.js', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Sinh viên muốn trở thành Fullstack Developer', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Người mới hoàn toàn bắt đầu từ web development', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Dev muốn nâng cao kỹ năng từ frontend lên fullstack', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 'Sinh viên ngành CNTT cần nắm chắc C++', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 'Người muốn tham gia Olympic Tin học', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 'Dev muốn học game development', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(4, 'Sinh viên Java cần nắm chắc OOP', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(4, 'Người muốn xin việc Java Developer', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(5, 'Ai muốn hiểu sâu về cơ sở dữ liệu', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(5, 'Backend Developer cần SQL thành thạo', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 'Sinh viên muốn tìm hiểu về AI/ML', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 'Data Scientist hoặc ML Engineer muốn phát triển', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 'Sinh viên hoặc dev muốn học React', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 'Frontend Developer muốn nâng cao kỹ năng', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(8, 'Backend/DevOps Engineer muốn học DevOps', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(8, 'Ai quan tâm đến deployment và infrastructure', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00');

-- Insert Sections
INSERT INTO sections (courseId, title, orderIndex, createdAt, updatedAt) VALUES
-- Backend NodeJS 2026
(1, 'Giới thiệu Node.js và cài đặt', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(1, 'JavaScript Async/Await và Promise', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(1, 'Express.js cơ bản', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(1, 'Xây dựng RESTful API', 4, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(1, 'Middleware và xác thực', 5, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(1, 'Kết nối Database', 6, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
-- Fullstack Web 2026
(2, 'HTML & CSS Cơ bản', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'JavaScript từ Zero', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'React Fundamentals', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'State Management với Redux', 4, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Backend API Development', 5, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 'Deployment & Best Practices', 6, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
-- C++ Cơ bản
(3, 'Cú pháp C++ cơ bản', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 'Con trỏ và bộ nhớ', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 'OOP trong C++', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 'Standard Template Library', 4, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
-- Java OOP
(4, 'Giới thiệu Java và cài đặt', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(4, 'Class, Object và OOP Concepts', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(4, 'Inheritance và Polymorphism', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(4, 'Exception Handling', 4, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
-- SQL
(5, 'Giới thiệu Cơ sở Dữ liệu', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(5, 'SQL SELECT và WHERE', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(5, 'JOIN và Subqueries', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(5, 'Indexes và Optimization', 4, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
-- Python AI/ML
(6, 'Python Cơ bản cho ML', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 'NumPy và Pandas', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 'Data Visualization', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 'Scikit-learn Basics', 4, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 'Deep Learning với TensorFlow', 5, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
-- React
(7, 'React Hooks', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 'Component Patterns', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 'Context API & State Management', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 'Routing & Navigation', 4, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
-- DevOps
(8, 'Docker Fundamentals', 1, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(8, 'Container Orchestration', 2, '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(8, 'CI/CD Pipelines', 3, '2026-05-23 00:00:00', '2026-05-23 00:00:00');

-- Insert Lessons
INSERT INTO lessons (sectionId, title, lessonType, videoUrl, content, duration, isPreview, orderIndex, createdAt) VALUES
-- Backend NodeJS - Section 1
(1, 'Node.js là gì?', 'video', 'https://example.com/nodejs-intro.mp4', 'Giới thiệu Node.js, Event Loop, và tại sao nó phổ biến', 15, 1, 1, '2026-05-23 00:00:00'),
(1, 'Cài đặt Node.js và npm', 'article', NULL, 'Hướng dẫn chi tiết cài đặt Node.js trên Windows, Mac, Linux', 10, 1, 2, '2026-05-23 00:00:00'),
(1, 'Hello World với Node.js', 'video', 'https://example.com/hello-world.mp4', 'Viết chương trình Hello World đầu tiên', 8, 1, 3, '2026-05-23 00:00:00'),
(1, 'Module và require()', 'video', 'https://example.com/modules.mp4', 'Tìm hiểu về module system trong Node.js', 20, 0, 4, '2026-05-23 00:00:00'),
-- Backend NodeJS - Section 2
(2, 'Promise cơ bản', 'video', 'https://example.com/promise.mp4', 'Hiểu rõ về Promise và async handling', 25, 0, 1, '2026-05-23 00:00:00'),
(2, 'Async/Await', 'video', 'https://example.com/async-await.mp4', 'Sử dụng async/await để viết mã bất đồng bộ', 20, 0, 2, '2026-05-23 00:00:00'),
(2, 'Error Handling', 'video', 'https://example.com/error-handling.mp4', 'Xử lý lỗi trong async code', 15, 0, 3, '2026-05-23 00:00:00'),
-- Backend NodeJS - Section 3
(3, 'Express.js Setup', 'video', 'https://example.com/express-setup.mp4', 'Cài đặt và config Express.js', 12, 1, 1, '2026-05-23 00:00:00'),
(3, 'Routing cơ bản', 'video', 'https://example.com/routing.mp4', 'Định tuyến HTTP requests', 18, 0, 2, '2026-05-23 00:00:00'),
(3, 'Request và Response', 'article', NULL, 'Xử lý request/response objects', 10, 0, 3, '2026-05-23 00:00:00'),
-- Fullstack Web - Section 1
(7, 'HTML Structure', 'video', 'https://example.com/html-structure.mp4', 'Cấu trúc HTML cơ bản', 20, 1, 1, '2026-05-23 00:00:00'),
(7, 'CSS Styling', 'video', 'https://example.com/css-styling.mp4', 'Tạo phong cách cho trang web', 25, 0, 2, '2026-05-23 00:00:00'),
(7, 'Flexbox Layout', 'video', 'https://example.com/flexbox.mp4', 'Sử dụng Flexbox để bố cục responsive', 20, 0, 3, '2026-05-23 00:00:00'),
-- Fullstack Web - Section 2
(8, 'JavaScript Variables & Types', 'video', 'https://example.com/js-vars.mp4', 'Biến và kiểu dữ liệu trong JavaScript', 22, 1, 1, '2026-05-23 00:00:00'),
(8, 'Functions & Scope', 'video', 'https://example.com/js-functions.mp4', 'Hàm và phạm vi biến', 25, 0, 2, '2026-05-23 00:00:00'),
(8, 'DOM Manipulation', 'video', 'https://example.com/dom.mp4', 'Tương tác với DOM', 20, 0, 3, '2026-05-23 00:00:00'),
-- C++ - Section 1
(13, 'C++ Syntax Basics', 'video', 'https://example.com/cpp-basics.mp4', 'Cú pháp cơ bản của C++', 25, 1, 1, '2026-05-23 00:00:00'),
(13, 'Variables & Data Types', 'video', 'https://example.com/cpp-vars.mp4', 'Biến và kiểu dữ liệu trong C++', 20, 0, 2, '2026-05-23 00:00:00'),
(13, 'Control Flow', 'video', 'https://example.com/cpp-control.mp4', 'If, else, loops trong C++', 22, 0, 3, '2026-05-23 00:00:00'),
-- Java - Section 1
(17, 'Java Setup & Hello World', 'video', 'https://example.com/java-setup.mp4', 'Cài đặt Java và viết chương trình đầu tiên', 15, 1, 1, '2026-05-23 00:00:00'),
(17, 'JVM và Bytecode', 'article', NULL, 'Hiểu về Java Virtual Machine', 10, 0, 2, '2026-05-23 00:00:00'),
-- SQL - Section 1
(21, 'Database Concepts', 'video', 'https://example.com/db-concepts.mp4', 'Khái niệm cơ bản về CSDL', 20, 1, 1, '2026-05-23 00:00:00'),
(21, 'Relational Model', 'article', NULL, 'Mô hình quan hệ trong CSDL', 12, 0, 2, '2026-05-23 00:00:00'),
-- Python - Section 1
(25, 'Python Basics', 'video', 'https://example.com/python-basics.mp4', 'Cú pháp Python cơ bản', 25, 1, 1, '2026-05-23 00:00:00'),
(25, 'Libraries Setup', 'article', NULL, 'Cài đặt NumPy, Pandas, Scikit-learn', 10, 0, 2, '2026-05-23 00:00:00'),
-- React - Section 1
(31, 'Hooks Introduction', 'video', 'https://example.com/hooks-intro.mp4', 'Giới thiệu React Hooks', 20, 1, 1, '2026-05-23 00:00:00'),
(31, 'useState Hook', 'video', 'https://example.com/useState.mp4', 'Sử dụng useState để quản lý state', 18, 0, 2, '2026-05-23 00:00:00'),
-- DevOps - Section 1
(35, 'Docker Basics', 'video', 'https://example.com/docker-basics.mp4', 'Giới thiệu về Docker', 22, 1, 1, '2026-05-23 00:00:00'),
(35, 'Images & Containers', 'video', 'https://example.com/images-containers.mp4', 'Docker images và containers', 20, 0, 2, '2026-05-23 00:00:00');

-- Insert Reviews with more details
INSERT INTO reviews (courseId, userId, rating, comment, createdAt, updatedAt) VALUES
(1, 2, 5, 'Khóa Backend NodeJS cực kỳ chất lượng. Thầy dạy chi tiết, code example rõ ràng. Đặc biệt là phần xử lý lỗi và async/await. Sau khóa này mình tự tin xin việc backend.', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(1, 3, 4, 'Nội dung rất hay, bao quát hầu như mọi khía cạnh của Node.js. Giáo viên giải thích rõ ràng. Chỉ là nhịp độ hơi nhanh ở những phần cuối.', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 4, 5, 'Khóa Fullstack Web tuyệt vời! Từ HTML/CSS cho đến React và backend, tất cả đều được giải thích kỹ lưỡng. Tôi đã hoàn thành được một dự án hoàn chỉnh sau khóa.', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(2, 5, 5, 'Tuyệt vời! Giảng viên rất tận tâm. Ngoài bài giảng còn có hỗ trợ 24/7. Có bài tập thực hành rất tốt để consolidate kiến thức.', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 6, 5, 'Khóa C++ tuyệt vời. Thầy giảng về con trỏ và bộ nhớ rất dễ hiểu. Các bài tập OJ giúp mình thực hành rất tốt.', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(3, 2, 4, 'Rất tốt nhưng hơi khó ở phần STL. Cần nhiều thời gian để nắm vững. Nhưng khi hiểu rồi thì quá sâu sắc.', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(4, 7, 5, 'Khóa Java OOP rất cơ bản nhưng rất sâu. Giải thích cụ thể về Inheritance, Polymorphism. Rất hữu ích cho những người muốn hiểu OOP.', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(5, 2, 4, 'SQL khóa rất hữu ích. Giảng viên dạy cả lý thuyết lẫn thực hành. Tôi đã có thể viết những truy vấn phức tạp sau khóa.', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(6, 5, 5, 'Khóa Python AI/ML tuyệt vời! Tôi đã từ một người không biết gì về ML đến việc có thể xây dựng mô hình đơn giản. Thầy dạy về TensorFlow rất tốt.', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 3, 5, 'ReactJS khóa rất hay. Hooks, Context API, tất cả đều được giải thích rõ ràng. Dự án cuối khóa giúp tôi có một portfolio project tốt.', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(7, 6, 4, 'Tốt lắm, nhưng giá hơi cao. Nội dung xứng đáng nhưng có thể giảm giá cho sinh viên.', '2026-05-23 00:00:00', '2026-05-23 00:00:00'),
(8, 4, 5, 'DevOps khóa rất thực tiễn. Tôi đã học cách containerize app, deploy với Docker. CI/CD pipeline cũng rất chi tiết.', '2026-05-23 00:00:00', '2026-05-23 00:00:00');
