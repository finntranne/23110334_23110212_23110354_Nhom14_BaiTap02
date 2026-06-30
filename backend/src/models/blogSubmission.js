const mongoose = require("mongoose");

const BlogSubmissionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  blogId: { type: mongoose.Schema.Types.ObjectId, ref: "Blog", required: true },
  score: { type: Number, required: true },
  totalQuestions: { type: Number, required: true },
  answers: [{ type: Number }], // array of selected option indices
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.models.BlogSubmission || mongoose.model("BlogSubmission", BlogSubmissionSchema);
