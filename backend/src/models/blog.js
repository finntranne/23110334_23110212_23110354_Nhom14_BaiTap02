const mongoose = require("mongoose");

const ExerciseSchema = new mongoose.Schema({
  question: { type: String, required: true },
  options: [{ type: String, required: true }],
  correctAnswer: { type: Number, required: true }, // index of correct option
  explanation: { type: String, default: "" }
});

const BlogSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  content: { type: String, required: true },
  thumbnail: { type: String, default: "" },
  category: { type: String, default: "Lập trình" },
  author: { type: String, default: "Admin" },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  exercises: [ExerciseSchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.models.Blog || mongoose.model("Blog", BlogSchema);
