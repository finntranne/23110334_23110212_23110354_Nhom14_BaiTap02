const db = require("../models");
const Blog = db.Blog;
const BlogSubmission = db.BlogSubmission;
const slugify = require("slugify");

/**
 * Get all blogs (summary information)
 */
const getBlogs = async (req, res) => {
  try {
    const blogs = await Blog.find({}, "title slug thumbnail category author authorId exercises createdAt")
      .sort({ createdAt: -1 })
      .lean();
    
    // Return with count of exercises instead of entire quiz structures
    const formattedBlogs = blogs.map(b => ({
      ...b,
      exerciseCount: b.exercises ? b.exercises.length : 0,
      exercises: undefined
    }));

    return res.status(200).json({ success: true, data: formattedBlogs });
  } catch (error) {
    console.error("Error in getBlogs:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get a single blog by slug (excludes correct answers for students to prevent cheating)
 */
const getBlogBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const blog = await Blog.findOne({ slug }).lean();
    if (!blog) {
      return res.status(404).json({ success: false, message: "Không tìm thấy bài viết" });
    }

    const userRole = req.user?.role?.toLowerCase();
    const isAdminOrTeacher = userRole === "admin" || userRole === "teacher";

    // Clone exercises and strip correct answer & explanation for students
    if (!isAdminOrTeacher && blog.exercises && blog.exercises.length > 0) {
      blog.exercises = blog.exercises.map(ex => ({
        _id: ex._id,
        question: ex.question,
        options: ex.options
      }));
    }

    // Check if user has already submitted the exercises for this blog
    let userSubmission = null;
    if (req.user) {
      userSubmission = await BlogSubmission.findOne({ userId: req.user.id, blogId: blog._id })
        .sort({ createdAt: -1 })
        .lean();
    }

    return res.status(200).json({
      success: true,
      data: {
        blog,
        userSubmission
      }
    });
  } catch (error) {
    console.error("Error in getBlogBySlug:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Submit answers to exercises, check score, record submission, and return detailed feedback
 */
const submitBlogExercises = async (req, res) => {
  try {
    const { id } = req.params;
    const { answers } = req.body; // Array of selected option indexes (e.g. [0, 2, 1])
    const userId = req.user.id;

    const blog = await Blog.findById(id).lean();
    if (!blog) {
      return res.status(404).json({ success: false, message: "Không tìm thấy bài viết" });
    }

    if (!blog.exercises || blog.exercises.length === 0) {
      return res.status(400).json({ success: false, message: "Bài viết này không có bài tập" });
    }

    if (!answers || !Array.isArray(answers) || answers.length !== blog.exercises.length) {
      return res.status(400).json({ success: false, message: "Vui lòng hoàn thành toàn bộ câu hỏi trước khi nộp" });
    }

    let score = 0;
    const results = blog.exercises.map((ex, idx) => {
      const userAnswer = answers[idx];
      const isCorrect = userAnswer === ex.correctAnswer;
      if (isCorrect) score++;

      return {
        _id: ex._id,
        question: ex.question,
        options: ex.options,
        userAnswer,
        correctAnswer: ex.correctAnswer,
        isCorrect,
        explanation: ex.explanation
      };
    });

    // Save or update submission in database
    let submission = await BlogSubmission.findOne({ userId, blogId: blog._id });
    if (submission) {
      submission.score = score;
      submission.totalQuestions = blog.exercises.length;
      submission.answers = answers;
      submission.createdAt = Date.now();
      await submission.save();
    } else {
      submission = await BlogSubmission.create({
        userId,
        blogId: blog._id,
        score,
        totalQuestions: blog.exercises.length,
        answers
      });
    }

    return res.status(200).json({
      success: true,
      message: "Nộp bài tập rèn luyện thành công!",
      data: {
        score,
        totalQuestions: blog.exercises.length,
        results,
        submissionId: submission._id
      }
    });
  } catch (error) {
    console.error("Error in submitBlogExercises:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Admin: Create a new blog
 */
const createBlog = async (req, res) => {
  try {
    const { title, content, thumbnail, category, exercises } = req.body;
    if (!title || !content) {
      return res.status(400).json({ success: false, message: "Tiêu đề và nội dung là bắt buộc" });
    }

    const baseSlug = slugify(title, { lower: true, locale: "vi" });
    const slug = `${baseSlug}-${Date.now()}`;

    const blog = await Blog.create({
      title,
      slug,
      content,
      thumbnail: thumbnail || "",
      category: category || "Lập trình",
      author: req.user.fullName || "Admin",
      authorId: req.user.id,
      exercises: exercises || []
    });

    return res.status(201).json({ success: true, data: blog });
  } catch (error) {
    console.error("Error in createBlog:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Admin: Update a blog
 */
const updateBlog = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, thumbnail, category, exercises } = req.body;

    const blog = await Blog.findById(id);
    if (!blog) {
      return res.status(404).json({ success: false, message: "Không tìm thấy bài viết" });
    }

    // Authorization check for teachers
    if (req.user.role.toLowerCase() === "teacher" && blog.authorId && blog.authorId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Bạn không có quyền chỉnh sửa bài viết này" });
    }

    const updateData = {
      content,
      thumbnail,
      category,
      exercises: exercises || [],
      updatedAt: Date.now()
    };

    if (title) {
      updateData.title = title;
      const baseSlug = slugify(title, { lower: true, locale: "vi" });
      updateData.slug = `${baseSlug}-${Date.now()}`;
    }

    const updatedBlog = await Blog.findByIdAndUpdate(id, updateData, { new: true });
    return res.status(200).json({ success: true, data: updatedBlog });
  } catch (error) {
    console.error("Error in updateBlog:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Admin: Delete a blog
 */
const deleteBlog = async (req, res) => {
  try {
    const { id } = req.params;
    const blog = await Blog.findById(id);
    if (!blog) {
      return res.status(404).json({ success: false, message: "Không tìm thấy bài viết" });
    }

    // Authorization check for teachers
    if (req.user.role.toLowerCase() === "teacher" && blog.authorId && blog.authorId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Bạn không có quyền xóa bài viết này" });
    }

    await Blog.findByIdAndDelete(id);
    // Clean up corresponding submissions
    await BlogSubmission.deleteMany({ blogId: id });

    return res.status(200).json({ success: true, message: "Xóa bài viết và kết quả bài tập liên quan thành công" });
  } catch (error) {
    console.error("Error in deleteBlog:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getBlogs,
  getBlogBySlug,
  submitBlogExercises,
  createBlog,
  updateBlog,
  deleteBlog
};
