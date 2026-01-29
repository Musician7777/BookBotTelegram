# BookBot - Setup Guide

## ✅ What's Been Created

I've successfully built the complete BookBot project with the following structure:

```
bookBot/
├── src/
│   ├── bot/
│   │   ├── index.js              ✅ Main bot initialization
│   │   └── handlers.js           ✅ Message and file handlers
│   ├── services/
│   │   ├── fileProcessor.js      ✅ File download and extraction
│   │   ├── geminiAnalyzer.js     ✅ Gemini API integration
│   │   ├── channelManager.js     ✅ Channel posting and references
│   │   └── sheetClient.js        ✅ Google Sheets integration
│   ├── utils/
│   │   ├── logger.js             ✅ Logging utility
│   │   └── formatters.js         ✅ Output formatting
│   └── config/
│       └── constants.js          ✅ Configuration constants
├── .env                          ✅ Environment variables (configured)
├── .gitignore                    ✅ Git ignore file
├── package.json                  ✅ Project dependencies
└── README.md                     ✅ Documentation
```

## ⚠️ Next Steps Required

### 1. Install Dependencies Manually

There's an npm registry issue preventing automatic installation. Please run these commands **one at a time**:

```bash
cd C:\Users\hhajr\Desktop\bookBot

# Install dependencies individually
npm install telegraf@4.16.3
npm install @google/generative-ai@0.21.0
npm install google-spreadsheet@4.1.2
npm install pdf-parse@1.1.1
npm install epub-parser@0.3.1
npm install dotenv@16.4.5
npm install axios@1.7.9
```

**Alternative method** - If the above doesn't work, try:
```bash
npm config set registry https://registry.npmjs.org/
npm install
```

### 2. Configure Google Sheets (Optional but Recommended)

To enable data logging to Google Sheets, follow these steps:

1. **Go to Google Cloud Console**: https://console.cloud.google.com/
2. **Create/Select Project**
3. **Enable Google Sheets API**:
   - APIs & Services → Library
   - Search "Google Sheets API"
   - Click Enable
4. **Create Service Account**:
   - APIs & Services → Credentials
   - Create Credentials → Service Account
5. **Download JSON Key**:
   - Click on service account
   - Keys tab → Add Key → Create new key
   - Select JSON format
6. **Update .env file** with:
   - `GOOGLE_SHEET_ID` - From your sheet URL
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL` - From JSON (`client_email`)
   - `GOOGLE_PRIVATE_KEY` - From JSON (`private_key`)
7. **Share your Google Sheet** with the service account email as Editor

### 3. Start the Bot

Once dependencies are installed:

```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

## 📝 Current Configuration

Your `.env` file is already configured with:
- ✅ Telegram Bot Token
- ✅ Resources Channel ID: -1003719614063
- ✅ Analyzed Books Channel ID: -1003881146724
- ✅ Gemini API Key
- ⏳ Google Sheets credentials (to be added)

## 🎯 How It Works

1. **User uploads** a book (PDF/EPUB/TXT) or cover image to Resources channel
2. **Bot shows** "📚 Analyzing..." message
3. **Bot downloads** and processes the file
4. **Gemini AI analyzes** the content and extracts:
   - Book name, author, type
   - Publication years
   - Summary
   - Notable quotes
   - Google Books link
5. **Bot posts** formatted analysis to Analyzed Books channel
6. **Bot creates** bidirectional references between channels
7. **Bot logs** data to Google Sheets (if configured)
8. **Bot deletes** the "Analyzing..." message

## 🔧 Troubleshooting

If you encounter any issues after installation, please let me know and I'll help debug!
