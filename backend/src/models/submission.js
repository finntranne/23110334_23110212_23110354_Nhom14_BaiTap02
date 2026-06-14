const mongoose = require("mongoose");

const SubmissionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
  lessonId: { type: mongoose.Schema.Types.ObjectId, ref: "Lesson" },
  quizTitle: { type: String, required: true },
  score: { type: Number, default: null },
  answers: [String],
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.models.Submission || mongoose.model("Submission", SubmissionSchema);
