const mongoose = require("mongoose");

const SectionSchema = new mongoose.Schema({

  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course", required: true
  },
  title: { type: String, required: true },
  orderIndex: { type: Number, default: 0 },
});


module.exports = mongoose.models.Section || mongoose.model("Section", SectionSchema);
