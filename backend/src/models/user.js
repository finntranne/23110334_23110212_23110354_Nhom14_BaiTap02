"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      // User thuộc Role
      User.belongsTo(models.Role, {
        foreignKey: "roleId",
        targetKey: "id",
      });

      // User có nhiều OTP
      User.hasMany(models.OTP, {
        foreignKey: "userId",
      });

      // User có 1 giỏ hàng
      User.hasOne(models.Cart, {
        foreignKey: "userId",
      });

      // User có nhiều thông báo
      User.hasMany(models.Notification, {
        foreignKey: "userId",
      });

      // User có nhiều enrollments (khóa học đã mua)
      User.hasMany(models.Enrollment, {
        foreignKey: "userId",
      });
    }
  }
  User.init(
    {
      email: DataTypes.STRING,
      password: DataTypes.STRING,
      fullName: DataTypes.STRING,
      address: DataTypes.STRING,
      phoneNumber: DataTypes.STRING,
      gender: DataTypes.BOOLEAN,
      image: DataTypes.STRING,
      roleId: DataTypes.INTEGER,
      positionId: DataTypes.STRING,
      isVerified: DataTypes.BOOLEAN,
    },
    {
      sequelize,
      modelName: "User",
      tableName: "users",
    },
  );
  return User;
};
