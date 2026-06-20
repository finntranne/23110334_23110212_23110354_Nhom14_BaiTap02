const { PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const s3 = require("../config/r2");

/**
 * Upload file to Cloudflare R2
 * @param {Buffer} fileBuffer - File buffer content
 * @param {String} fileName - File name with extension
 * @param {String} mimeType - MIME type of file (e.g., 'video/mp4', 'image/jpeg')
 * @returns {Promise<{success: boolean, url?: string, error?: string}>}
 */
const uploadToR2 = async (fileBuffer, fileName, mimeType) => {
  try {
    const uniqueFileName = `${Date.now()}-${fileName}`;
    
    const params = {
      Bucket: process.env.R2_BUCKET,
      Key: uniqueFileName,
      Body: fileBuffer,
      ContentType: mimeType,
    };

    const command = new PutObjectCommand(params);
    await s3.send(command);

    // Return proxy URL instead of direct R2 URL (handles CORS)
    const proxyUrl = `/api/r2-file/${uniqueFileName}`;
    
    return {
      success: true,
      url: proxyUrl,
      fileName: uniqueFileName,
    };
  } catch (error) {
    console.error("R2 Upload Error:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Delete file from Cloudflare R2
 * @param {String} fileName - File name in R2
 * @returns {Promise<{success: boolean, error?: string}>}
 */
const deleteFromR2 = async (fileName) => {
  try {
    const params = {
      Bucket: process.env.R2_BUCKET,
      Key: fileName,
    };

    const command = new DeleteObjectCommand(params);
    await s3.send(command);

    return { success: true };
  } catch (error) {
    console.error("R2 Delete Error:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Extract file name from R2 URL
 * @param {String} fileUrl - Full R2 file URL
 * @returns {String} File name
 */
const extractFileNameFromUrl = (fileUrl) => {
  if (!fileUrl) return null;
  const parts = fileUrl.split("/");
  return parts[parts.length - 1];
};

module.exports = {
  uploadToR2,
  deleteFromR2,
  extractFileNameFromUrl,
};
