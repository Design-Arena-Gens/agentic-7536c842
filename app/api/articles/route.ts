import { NextRequest, NextResponse } from 'next/server';
import { getArticles } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status');

    const articles = await getArticles(status || undefined);

    return NextResponse.json({
      success: true,
      articles
    });
  } catch (error) {
    console.error('Error fetching articles:', error);
    return NextResponse.json({
      success: false,
      message: 'Error fetching articles'
    }, { status: 500 });
  }
}
