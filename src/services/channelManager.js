/**
 * Channel Manager Service
 * Handles posting to channels and managing message references
 */

const axios = require('axios');
const logger = require('../utils/logger');
const { formatAnalysisMessage } = require('../utils/formatters');

/**
 * Check if an image URL is valid (returns 200 OK and is an image)
 * @param {string} url - URL to check
 * @returns {Promise<boolean>} True if valid
 */
async function isValidImageUrl(url) {
    try {
        const response = await axios.head(url, { timeout: 2000 });
        return response.status === 200 && response.headers['content-type'].startsWith('image/');
    } catch (error) {
        return false;
    }
}

/**
 * Generate message link for a channel post
 * @param {number} channelId - Channel ID
 * @param {number} messageId - Message ID
 * @returns {string} Message link
 */
function generateMessageLink(channelId, messageId) {
    // Remove the -100 prefix from channel ID for the link
    const linkChannelId = channelId.toString().replace('-100', '');
    return `https://t.me/c/${linkChannelId}/${messageId}`;
}

/**
 * Post analysis to the Analyzed Books channel
 * @param {Object} bot - Telegram bot instance
 * @param {number} analyzedChannelId - ID of Analyzed Books channel
 * @param {Object} analysis - Analysis data
 * @param {string} resourcesLink - Link to original message in Resources channel
 * @returns {Promise<Object>} Posted message object
 */
async function postAnalysisToChannel(bot, analyzedChannelId, analysis, resourcesLink) {
    try {
        logger.info('Posting analysis to Analyzed Books channel');

        const formattedMessage = formatAnalysisMessage(analysis, resourcesLink);
        let sentMessage;

        // 1. Try to send high-res cover image as a separate message
        // Smart fallback strategy for covers
        if (analysis.isbn && analysis.isbn.length >= 10) {
            let coverUrl = null;
            const isbn = analysis.isbn;

            // Priority 1: OpenLibrary Large (High quality, user contributed)
            // default=false ensure 404 if no image exists logic
            const olLarge = `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`;

            // Priority 2: Google Books Zoom 1 (Thumbnail - seemingly small but reliable content)
            // Note: Zoom 3 often returns placeholders. Zoom 0 is great but sometimes restricted.
            // Using Zoom 0 as secondary attempt.
            const gbLarge = `https://books.google.com/books/content?vid=ISBN${isbn}&printsec=frontcover&img=1&zoom=0`;
            const gbThumbnail = `https://books.google.com/books/content?vid=ISBN${isbn}&printsec=frontcover&img=1&zoom=1`;

            logger.info('Checking cover image availability...');

            if (await isValidImageUrl(olLarge)) {
                coverUrl = olLarge;
                logger.info('Selected OpenLibrary Large cover');
            } else if (await isValidImageUrl(gbLarge)) {
                coverUrl = gbLarge;
                logger.info('Selected Google Books Large (Zoom 0) cover');
            } else {
                // Fallback to thumbnail, usually always exists even if low res
                coverUrl = gbThumbnail;
                logger.info('Selected Google Books Thumbnail fallback');
            }

            try {
                if (coverUrl) {
                    logger.info(`Attempting to send cover image: ${coverUrl}`);

                    // Send photo with MINIMAL caption
                    await bot.telegram.sendPhoto(
                        analyzedChannelId,
                        coverUrl,
                        {
                            caption: `📖 <b>${analysis.bookName}</b>\n<i>${analysis.author}</i>`,
                            parse_mode: 'HTML'
                        }
                    );
                    logger.success('Cover image posted successfully');
                }
            } catch (error) {
                logger.warn('Failed to send cover image (might be protected or invalid), skipping', error.message);
            }
        }

        // 2. Send the full analysis as a text message
        sentMessage = await bot.telegram.sendMessage(
            analyzedChannelId,
            formattedMessage,
            {
                parse_mode: 'HTML',
                disable_web_page_preview: false
            }
        );

        logger.success('Analysis text posted successfully');
        return sentMessage;
    } catch (error) {
        logger.error('Error posting analysis to channel', error);
        throw error;
    }
}

/**
 * Add reference comment to original resource message
 * This creates a bidirectional link between the resource and analysis
 * @param {Object} bot - Telegram bot instance
 * @param {number} resourcesChannelId - ID of Resources channel
 * @param {number} originalMessageId - ID of original message
 * @param {string} analysisLink - Link to analysis message
 */
async function addReferenceToResource(bot, resourcesChannelId, originalMessageId, analysisLink) {
    try {
        logger.info('Adding reference to original resource');

        const referenceText = `✅ <b>Analysis Complete</b>\n\n📊 <a href="${analysisLink}">View Analysis</a>`;

        // Reply to the original message to create the reference
        await bot.telegram.sendMessage(
            resourcesChannelId,
            referenceText,
            {
                reply_to_message_id: originalMessageId,
                parse_mode: 'HTML'
            }
        );

        logger.success('Reference added to resource');
    } catch (error) {
        logger.error('Error adding reference to resource', error);
        // Don't throw - this is not critical to the main flow
    }
}

/**
 * Delete a message (used for removing the "Analyzing..." loader)
 * @param {Object} bot - Telegram bot instance
 * @param {number} chatId - Chat/Channel ID
 * @param {number} messageId - Message ID to delete
 */
async function deleteMessage(bot, chatId, messageId) {
    try {
        await bot.telegram.deleteMessage(chatId, messageId);
        logger.info('Loader message deleted');
    } catch (error) {
        logger.warn('Could not delete message', error);
        // Don't throw - message might already be deleted or not exist
    }
}

/**
 * Complete workflow: post analysis and create bidirectional references
 * @param {Object} bot - Telegram bot instance  
 * @param {Object} params - Parameters object
 * @param {number} params.resourcesChannelId - Resources channel ID
 * @param {number} params.analyzedChannelId - Analyzed Books channel ID
 * @param {number} params.originalMessageId - Original message ID in Resources
 * @param {Object} params.analysis - Analysis data
 * @param {number} params.loaderMessageId - ID of "Analyzing..." message to delete
 * @returns {Promise<Object>} Object with message links
 */
async function publishAnalysis(bot, params) {
    const {
        resourcesChannelId,
        analyzedChannelId,
        originalMessageId,
        analysis,
        loaderMessageId
    } = params;

    try {
        // Generate link to original resource
        const resourcesLink = generateMessageLink(resourcesChannelId, originalMessageId);

        // Post analysis to Analyzed Books channel
        const analysisMessage = await postAnalysisToChannel(
            bot,
            analyzedChannelId,
            analysis,
            resourcesLink
        );

        // Generate link to analysis message
        const analysisLink = generateMessageLink(analyzedChannelId, analysisMessage.message_id);

        // Add reference back to the original resource
        await addReferenceToResource(
            bot,
            resourcesChannelId,
            originalMessageId,
            analysisLink
        );

        // Delete the "Analyzing..." loader message
        if (loaderMessageId) {
            await deleteMessage(bot, resourcesChannelId, loaderMessageId);
        }

        return {
            resourcesLink,
            analysisLink,
            analysisMessageId: analysisMessage.message_id
        };
    } catch (error) {
        logger.error('Error in publish analysis workflow', error);
        throw error;
    }
}

module.exports = {
    postAnalysisToChannel,
    addReferenceToResource,
    deleteMessage,
    publishAnalysis,
    generateMessageLink
};
