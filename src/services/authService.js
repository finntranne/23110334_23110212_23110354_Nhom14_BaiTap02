// services/authService.js
const db = require("../models"); // Đường dẫn đến file index.js trong thư mục models
const bcrypt = require("bcryptjs");

const checkUserEmail = async (userEmail) => {
    return await db.User.findOne({
        where: { email: userEmail },
        include: [{ model: db.Role }] // Bao gồm thông tin Role để kiểm tra quyền
    });
};

const handleUserLogin = async (email, password) => {
    try {
        const user = await checkUserEmail(email);
        
        if (!user) {
            return {
                errCode: 1,
                message: "Email không tồn tại trong hệ thống"
            };
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return {
                errCode: 2,
                message: "Mật khẩu không chính xác"
            };
        }

        // Lấy tên role từ bảng Role liên kết
        const roleName = user.Role ? user.Role.name : 'user';

        return {
            errCode: 0,
            message: "OK",
            user: {
                id: user.id,
                email: user.email,
                role: roleName,
                firstName: user.firstName,
                lastName: user.lastName
            }
        };
    } catch (error) {
        throw error;
    }
};

module.exports = {
    handleUserLogin
};