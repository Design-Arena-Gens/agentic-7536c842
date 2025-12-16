import { NextRequest, NextResponse } from 'next/server';
import { supabase, updateArticle } from '@/lib/supabase';
import { factCheckArticle } from '@/lib/factcheck';
import { writeNewsStory, formatStoryForDisplay } from '@/lib/writing';

export async function POST(request: NextRequest) {
  try {
    const { articleId } = await request.json();

    if (!articleId) {
      return NextResponse.json({
        success: false,
        message: 'Article ID is required'
      }, { status: 400 });
    }

    // Fetch the article
    const { data: article, error } = await supabase
      .from('articles')
      .select('*')
      .eq('id', articleId)
      .single();

    if (error || !article) {
      return NextResponse.json({
        success: false,
        message: 'Article not found'
      }, { status: 404 });
    }

    // Step 1: Fact-check the article
    console.log('Starting fact-check for:', article.headline);
    const factCheckResult = await factCheckArticle(article.headline, article.full_text);

    // Step 2: If fact-check passes or is flagged, generate the story
    let processedStory = '';

    if (factCheckResult.status !== 'rejected') {
      console.log('Generating news story...');
      const story = await writeNewsStory(
        article.headline,
        article.full_text,
        factCheckResult.notes
      );
      processedStory = formatStoryForDisplay(story);
    }

    // Step 3: Update the article with results
    const updates = {
      fact_check_status: factCheckResult.status,
      fact_check_notes: `Status: ${factCheckResult.status} (${Math.round(factCheckResult.confidence * 100)}% confidence)\n\n${factCheckResult.notes}\n\nSources: ${factCheckResult.sources.join(', ')}`,
      processed_story: processedStory || 'Story generation skipped due to fact-check failure'
    };

    await updateArticle(articleId, updates);

    return NextResponse.json({
      success: true,
      article: {
        ...article,
        ...updates
      },
      factCheckResult
    });
  } catch (error) {
    console.error('Error processing article:', error);
    return NextResponse.json({
      success: false,
      message: 'Error processing article',
      error: String(error)
    }, { status: 500 });
  }
}
