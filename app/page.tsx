'use client';

import { useState, useEffect } from 'react';
import styles from './page.module.css';

interface Article {
  id: string;
  headline: string;
  source_name: string;
  source_url: string;
  published_date: string;
  fact_check_status: string;
  fact_check_notes?: string;
  processed_story?: string;
  created_at: string;
}

export default function Home() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all');
  const [manualUrl, setManualUrl] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    fetchArticles();
  }, [filter]);

  async function fetchArticles() {
    try {
      const url = filter === 'all'
        ? '/api/articles'
        : `/api/articles?status=${filter}`;
      const response = await fetch(url);
      const data = await response.json();
      setArticles(data.articles || []);
    } catch (error) {
      console.error('Error fetching articles:', error);
    }
  }

  async function runIngestion() {
    setLoading(true);
    try {
      const response = await fetch('/api/ingest', {
        method: 'POST',
      });
      const data = await response.json();
      alert(`Ingested ${data.count} new articles`);
      fetchArticles();
    } catch (error) {
      console.error('Error running ingestion:', error);
      alert('Error running ingestion');
    } finally {
      setLoading(false);
    }
  }

  async function ingestManualUrl() {
    if (!manualUrl) return;

    setLoading(true);
    try {
      const response = await fetch('/api/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: manualUrl }),
      });
      const data = await response.json();

      if (data.success) {
        alert('Article ingested successfully');
        setManualUrl('');
        fetchArticles();
      } else {
        alert(data.message || 'Error ingesting article');
      }
    } catch (error) {
      console.error('Error ingesting URL:', error);
      alert('Error ingesting URL');
    } finally {
      setLoading(false);
    }
  }

  async function processArticle(id: string) {
    setProcessingId(id);
    try {
      const response = await fetch('/api/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleId: id }),
      });
      const data = await response.json();

      if (data.success) {
        alert('Article processed successfully');
        fetchArticles();
      } else {
        alert('Error processing article');
      }
    } catch (error) {
      console.error('Error processing article:', error);
      alert('Error processing article');
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>🤖 Agentic News Monitor</h1>
        <p>AI-powered news ingestion, fact-checking, and story generation</p>
      </header>

      <div className={styles.controls}>
        <div className={styles.ingestSection}>
          <button
            onClick={runIngestion}
            disabled={loading}
            className={styles.primaryButton}
          >
            {loading ? 'Ingesting...' : '📥 Ingest News Feeds'}
          </button>

          <div className={styles.manualIngest}>
            <input
              type="url"
              placeholder="Enter article URL to ingest manually..."
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              className={styles.urlInput}
            />
            <button
              onClick={ingestManualUrl}
              disabled={loading || !manualUrl}
              className={styles.secondaryButton}
            >
              Add URL
            </button>
          </div>
        </div>

        <div className={styles.filters}>
          <label>Filter by status:</label>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All Articles</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="flagged">Flagged</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className={styles.articles}>
        <h2>Articles ({articles.length})</h2>

        {articles.length === 0 && (
          <div className={styles.empty}>
            <p>No articles found. Click "Ingest News Feeds" to start monitoring.</p>
          </div>
        )}

        {articles.map((article) => (
          <div key={article.id} className={styles.article}>
            <div className={styles.articleHeader}>
              <h3>{article.headline}</h3>
              <span className={`${styles.badge} ${styles['badge-' + article.fact_check_status]}`}>
                {article.fact_check_status}
              </span>
            </div>

            <div className={styles.articleMeta}>
              <span>📰 {article.source_name}</span>
              <span>📅 {new Date(article.published_date).toLocaleDateString()}</span>
              <a href={article.source_url} target="_blank" rel="noopener noreferrer">
                🔗 View Source
              </a>
            </div>

            {article.fact_check_notes && (
              <div className={styles.factCheck}>
                <strong>Fact-Check Notes:</strong>
                <p>{article.fact_check_notes}</p>
              </div>
            )}

            {article.processed_story && (
              <div className={styles.story}>
                <strong>Generated Story:</strong>
                <div className={styles.storyContent}>
                  {article.processed_story}
                </div>
              </div>
            )}

            {article.fact_check_status === 'pending' && (
              <button
                onClick={() => processArticle(article.id)}
                disabled={processingId === article.id}
                className={styles.processButton}
              >
                {processingId === article.id ? 'Processing...' : '⚡ Process Article'}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
