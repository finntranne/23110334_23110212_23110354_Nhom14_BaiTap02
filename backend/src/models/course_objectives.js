const mongoose = require("mongoose");

const CourseObjectiveSchema = new mongoose.Schema({

  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course", required: true
  },
  content: { type: String, required: true },
  orderIndex: { type: Number, default: 1 },
});


module.exports = mongoose.models.CourseObjective || mongoose.model("CourseObjective", CourseObjectiveSchema);
