/**
 * Configuration Constants
 * Contains all application-level constants and configuration
 */

module.exports = {
  // Supported file formats
  SUPPORTED_FORMATS: {
    PDF: 'application/pdf',
    EPUB: 'application/epub+zip',
    TEXT: 'text/plain',
    IMAGE: ['image/jpeg', 'image/png', 'image/jpg']
  },

  // File extensions
  FILE_EXTENSIONS: {
    PDF: '.pdf',
    EPUB: '.epub',
    TXT: '.txt'
  },

  // Message templates
  MESSAGES: {
    ANALYZING: '📚 Analyzing...',
    ERROR_PROCESSING: '❌ Error processing the file. Please try again.',
    ERROR_UNSUPPORTED: '⚠️ Unsupported file format. Please upload PDF, EPUB, TXT, or an image file.',
    ERROR_UPLOAD: '❌ Failed to upload analysis. Please check the bot configuration.',
    SUCCESS: '✅ Analysis complete!'
  },

  // Google Sheets configuration
  SHEET_HEADERS: [
    'Date',
    'Book Name',
    'Author',
    'Type',
    'Year Published',
    'Latest Edition Year',
    'Summary',
    'Quote 1',
    'Quote 2',
    'Google Books Link',
    'Resources Message Link',
    'Analysis Message Link'
  ],

  // Gemini API settings
  GEMINI_MODEL: 'gemini-2.5-flash',

  // File size limits (in bytes)
  MAX_FILE_SIZE: 100 * 1024 * 1024, // 100MB

  // Temporary directory for downloads
  TEMP_DIR: './tmp'
};
