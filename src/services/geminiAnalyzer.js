/**
 * Gemini Analyzer Service
 * Handles book analysis using Google's Gemini AI
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const logger = require('../utils/logger');
const { GEMINI_MODEL } = require('../config/constants');

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Create analysis prompt for text-based book content
 * @param {string} bookText - Extracted text from book
 * @returns {string} Prompt for Gemini
 */
function createTextAnalysisPrompt(bookText) {
    return `You are a book analysis expert. Analyze the following book content and provide detailed information in JSON format.

Book Content:
${bookText}

Please analyze this book and provide the following information in valid JSON format:
{
  "bookName": "The exact title of the book",
  "author": "The author's full name",
  "isbn": "The ISBN-13 or ISBN-10 of the book (numeric only, remove dashes)",
  "type": "The genre/type (e.g., Biography, Novel, Self-Help, Science Fiction, etc.)",
  "yearPublished": "The year it was first published",
  "latestEditionYear": "The year of the latest edition (if known, otherwise same as first published)",
  "summary": "A concise 2-3 sentence summary that captures the book's main topic and intent",
  "quote1": "First notable or famous quote from the book (if available)",
  "quote2": "Second notable or famous quote from the book (if available)",
  "googleBooksLink": "A Google Books search link"
}

Important:
- If you cannot find specific information (like exact publication year or quotes), make your best educated guess based on the content
- For quotes, prioritize famous or impactful quotes from the book if they exist in the content
- If quotes are not available in the provided text, include meaningful or representative passages instead
- Ensure the JSON is valid and properly formatted
- Return ONLY the JSON object, no additional text`;
}

/**
 * Create analysis prompt for image-based book cover
 * @returns {string} Prompt for image analysis
 */
function createImageAnalysisPrompt() {
    return `You are a book analysis expert. Analyze this book cover image and provide detailed information in JSON format.

Please extract or infer the following information from the book cover and provide it in valid JSON format:
{
  "bookName": "The exact title visible on the cover",
  "author": "The author's name visible on the cover",
  "type": "The likely genre/type based on the cover design and any visible labels (e.g., Biography, Novel, Self-Help, etc.)",
  "yearPublished": "If visible on the cover, otherwise your best estimate",
  "latestEditionYear": "If this appears to be a specific edition, note the year, otherwise same as first published",
  "summary": "A brief 2-3 sentence summary based on any visible description, subtitle, or your knowledge of this book",
  "quote1": "A notable quote from this book if you know one",
  "quote2": "A second notable quote from this book if you know one",
  "googleBooksLink": "A Google Books search link in format: https://www.google.com/search?q=book+[BOOK_NAME]+[AUTHOR]+site:books.google.com"
}

Important:
- Extract exact text visible on the cover
- Use your knowledge base to fill in additional information about well-known books
- If you cannot determine certain information, make educated guesses based on the cover design
- For quotes, use famous quotes from the book if you know them
- Ensure the JSON is valid and properly formatted
- Return ONLY the JSON object, no additional text`;
}

/**
 * Parse JSON response from Gemini, handling various formats
 * @param {string} responseText - Response from Gemini
 * @returns {Object} Parsed analysis data
 */
function parseAnalysisResponse(responseText) {
    try {
        // Try to extract JSON from the response
        // Sometimes Gemini wraps JSON in markdown code blocks
        let jsonText = responseText.trim();

        // Remove markdown code blocks if present
        if (jsonText.startsWith('```json')) {
            jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
        } else if (jsonText.startsWith('```')) {
            jsonText = jsonText.replace(/```\n?/g, '');
        }

        const analysis = JSON.parse(jsonText);

        // Validate required fields
        if (!analysis.bookName) {
            throw new Error('Missing required field: bookName');
        }

        // Programmatically generate Google Books link
        // prioritized ISBN for better preview/cover image
        if (analysis.isbn && analysis.isbn.length >= 10) {
            analysis.googleBooksLink = `https://books.google.com/books?vid=ISBN${analysis.isbn}`;
        } else {
            // Fallback to search query
            const query = `${analysis.bookName} ${analysis.author || ''}`.trim();
            analysis.googleBooksLink = `https://www.google.com/search?tbm=bks&q=${encodeURIComponent(query)}`;
        }

        return analysis;
    } catch (error) {
        logger.error('Error parsing Gemini response', error);
        logger.debug('Response text:', responseText);
        throw new Error('Failed to parse analysis response');
    }
}

/**
 * Analyze book from text content
 * @param {string} bookText - Extracted text from book
 * @returns {Promise<Object>} Analysis results
 */
async function analyzeBookText(bookText) {
    try {
        logger.info('Starting book text analysis with Gemini');

        const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });
        const prompt = createTextAnalysisPrompt(bookText);

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        logger.debug('Received response from Gemini');

        const analysis = parseAnalysisResponse(text);
        logger.success('Book analysis completed');

        return analysis;
    } catch (error) {
        logger.error('Error analyzing book text', error);
        throw error;
    }
}

/**
 * Analyze book from cover image
 * @param {Object} ctx - Telegraf context
 * @param {Array} photos - Photo array from Telegram message
 * @returns {Promise<Object>} Analysis results
 */
async function analyzeBookImage(ctx, photos) {
    try {
        logger.info('Starting book image analysis with Gemini');

        // Get the largest photo
        const photo = photos[photos.length - 1];
        const file = await ctx.telegram.getFile(photo.file_id);
        const fileUrl = `https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_TOKEN}/${file.file_path}`;

        // Download image as base64
        const axios = require('axios');
        const response = await axios.get(fileUrl, { responseType: 'arraybuffer' });
        const base64Image = Buffer.from(response.data).toString('base64');

        const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });
        const prompt = createImageAnalysisPrompt();

        const result = await model.generateContent([
            prompt,
            {
                inlineData: {
                    mimeType: 'image/jpeg',
                    data: base64Image
                }
            }
        ]);

        const analysisResponse = await result.response;
        const text = analysisResponse.text();

        logger.debug('Received image analysis from Gemini');

        const analysis = parseAnalysisResponse(text);
        logger.success('Book image analysis completed');

        return analysis;
    } catch (error) {
        logger.error('Error analyzing book image', error);
        throw error;
    }
}

module.exports = {
    analyzeBookText,
    analyzeBookImage
};
