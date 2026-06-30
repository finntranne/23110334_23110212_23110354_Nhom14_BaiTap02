"use strict";

const database = require("../config/database");

const connectDB = database.connectDB;
const mongoose = database.mongoose;

const db = {
  Role: require("./Role"),
  User: require("./user"),
  OTP: require("./otp"),
  Course: require("./course"),
  CourseObjective: require("./course_objectives"),
  CourseOutcome: require("./course_outcomes"),
  CourseReason: require("./course_reasons"),
  CourseTarget: require("./course_targets"),
  Section: require("./section"),
  Lesson: require("./lesson"),
  Review: require("./review"),
  Cart: require("./cart"),
  CartItem: require("./cartItem"),
  Notification: require("./notification"),
  Enrollment: require("./enrollment"),
  Order: require("./order"),
  Coupon: require("./coupon"),
  QA: require("./qa"),
  Announcement: require("./announcement"),
  Submission: require("./submission"),
  Message: require("./message"),
  Blog: require("./blog"),
  BlogSubmission: require("./blogSubmission"),
  connectDB,
  mongoose
};

module.exports = db;
