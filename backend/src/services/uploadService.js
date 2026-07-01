const { PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const s3 = require("../config/r2");

/**
 * Upload file to Cloudflare R2
 * @param {Buffer} fileBuffer - File buffer content
 * @param {String} fileName - File name with extension
 * @param {String} mimeType - MIME type of file (e.g., 'video/mp4', 'image/jpeg')
 * @param {String} folder - Optional folder name (e.g., 'avatars')
 * @returns {Promise<{success: boolean, url?: string, error?: string}>}
 */
const uploadToR2 = async (fileBuffer, fileName, mimeType, folder = "", isUniqueName = false) => {
  try {
    let cleanFileName = fileName.replace(/\\/g, '/');
    if (cleanFileName.includes('/')) {
      const parts = cleanFileName.split('/');
      cleanFileName = parts[parts.length - 1];
    }
    const uniqueFileName = isUniqueName ? cleanFileName : `${Date.now()}-${cleanFileName}`;
    const key = folder ? `${folder}/${uniqueFileName}` : uniqueFileName;
    
    const params = {
      Bucket: process.env.R2_BUCKET,
      Key: key,
      Body: fileBuffer,
      ContentType: mimeType,
    };

    const command = new PutObjectCommand(params);
    await s3.send(command);

    // Return direct CDN URL if R2_PUBLIC_URL is configured, otherwise fall back to proxy URL
    const fileUrl = process.env.R2_PUBLIC_URL
      ? `${process.env.R2_PUBLIC_URL.replace(/\/$/, "")}/${key}`
      : `/api/r2-file/${key}`;
    
    return {
      success: true,
      url: fileUrl,
      fileName: key,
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
 * @param {String} fileName - File name or key in R2
 * @returns {Promise<{success: boolean, error?: string}>}
 */
const deleteFromR2 = async (fileName) => {
  try {
    if (!fileName) return { success: true };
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
 * Delete all files matching a prefix in R2
 * @param {String} prefix - Prefix/folder to delete (e.g. "videos/hls-12345/")
 * @returns {Promise<{success: boolean, error?: string}>}
 */
const deletePrefixFromR2 = async (prefix) => {
  try {
    if (!prefix) return { success: true };
    const { ListObjectsV2Command, DeleteObjectsCommand } = require("@aws-sdk/client-s3");
    
    // 1. List all objects with this prefix
    const listParams = {
      Bucket: process.env.R2_BUCKET,
      Prefix: prefix,
    };
    
    const listCommand = new ListObjectsV2Command(listParams);
    const listedObjects = await s3.send(listCommand);
    
    if (!listedObjects.Contents || listedObjects.Contents.length === 0) {
      return { success: true };
    }
    
    // 2. Prepare objects for delete operation
    const deleteParams = {
      Bucket: process.env.R2_BUCKET,
      Delete: {
        Objects: listedObjects.Contents.map(({ Key }) => ({ Key })),
      },
    };
    
    const deleteCommand = new DeleteObjectsCommand(deleteParams);
    await s3.send(deleteCommand);
    
    // 3. If there are more objects (pagination), delete recursively
    if (listedObjects.IsTruncated) {
      await deletePrefixFromR2(prefix);
    }
    
    return { success: true };
  } catch (error) {
    console.error("R2 Delete Prefix Error:", error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Extract file name/key from R2 URL
 * @param {String} fileUrl - Full R2 file URL
 * @returns {String} File name or key (e.g. "avatars/171822...-avatar.png")
 */
const extractFileNameFromUrl = (fileUrl) => {
  if (!fileUrl) return null;
  
  // Handle proxy URL first
  const marker = "/api/r2-file/";
  const index = fileUrl.indexOf(marker);
  if (index !== -1) {
    return fileUrl.substring(index + marker.length);
  }
  
  // Handle direct public URL if configured
  if (process.env.R2_PUBLIC_URL) {
    const publicUrl = process.env.R2_PUBLIC_URL.replace(/\/$/, "");
    if (fileUrl.startsWith(publicUrl)) {
      return fileUrl.substring(publicUrl.length).replace(/^\//, "");
    }
  }

  // Fallback to extract from absolute URL
  try {
    const urlObj = new URL(fileUrl);
    return decodeURIComponent(urlObj.pathname.substring(1));
  } catch (e) {
    const parts = fileUrl.split("/");
    return parts[parts.length - 1];
  }
};

module.exports = {
  uploadToR2,
  deleteFromR2,
  deletePrefixFromR2,
  extractFileNameFromUrl,
};
