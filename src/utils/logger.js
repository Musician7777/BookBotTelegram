/**
 * Logger Utility
 * Provides consistent logging across the application
 */

const logger = {
    /**
     * Log informational messages
     * @param {string} message - The message to log
     * @param {*} data - Optional data to log
     */
    info: (message, data = null) => {
        const timestamp = new Date().toISOString();
        console.log(`[${timestamp}] ℹ️  INFO: ${message}`);
        if (data) console.log(data);
    },

    /**
     * Log error messages
     * @param {string} message - The error message
     * @param {Error|*} error - The error object or additional data
     */
    error: (message, error = null) => {
        const timestamp = new Date().toISOString();
        console.error(`[${timestamp}] ❌ ERROR: ${message}`);
        if (error) {
            if (error.stack) {
                console.error(error.stack);
            } else {
                console.error(error);
            }
        }
    },

    /**
     * Log debug messages
     * @param {string} message - The debug message
     * @param {*} data - Optional data to log
     */
    debug: (message, data = null) => {
        const timestamp = new Date().toISOString();
        console.log(`[${timestamp}] 🔍 DEBUG: ${message}`);
        if (data) console.log(data);
    },

    /**
     * Log success messages
     * @param {string} message - The success message
     */
    success: (message) => {
        const timestamp = new Date().toISOString();
        console.log(`[${timestamp}] ✅ SUCCESS: ${message}`);
    },

    /**
     * Log warning messages
     * @param {string} message - The warning message
     * @param {*} data - Optional data to log
     */
    warn: (message, data = null) => {
        const timestamp = new Date().toISOString();
        console.warn(`[${timestamp}] ⚠️  WARN: ${message}`);
        if (data) console.warn(data);
    }
};

module.exports = logger;
