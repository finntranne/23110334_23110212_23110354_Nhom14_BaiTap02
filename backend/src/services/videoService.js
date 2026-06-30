const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const ffmpegPath = require('ffmpeg-static');
const { PutObjectCommand } = require("@aws-sdk/client-s3");
const s3 = require("../config/r2");

/**
 * Transcode an MP4/MOV/AVI video buffer to HLS (.m3u8 and .ts segments) and upload to R2
 * @param {Buffer} fileBuffer - Original video file buffer
 * @param {string} originalName - Original filename
 * @returns {Promise<{success: boolean, url?: string, fileName?: string, error?: string}>}
 */
const transcodeAndUploadHLS = async (fileBuffer, originalName) => {
  const tempDir = path.join(__dirname, '../../temp');
  const hlsDirName = `hls-${Date.now()}`;
  const hlsOutputDir = path.join(tempDir, hlsDirName);
  
  // Clean originalName to avoid path traversal or command issues
  const cleanOriginalName = originalName.replace(/[^a-zA-Z0-9.-]/g, '_');
  const inputFilePath = path.join(tempDir, `input-${Date.now()}-${cleanOriginalName}`);
  
  try {
    // 1. Ensure temp directories exist
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    fs.mkdirSync(hlsOutputDir, { recursive: true });
    
    // 2. Write the buffer to the temporary input file
    await fs.promises.writeFile(inputFilePath, fileBuffer);
    
    // 3. Transcode using ffmpeg
    const playlistPath = path.join(hlsOutputDir, 'playlist.m3u8');
    const segmentPattern = path.join(hlsOutputDir, 'segment_%03d.ts');
    
    const ffmpegArgs = [
      '-i', inputFilePath,
      '-codec:v', 'libx264',
      '-codec:a', 'aac',
      '-map', '0:v',
      '-map', '0:a?',
      '-f', 'hls',
      '-hls_time', '10',
      '-hls_playlist_type', 'vod',
      '-hls_segment_filename', segmentPattern,
      playlistPath
    ];
    
    await new Promise((resolve, reject) => {
      console.log(`Starting HLS Transcoding for ${originalName}`);
      console.log(`Using ffmpeg at: ${ffmpegPath}`);
      const ffmpegProcess = spawn(ffmpegPath, ffmpegArgs);
      
      let stderr = '';
      ffmpegProcess.stderr.on('data', (data) => {
        stderr += data.toString();
      });
      
      ffmpegProcess.on('close', (code) => {
        if (code === 0) {
          console.log(`Transcoding finished successfully for ${originalName}`);
          resolve();
        } else {
          console.error(`ffmpeg failed with code ${code}. Stderr: ${stderr}`);
          reject(new Error(`ffmpeg failed with code ${code}`));
        }
      });
      
      ffmpegProcess.on('error', (err) => {
        console.error('ffmpeg process error:', err);
        reject(err);
      });
    });
    
    // 4. Upload all transcoded files from hlsOutputDir to R2
    const files = await fs.promises.readdir(hlsOutputDir);
    if (files.length === 0) {
      throw new Error("Transcoding succeeded but generated no output files.");
    }
    
    console.log(`Uploading ${files.length} HLS files to R2...`);
    const folderKey = `videos/${hlsDirName}`;
    
    for (const fileName of files) {
      const filePath = path.join(hlsOutputDir, fileName);
      const fileContent = await fs.promises.readFile(filePath);
      const isPlaylist = fileName.endsWith('.m3u8');
      const mimeType = isPlaylist ? 'application/x-mpegURL' : 'video/MP2T';
      const fileKey = `${folderKey}/${fileName}`;
      
      const params = {
        Bucket: process.env.R2_BUCKET,
        Key: fileKey,
        Body: fileContent,
        ContentType: mimeType,
      };
      
      const command = new PutObjectCommand(params);
      await s3.send(command);
    }
    
    console.log(`Successfully uploaded HLS package to R2: ${folderKey}`);
    
    // 5. Generate return URL
    const mainPlaylistKey = `${folderKey}/playlist.m3u8`;
    const playlistUrl = `/api/r2-file/${mainPlaylistKey}`;
      
    return {
      success: true,
      url: playlistUrl,
      fileName: mainPlaylistKey,
    };
    
  } catch (error) {
    console.error("HLS Transcoding/Upload error:", error);
    return {
      success: false,
      error: error.message,
    };
  } finally {
    // 6. Clean up temporary files
    try {
      if (fs.existsSync(inputFilePath)) {
        await fs.promises.unlink(inputFilePath);
      }
      if (fs.existsSync(hlsOutputDir)) {
        await fs.promises.rm(hlsOutputDir, { recursive: true, force: true });
      }
    } catch (cleanupError) {
      console.error("Error during temp files cleanup:", cleanupError);
    }
  }
};

module.exports = {
  transcodeAndUploadHLS,
};
