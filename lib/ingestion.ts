import Parser from 'rss-parser';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { checkDuplicate, saveArticle, NewsArticle } from './supabase';

const parser = new Parser();

export interface NewsSource {
  name: string;
  url: string;
  type: 'rss' | 'api';
}

const newsSources: NewsSource[] = [
  { name: 'Google News - Technology', url: 'https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGRqTVhZU0FtVnVHZ0pWVXlnQVAB', type: 'rss' },
  { name: 'Google News - World', url: 'https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx1YlY4U0FtVnVHZ0pWVXlnQVAB', type: 'rss' },
  { name: 'Google News - Business', url: 'https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx6TVdZU0FtVnVHZ0pWVXlnQVAB', type: 'rss' },
];

export async function extractFullText(url: string): Promise<string> {
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      },
      timeout: 10000
    });

    const $ = cheerio.load(response.data);

    // Remove script, style, and nav elements
    $('script, style, nav, header, footer, aside, .advertisement, .ad, .social-share').remove();

    // Try to find the main content
    let content = '';

    // Common article selectors
    const selectors = [
      'article',
      '[role="article"]',
      '.article-content',
      '.post-content',
      '.entry-content',
      'main',
      '.content'
    ];

    for (const selector of selectors) {
      const element = $(selector);
      if (element.length) {
        content = element.text().trim();
        if (content.length > 200) break;
      }
    }

    // Fallback to body paragraphs
    if (!content || content.length < 200) {
      content = $('p').map((i, el) => $(el).text()).get().join('\n\n').trim();
    }

    // Clean up whitespace
    content = content.replace(/\s+/g, ' ').trim();

    return content || 'Unable to extract full text';
  } catch (error) {
    console.error('Error extracting full text:', error);
    return 'Error extracting full text';
  }
}

export async function ingestRSSFeed(source: NewsSource): Promise<NewsArticle[]> {
  try {
    const feed = await parser.parseURL(source.url);
    const articles: NewsArticle[] = [];

    for (const item of feed.items) {
      if (!item.link || !item.title) continue;

      // Check for duplicates
      const isDuplicate = await checkDuplicate(item.link, item.title);
      if (isDuplicate) {
        console.log(`Skipping duplicate: ${item.title}`);
        continue;
      }

      // Extract full text
      const fullText = await extractFullText(item.link);

      const article: NewsArticle = {
        source_url: item.link,
        headline: item.title,
        full_text: fullText,
        source_name: source.name,
        published_date: item.pubDate || new Date().toISOString(),
        fact_check_status: 'pending',
      };

      articles.push(article);

      // Save immediately to database
      await saveArticle(article);
    }

    return articles;
  } catch (error) {
    console.error(`Error ingesting RSS feed from ${source.name}:`, error);
    return [];
  }
}

export async function ingestAllSources(): Promise<NewsArticle[]> {
  const allArticles: NewsArticle[] = [];

  for (const source of newsSources) {
    if (source.type === 'rss') {
      const articles = await ingestRSSFeed(source);
      allArticles.push(...articles);
    }
  }

  return allArticles;
}

export async function ingestSingleURL(url: string, sourceName: string = 'Manual Entry'): Promise<NewsArticle | null> {
  try {
    const fullText = await extractFullText(url);

    // Extract title from the page
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 10000
    });

    const $ = cheerio.load(response.data);
    const headline = $('title').text() || $('h1').first().text() || 'Untitled Article';

    // Check for duplicates
    const isDuplicate = await checkDuplicate(url, headline);
    if (isDuplicate) {
      console.log(`Article already exists: ${headline}`);
      return null;
    }

    const article: NewsArticle = {
      source_url: url,
      headline: headline.trim(),
      full_text: fullText,
      source_name: sourceName,
      published_date: new Date().toISOString(),
      fact_check_status: 'pending',
    };

    const id = await saveArticle(article);
    if (id) {
      return { ...article, id };
    }

    return null;
  } catch (error) {
    console.error('Error ingesting single URL:', error);
    return null;
  }
}
