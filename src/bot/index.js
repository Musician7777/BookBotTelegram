/**
 * BookBot - Main Bot File
 * Telegram bot that analyzes books using Gemini AI
 */

require('dotenv').config();
const { Telegraf } = require('telegraf');
const logger = require('../utils/logger');
const { handleChannelPost } = require('./handlers');
// const { testConnection } = require('../services/sheetClient'); // COMMENTED OUT - Sheets disabled for now

// Validate environment variables
function validateEnv() {
    const required = [
        'TELEGRAM_BOT_TOKEN',
        'RESOURCES_CHANNEL_ID',
        'ANALYZED_CHANNEL_ID',
        'GEMINI_API_KEY'
    ];

    const missing = required.filter(key => !process.env[key]);

    if (missing.length > 0) {
        logger.error(`Missing required environment variables: ${missing.join(', ')}`);
        process.exit(1);
    }

    logger.success('Environment variables validated');
}

// Initialize bot
async function initBot() {
    try {
        logger.info('Starting BookBot...');

        // Validate environment
        validateEnv();

        // Create bot instance
        const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);

        logger.info('Google Sheets integration is currently disabled');

        // Set up handlers
        bot.on('channel_post', handleChannelPost);

        // Error handling
        bot.catch((err, ctx) => {
            logger.error('Bot error occurred', err);
            logger.debug('Error context:', {
                updateType: ctx.updateType,
                chatId: ctx.chat?.id
            });
        });

        // Graceful shutdown
        process.once('SIGINT', () => {
            logger.info('SIGINT received, stopping bot...');
            bot.stop('SIGINT');
        });

        process.once('SIGTERM', () => {
            logger.info('SIGTERM received, stopping bot...');
            bot.stop('SIGTERM');
        });

        // Start bot
        await bot.launch();

        logger.success('✅ BookBot is running!');
        logger.info(`Monitoring channel: ${process.env.RESOURCES_CHANNEL_ID}`);
        logger.info(`Posting to channel: ${process.env.ANALYZED_CHANNEL_ID}`);

        return bot;
    } catch (error) {
        logger.error('Failed to initialize bot', error);
        process.exit(1);
    }
}

// Start the bot
initBot();
