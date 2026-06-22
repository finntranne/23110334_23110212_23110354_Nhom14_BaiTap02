const mongoose = require("mongoose");

const LessonSchema = new mongoose.Schema({

  sectionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Section", required: true
  },
  title: { type: String, required: true },
  lessonType: { type: String, enum: ["video", "article", "quiz"], default: "video" },
  duration: { type: String, default: "" },
  videoUrl: { type: String, default: "" },
  videoQuestions: [
    {
      timestamp: { type: Number, required: true }, // in seconds
      question: { type: String, required: true },
      options: [{ type: String, required: true }],
      correctAnswer: { type: Number, required: true }, // 0-based index of options
      explanation: { type: String, default: "" }
    }
  ],
  content: { type: String, default: "" },
  isPreview: { type: Boolean, default: false },
  orderIndex: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});



module.exports = mongoose.models.Lesson || mongoose.model("Lesson", LessonSchema);
