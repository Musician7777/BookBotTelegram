/**
 * Bot Handlers
 * Handles incoming messages and coordinates the analysis workflow
 */

const logger = require('../utils/logger');
const { MESSAGES } = require('../config/constants');
const { downloadFile, processFile, truncateText } = require('../services/fileProcessor');
const { analyzeBookText, analyzeBookImage } = require('../services/geminiAnalyzer');
const { publishAnalysis } = require('../services/channelManager');
// const { addToSheet } = require('../services/sheetClient'); // COMMENTED OUT - Sheets disabled for now

/**
 * Handle document uploads (PDF, EPUB, TXT files)
 * @param {Object} ctx - Telegraf context
 */
async function handleDocument(ctx) {
    // Only process messages from the Resources channel
    const resourcesChannelId = parseInt(process.env.RESOURCES_CHANNEL_ID);
    const analyzedChannelId = parseInt(process.env.ANALYZED_CHANNEL_ID);

    if (ctx.chat.id !== resourcesChannelId) {
        return; // Ignore messages from other chats
    }

    // For channel posts, use ctx.channelPost instead of ctx.message
    const message = ctx.channelPost || ctx.message;
    const document = message.document;
    const originalMessageId = message.message_id;

    logger.info(`Document received: ${document.file_name}`);

    // Show "Analyzing..." message
    let loaderMessage;
    try {
        loaderMessage = await ctx.reply(MESSAGES.ANALYZING);
    } catch (error) {
        logger.warn('Could not send loader message', error);
    }

    try {
        // Download the file
        const filePath = await downloadFile(ctx, document.file_id, document.file_name);

        // Extract text from file
        const bookText = await processFile(filePath, document.file_name);

        // Truncate text if too long (API limits)
        const processedText = truncateText(bookText);

        // Analyze with Gemini
        const analysis = await analyzeBookText(processedText);

        // Publish analysis and create references
        const { resourcesLink, analysisLink } = await publishAnalysis(ctx, {
            resourcesChannelId,
            analyzedChannelId,
            originalMessageId,
            analysis,
            loaderMessageId: loaderMessage?.message_id
        });

        // Add to Google Sheets (COMMENTED OUT - Sheets disabled for now)
        // await addToSheet(analysis, resourcesLink, analysisLink);

        logger.success('Document processing completed successfully');
    } catch (error) {
        logger.error('Error processing document', error);

        // Delete loader
        if (loaderMessage) {
            try {
                await ctx.telegram.deleteMessage(ctx.chat.id, loaderMessage.message_id);
            } catch (e) { /* ignore */ }
        }

        // Send temporary error message (3s timeout) (User request)
        try {
            const isRateLimit = error.message.includes('429') || error.message.includes('quota') || error.message.includes('limit');
            const errorText = isRateLimit
                ? "⏳ <b>API Limit Reached. Please wait a few seconds...</b>"
                : "⚠️ <b>Analysis Failed. Please try again.</b>";

            const errorMessage = await ctx.reply(errorText, {
                reply_to_message_id: originalMessageId,
                parse_mode: 'HTML'
            });

            // Auto-delete after 3 seconds
            setTimeout(async () => {
                try {
                    await ctx.telegram.deleteMessage(ctx.chat.id, errorMessage.message_id);
                } catch (e) { /* ignore */ }
            }, 3000);

        } catch (e) {
            logger.warn('Could not send error message');
        }
    }
}

/**
 * Handle photo/image uploads (book covers)
 * @param {Object} ctx - Telegraf context
 */
async function handlePhoto(ctx) {
    // Only process messages from the Resources channel
    const resourcesChannelId = parseInt(process.env.RESOURCES_CHANNEL_ID);
    const analyzedChannelId = parseInt(process.env.ANALYZED_CHANNEL_ID);

    if (ctx.chat.id !== resourcesChannelId) {
        return; // Ignore messages from other chats
    }

    // For channel posts, use ctx.channelPost instead of ctx.message
    const message = ctx.channelPost || ctx.message;
    const photos = message.photo;
    const originalMessageId = message.message_id;

    logger.info('Photo received (book cover)');

    // Show "Analyzing..." message
    let loaderMessage;
    try {
        loaderMessage = await ctx.reply(MESSAGES.ANALYZING);
    } catch (error) {
        logger.warn('Could not send loader message', error);
    }

    try {
        // Analyze image with Gemini
        const analysis = await analyzeBookImage(ctx, photos);

        // Publish analysis and create references
        const { resourcesLink, analysisLink } = await publishAnalysis(ctx, {
            resourcesChannelId,
            analyzedChannelId,
            originalMessageId,
            analysis,
            loaderMessageId: loaderMessage?.message_id
        });

        // Add to Google Sheets (COMMENTED OUT - Sheets disabled for now)
        // await addToSheet(analysis, resourcesLink, analysisLink);

        logger.success('Photo processing completed successfully');
    } catch (error) {
        logger.error('Error processing photo', error);

        // Delete loader
        if (loaderMessage) {
            try {
                await ctx.telegram.deleteMessage(ctx.chat.id, loaderMessage.message_id);
            } catch (e) { /* ignore */ }
        }

        // Send temporary error message (3s timeout)
        try {
            const isRateLimit = error.message.includes('429') || error.message.includes('quota') || error.message.includes('limit');
            const errorText = isRateLimit
                ? "⏳ <b>API Limit Reached. Please wait a few seconds...</b>"
                : "⚠️ <b>Analysis Failed. Please try again.</b>";

            const errorMessage = await ctx.reply(errorText, {
                reply_to_message_id: originalMessageId,
                parse_mode: 'HTML'
            });

            // Auto-delete after 3 seconds
            setTimeout(async () => {
                try {
                    await ctx.telegram.deleteMessage(ctx.chat.id, errorMessage.message_id);
                } catch (e) { /* ignore */ }
            }, 3000);

        } catch (e) {
            logger.warn('Could not send error message');
        }
    }
}

/**
 * Handle channel posts - routes to appropriate handler
 * @param {Object} ctx - Telegraf context
 */
async function handleChannelPost(ctx) {
    const message = ctx.channelPost;

    if (message.document) {
        await handleDocument(ctx);
    } else if (message.photo) {
        await handlePhoto(ctx);
    } else {
        logger.debug('Ignoring non-document/photo channel post');
    }
}

module.exports = {
    handleChannelPost,
    handleDocument,
    handlePhoto
};
