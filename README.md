# BookBot 📚

A Telegram bot that automatically analyzes books uploaded to a channel using Google's Gemini AI and posts formatted analysis to another channel.

## Features

- 📖 Analyzes books in multiple formats (PDF, EPUB, TXT)
- 🖼️ Supports image analysis for book covers
- 🤖 Uses Gemini AI for intelligent book analysis
- 📊 Automatically logs data to Google Sheets
- 🔗 Creates bidirectional references between channels
- ⏳ Shows loading indicator during analysis

## Analysis Output

For each book, the bot extracts and formats:
- Book name
- Author name
- Book type (biography, novel, etc.)
- Year first published
- Latest edition and year
- Brief summary
- Two spotlighted quotes
- Google Books link

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy the `.env` file and fill in your credentials:

- `TELEGRAM_BOT_TOKEN` - Your bot token from @BotFather
- `RESOURCES_CHANNEL_ID` - Channel where books are uploaded
- `ANALYZED_CHANNEL_ID` - Channel where analysis is posted
- `GEMINI_API_KEY` - Your Gemini API key
- `GOOGLE_SHEET_ID` - Your Google Sheet ID
- `GOOGLE_SERVICE_ACCOUNT_EMAIL` - Service account email
- `GOOGLE_PRIVATE_KEY` - Service account private key

### 3. Google Sheets Setup

Follow these steps to get Google Sheets credentials:

1. **Go to Google Cloud Console**: https://console.cloud.google.com/
2. **Create a new project** (or select an existing one)
3. **Enable Google Sheets API**:
   - Go to "APIs & Services" > "Library"
   - Search for "Google Sheets API"
   - Click "Enable"
4. **Create Service Account**:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "Service Account"
   - Fill in the service account details and create
5. **Download JSON Key**:
   - Click on the created service account
   - Go to "Keys" tab
   - Click "Add Key" > "Create new key"
   - Select "JSON" and download
6. **Extract Credentials**:
   - Open the downloaded JSON file
   - Copy `client_email` to `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - Copy `private_key` to `GOOGLE_PRIVATE_KEY` (keep the quotes and newlines)
7. **Share Your Sheet**:
   - Open your Google Sheet
   - Click "Share"
   - Add the service account email as "Editor"
   - Copy the Sheet ID from URL: `https://docs.google.com/spreadsheets/d/{SHEET_ID}/edit`

### 4. Telegram Setup

1. Make sure your bot is added as an **admin** to both channels
2. The bot needs permission to:
   - Read messages
   - Send messages
   - Delete messages

### 5. Run the Bot

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

## Project Structure

```
bookBot/
├── src/
│   ├── bot/
│   │   ├── index.js          # Main bot initialization
│   │   └── handlers.js       # Message and file handlers
│   ├── services/
│   │   ├── fileProcessor.js  # File download and extraction
│   │   ├── geminiAnalyzer.js # Gemini API integration
│   │   ├── channelManager.js # Channel posting and references
│   │   └── sheetClient.js    # Google Sheets integration
│   ├── utils/
│   │   ├── logger.js         # Logging utility
│   │   └── formatters.js     # Output formatting
│   └── config/
│       └── constants.js      # Configuration constants
├── .env                      # Environment variables
└── package.json
```

## Usage

1. Upload a book (PDF, EPUB, TXT) or book cover image to the Resources channel
2. Bot automatically detects the upload and shows "Analyzing..." message
3. Book is analyzed using Gemini AI
4. Formatted analysis is posted to the Analyzed Books channel
5. Data is logged to Google Sheets
6. Loading message is automatically deleted

## License

ISC
