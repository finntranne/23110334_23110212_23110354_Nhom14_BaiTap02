const mongoose = require("mongoose");

const CourseOutcomeSchema = new mongoose.Schema({

  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course", required: true
  },
  content: { type: String, required: true },
  orderIndex: { type: Number, default: 1 },
});



module.exports = mongoose.models.CourseOutcome || mongoose.model("CourseOutcome", CourseOutcomeSchema);
