// khóa học
"use strict";
const { Model } = require("sequelize");
module.exports = (sequelize, DataTypes) => {
  class Course extends Model {
    static associate(models) {
      Course.hasMany(models.Section, {
        foreignKey: "courseId",
      });
      Course.hasMany(models.CourseReason, {
        foreignKey: "courseId",
      });
      Course.hasMany(models.CourseObjective, {
        foreignKey: "courseId",
      });

      Course.belongsToMany(models.CourseOutcome, {
        foreignKey: "courseId",
      });

      Course.belongsToMany(models.CourseTarget, {
        foreignKey: "courseId",
      });

      Course.hasMany(models.Review, {
        foreignKey: "courseId",
      });
    }
  }
  Course.init(
    {
      title: DataTypes.STRING,
      description: DataTypes.STRING,
      price: DataTypes.DECIMAL(10, 2),
      slug: DataTypes.STRING,
      thumbnail: DataTypes.STRING,
      status: DataTypes.ENUM("draft", "published", "archived"),
      createdAt: DataTypes.DATE,
    },
    {
      sequelize,
      modelName: "Course",
      tableName: "courses",
    },
  );
  return Course;
};
