/**
 * Google Sheets Client Service
 * Handles logging book analysis data to Google Sheets
 */

const { GoogleSpreadsheet } = require('google-spreadsheet');
const logger = require('../utils/logger');
const { SHEET_HEADERS } = require('../config/constants');
const { formatSheetRow } = require('../utils/formatters');

let sheet = null;

/**
 * Initialize Google Sheets client
 * @returns {Promise<Object>} Sheet object
 */
async function initializeSheet() {
    try {
        if (sheet) {
            return sheet;
        }

        logger.info('Initializing Google Sheets client');

        const doc = new GoogleSpreadsheet(process.env.GOOGLE_SHEET_ID);

        // Authenticate with service account
        await doc.useServiceAccountAuth({
            client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
            private_key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n')
        });

        // Load document info
        await doc.loadInfo();
        logger.success(`Connected to sheet: ${doc.title}`);

        // Get or create the first sheet
        sheet = doc.sheetsByIndex[0];

        if (!sheet) {
            logger.info('Creating new sheet');
            sheet = await doc.addSheet({ headerValues: SHEET_HEADERS });
        } else {
            // Load headers
            await sheet.loadHeaderRow();

            // If sheet is empty, set headers
            if (!sheet.headerValues || sheet.headerValues.length === 0) {
                logger.info('Setting up sheet headers');
                await sheet.setHeaderRow(SHEET_HEADERS);
            }
        }

        logger.success('Google Sheets initialized successfully');
        return sheet;
    } catch (error) {
        logger.error('Error initializing Google Sheets', error);
        throw error;
    }
}

/**
 * Add book analysis data to Google Sheet
 * @param {Object} analysis - Analysis data
 * @param {string} resourcesLink - Link to resources message
 * @param {string} analysisLink - Link to analysis message
 * @returns {Promise<void>}
 */
async function addToSheet(analysis, resourcesLink, analysisLink) {
    try {
        logger.info('Adding data to Google Sheet');

        // Ensure sheet is initialized
        const activeSheet = await initializeSheet();

        // Format data for sheet
        const rowData = formatSheetRow(analysis, resourcesLink, analysisLink);

        // Add row to sheet
        await activeSheet.addRow(rowData);

        logger.success('Data added to Google Sheet successfully');
    } catch (error) {
        logger.error('Error adding data to Google Sheet', error);
        // Don't throw - we don't want to fail the entire process if sheet logging fails
    }
}

/**
 * Test connection to Google Sheets
 * @returns {Promise<boolean>} True if connection successful
 */
async function testConnection() {
    try {
        await initializeSheet();
        return true;
    } catch (error) {
        return false;
    }
}

module.exports = {
    initializeSheet,
    addToSheet,
    testConnection
};
