# Agentic News Monitor

An AI-powered news monitoring and fact-checking system that automatically ingests news from multiple sources, verifies claims, and generates journalistic stories.

## Features

### 1. Multi-Source News Ingestion
- **RSS Feed Aggregation**: Monitors Google News feeds (Technology, World, Business)
- **Manual URL Input**: Add specific articles via direct URL
- **Smart Deduplication**: Checks against database to prevent duplicate coverage
  - URL-based duplicate detection
  - 90%+ headline similarity detection
- **Full-Text Extraction**: Converts RSS snippets into complete articles

### 2. Intelligent Fact-Checking
- **Automated Claim Extraction**: Uses GPT-4 to identify factual claims
- **External Verification**: Searches via SerpAPI to verify claims
- **AI-Powered Analysis**: Cross-references claims against search results
- **Confidence Scoring**: Provides verification confidence (0-1)
- **Status Classification**:
  - Verified: Claims supported by credible sources
  - Flagged: Questionable claims requiring human review
  - Rejected: Claims contradicting known facts

### 3. Journalistic Story Generation
- **Inverted Pyramid Structure**: Lead -> Body -> Background
- **AP Style Compliance**: Professional news writing standards
- **Fact-Aware Writing**: Incorporates fact-check results

## Tech Stack

- **Framework**: Next.js 14 (React, TypeScript)
- **Database**: Supabase (PostgreSQL)
- **AI Models**: OpenAI GPT-4o
- **Fact-Checking**: SerpAPI for web search
- **Web Scraping**: Cheerio, Axios
- **RSS Parsing**: rss-parser

## Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` file:

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
OPENAI_API_KEY=your_openai_api_key
SERPAPI_API_KEY=your_serpapi_api_key
```

### 3. Set Up Supabase Database
Run the SQL schema in your Supabase project (see supabase-schema.sql)

### 4. Run Development Server
```bash
npm run dev
```

Visit `http://localhost:3000`

## License

MIT
