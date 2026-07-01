const db = require("../models");
const { deleteFromR2, deletePrefixFromR2, extractFileNameFromUrl } = require("./uploadService");

/**
 * Cleanup all resources associated with a course.
 * @param {string} courseId - ID of the course being deleted
 */
const cleanupCourseResources = async (courseId) => {
  try {
    console.log(`[Cleanup Service] Starting resource cleanup for course: ${courseId}`);

    // 1. Find all sections of the course
    const sections = await db.Section.find({ courseId }).lean();
    const sectionIds = sections.map((sec) => sec._id);

    // 2. Find all lessons of those sections
    let lessons = [];
    if (sectionIds.length > 0) {
      lessons = await db.Lesson.find({ sectionId: { $in: sectionIds } }).lean();
    }

    // 3. Delete files of lessons from R2
    for (const lesson of lessons) {
      if (lesson.videoUrl) {
        const fileKey = extractFileNameFromUrl(lesson.videoUrl);
        if (fileKey) {
          if (fileKey.endsWith("playlist.m3u8")) {
            // HLS Video - delete the entire folder prefix
            const folderPrefix = fileKey.substring(0, fileKey.lastIndexOf("/") + 1);
            console.log(`[Cleanup Service] Deleting HLS directory from R2: ${folderPrefix}`);
            await deletePrefixFromR2(folderPrefix);
          } else {
            // Single file upload
            console.log(`[Cleanup Service] Deleting video/article file from R2: ${fileKey}`);
            await deleteFromR2(fileKey);
          }
        }
      }
    }

    // 4. Delete DB records associated with the course
    // Objectives, Outcomes, Reasons, Targets
    await db.CourseObjective.deleteMany({ courseId });
    await db.CourseOutcome.deleteMany({ courseId });
    await db.CourseReason.deleteMany({ courseId });
    await db.CourseTarget.deleteMany({ courseId });

    // Reviews, Cart items, Enrollments, QA, Announcements, Submissions
    await db.Review.deleteMany({ courseId });
    await db.CartItem.deleteMany({ courseId });
    await db.Enrollment.deleteMany({ courseId });
    await db.QA.deleteMany({ courseId });
    await db.Announcement.deleteMany({ courseId });
    await db.Submission.deleteMany({ courseId });

    // Sections and Lessons
    if (sectionIds.length > 0) {
      await db.Lesson.deleteMany({ sectionId: { $in: sectionIds } });
      await db.Section.deleteMany({ courseId });
    }

    console.log(`[Cleanup Service] Successfully completed resource cleanup for course: ${courseId}`);
  } catch (error) {
    console.error(`[Cleanup Service] Error during resource cleanup for course ${courseId}:`, error);
  }
};

module.exports = {
  cleanupCourseResources,
};
