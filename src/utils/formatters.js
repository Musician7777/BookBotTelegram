/**
 * Formatters Utility
 * Formats analysis data for Telegram messages and other outputs
 */

/**
 * Escape HTML special characters for Telegram HTML mode
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
    if (!text) return '';
    // Convert to string if it's not already (handles numbers, etc.)
    const str = String(text);
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

/**
 * Format analysis data as a beautiful Telegram HTML message
 * @param {Object} analysis - Analysis data from Gemini
 * @param {string} resourcesLink - Link to the original message in Resources channel
 * @returns {string} Formatted HTML message
 */
function formatAnalysisMessage(analysis, resourcesLink = null) {
    const {
        bookName,
        author,
        type,
        yearPublished,
        latestEditionYear,
        summary,
        quote1,
        quote2,
        googleBooksLink
    } = analysis;

    let message = `📚 <b>${escapeHtml(bookName)}</b>\n\n`;

    if (author) {
        message += `✍️ <b>Author:</b> ${escapeHtml(author)}\n`;
    }

    if (type) {
        message += `📖 <b>Type:</b> ${escapeHtml(type)}\n`;
    }

    if (yearPublished) {
        message += `📅 <b>First Published:</b> ${escapeHtml(yearPublished)}\n`;
    }

    if (latestEditionYear) {
        message += `🔄 <b>Latest Edition:</b> ${escapeHtml(latestEditionYear)}\n`;
    }

    if (summary) {
        message += `\n📝 <b>Summary:</b>\n${escapeHtml(summary)}\n`;
    }

    // Add quotes if available
    if (quote1 || quote2) {
        message += `\n💬 <b>Notable Quotes:</b>\n`;
        if (quote1) {
            message += `\n<i>"${escapeHtml(quote1)}"</i>`;
        }
        if (quote2) {
            message += `\n\n<i>"${escapeHtml(quote2)}"</i>`;
        }
        message += '\n';
    }

    // Add Google Books link
    if (googleBooksLink) {
        message += `\n🔗 <a href="${escapeHtml(googleBooksLink)}">View on Google Books</a>\n`;
    }

    // Add reference to original resource
    if (resourcesLink) {
        message += `\n📎 <a href="${resourcesLink}">Original Resource</a>`;
    }

    return message;
}

/**
 * Format data for Google Sheets row
 * @param {Object} analysis - Analysis data
 * @param {string} resourcesLink - Link to resources message
 * @param {string} analysisLink - Link to analysis message
 * @returns {Object} Formatted row data
 */
function formatSheetRow(analysis, resourcesLink = '', analysisLink = '') {
    const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format

    return {
        Date: date,
        'Book Name': analysis.bookName || '',
        'Author': analysis.author || '',
        'Type': analysis.type || '',
        'Year Published': analysis.yearPublished || '',
        'Latest Edition Year': analysis.latestEditionYear || '',
        'Summary': analysis.summary || '',
        'Quote 1': analysis.quote1 || '',
        'Quote 2': analysis.quote2 || '',
        'Google Books Link': analysis.googleBooksLink || '',
        'Resources Message Link': resourcesLink,
        'Analysis Message Link': analysisLink
    };
}

module.exports = {
    escapeHtml,
    formatAnalysisMessage,
    formatSheetRow
};
