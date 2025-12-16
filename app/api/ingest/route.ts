import { NextRequest, NextResponse } from 'next/server';
import { ingestAllSources, ingestSingleURL } from '@/lib/ingestion';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));

    if (body.url) {
      // Manual URL ingestion
      const article = await ingestSingleURL(body.url);

      if (article) {
        return NextResponse.json({
          success: true,
          article,
          message: 'Article ingested successfully'
        });
      } else {
        return NextResponse.json({
          success: false,
          message: 'Article already exists or could not be ingested'
        }, { status: 400 });
      }
    } else {
      // Batch ingestion from all sources
      const articles = await ingestAllSources();

      return NextResponse.json({
        success: true,
        count: articles.length,
        articles
      });
    }
  } catch (error) {
    console.error('Error in ingest API:', error);
    return NextResponse.json({
      success: false,
      message: 'Error during ingestion'
    }, { status: 500 });
  }
}
