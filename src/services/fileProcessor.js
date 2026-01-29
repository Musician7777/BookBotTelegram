/**
 * File Processor Service
 * Handles downloading and extracting text from various file formats
 */

const fs = require('fs').promises;
const path = require('path');
const axios = require('axios');
const pdfParse = require('pdf-parse'); // v1.1.1 uses default export as function
const logger = require('../utils/logger');
const { TEMP_DIR, FILE_EXTENSIONS } = require('../config/constants');

/**
 * Ensure temp directory exists
 */
async function ensureTempDir() {
    try {
        await fs.mkdir(TEMP_DIR, { recursive: true });
    } catch (error) {
        logger.error('Failed to create temp directory', error);
    }
}

/**
 * Download file from Telegram
 * @param {Object} ctx - Telegraf context
 * @param {string} fileId - Telegram file ID
 * @param {string} fileName - Original file name
 * @returns {Promise<string>} Path to downloaded file
 */
async function downloadFile(ctx, fileId, fileName) {
    try {
        await ensureTempDir();

        // Get file URL from Telegram
        const fileLink = await ctx.telegram.getFileLink(fileId);
        logger.info(`Downloading file: ${fileName}`);

        // Download the file
        const response = await axios({
            method: 'get',
            url: fileLink.href,
            responseType: 'arraybuffer'
        });

        // Save to temp directory
        const filePath = path.join(TEMP_DIR, `${Date.now()}_${fileName}`);
        await fs.writeFile(filePath, response.data);

        logger.success(`File downloaded: ${filePath}`);
        return filePath;
    } catch (error) {
        logger.error('Error downloading file', error);
        throw error;
    }
}

/**
 * Extract text from PDF file
 * @param {string} filePath - Path to PDF file
 * @returns {Promise<string>} Extracted text
 */
async function extractPdfText(filePath) {
    try {
        logger.info('Extracting text from PDF');
        const dataBuffer = await fs.readFile(filePath);
        const data = await pdfParse(dataBuffer);

        // Get text from all pages
        const text = data.text;
        logger.success(`Extracted ${text.length} characters from PDF`);

        return text;
    } catch (error) {
        logger.error('Error extracting PDF text', error);
        throw error;
    }
}

/**
 * Extract text from EPUB file
 * @param {string} filePath - Path to EPUB file
 * @returns {Promise<string>} Extracted text
 */
async function extractEpubText(filePath) {
    try {
        logger.info('Extracting text from EPUB');
        const EPub = require('node-epub');

        // Create promise wrapper for EPub parsing
        const epub = await new Promise((resolve, reject) => {
            const epubReader = new EPub(filePath);
            epubReader.on('end', () => resolve(epubReader));
            epubReader.on('error', (err) => reject(err));
            epubReader.parse();
        });

        let fullText = '';

        // Get metadata
        if (epub.metadata) {
            fullText += `Title: ${epub.metadata.title || ''}\n`;
            fullText += `Author: ${epub.metadata.creator || ''}\n`;
            fullText += `Publisher: ${epub.metadata.publisher || ''}\n\n`;
        }

        // Get content from all chapters
        const chapterIds = epub.flow.map(chapter => chapter.id);

        for (const chapterId of chapterIds) {
            try {
                const chapterContent = await new Promise((resolve, reject) => {
                    epub.getChapter(chapterId, (error, text) => {
                        if (error) reject(error);
                        else resolve(text);
                    });
                });

                // Strip HTML tags for plain text
                const plainText = chapterContent.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
                fullText += plainText + '\n';
            } catch (err) {
                logger.warn(`Failed to extract chapter: ${chapterId}`);
            }
        }

        logger.success(`Extracted ${fullText.length} characters from EPUB`);
        return fullText;
    } catch (error) {
        logger.error('Error extracting EPUB text', error);
        throw error;
    }
}

/**
 * Extract text from plain text file
 * @param {string} filePath - Path to text file
 * @returns {Promise<string>} File contents
 */
async function extractPlainText(filePath) {
    try {
        logger.info('Reading plain text file');
        const text = await fs.readFile(filePath, 'utf-8');
        logger.success(`Read ${text.length} characters from text file`);
        return text;
    } catch (error) {
        logger.error('Error reading text file', error);
        throw error;
    }
}

/**
 * Process file based on type and extract text
 * @param {string} filePath - Path to file
 * @param {string} fileName - Original file name
 * @returns {Promise<string>} Extracted text
 */
async function processFile(filePath, fileName) {
    const ext = path.extname(fileName).toLowerCase();

    try {
        switch (ext) {
            case FILE_EXTENSIONS.PDF:
                return await extractPdfText(filePath);

            case FILE_EXTENSIONS.EPUB:
                return await extractEpubText(filePath);

            case FILE_EXTENSIONS.TXT:
                return await extractPlainText(filePath);

            default:
                throw new Error(`Unsupported file extension: ${ext}`);
        }
    } finally {
        // Clean up the file after processing
        await cleanupFile(filePath);
    }
}

/**
 * Delete temporary file
 * @param {string} filePath - Path to file to delete
 */
async function cleanupFile(filePath) {
    try {
        await fs.unlink(filePath);
        logger.info(`Cleaned up file: ${filePath}`);
    } catch (error) {
        logger.warn(`Failed to cleanup file: ${filePath}`, error);
    }
}

/**
 * Truncate text to a maximum length (for API limits)
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated text
 */
function truncateText(text, maxLength = 50000) {
    if (text.length <= maxLength) {
        return text;
    }

    logger.warn(`Text truncated from ${text.length} to ${maxLength} characters`);
    return text.substring(0, maxLength);
}

module.exports = {
    downloadFile,
    processFile,
    truncateText,
    cleanupFile
};
