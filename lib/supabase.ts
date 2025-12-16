import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key';

export const supabase = createClient(supabaseUrl, supabaseKey);

export interface NewsArticle {
  id?: string;
  source_url: string;
  headline: string;
  full_text: string;
  source_name: string;
  published_date: string;
  fact_check_status: 'pending' | 'verified' | 'flagged' | 'rejected';
  fact_check_notes?: string;
  processed_story?: string;
  created_at?: string;
  updated_at?: string;
}

export async function checkDuplicate(sourceUrl: string, headline: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('articles')
    .select('id, headline')
    .eq('source_url', sourceUrl);

  if (error) {
    console.error('Error checking duplicate:', error);
    return false;
  }

  if (data && data.length > 0) {
    return true;
  }

  // Check headline similarity using simple Levenshtein-based comparison
  const { data: allArticles } = await supabase
    .from('articles')
    .select('headline')
    .limit(100);

  if (allArticles) {
    for (const article of allArticles) {
      const similarity = calculateSimilarity(headline, article.headline);
      if (similarity > 0.9) {
        return true;
      }
    }
  }

  return false;
}

// Simple string similarity calculation
function calculateSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase();
  const s2 = str2.toLowerCase();

  if (s1 === s2) return 1;

  const longer = s1.length > s2.length ? s1 : s2;
  const shorter = s1.length > s2.length ? s2 : s1;

  if (longer.length === 0) return 1;

  const editDistance = levenshteinDistance(s1, s2);
  return (longer.length - editDistance) / longer.length;
}

function levenshteinDistance(str1: string, str2: string): number {
  const matrix: number[][] = [];

  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[str2.length][str1.length];
}

export async function saveArticle(article: NewsArticle): Promise<string | null> {
  const { data, error } = await supabase
    .from('articles')
    .insert([article])
    .select('id')
    .single();

  if (error) {
    console.error('Error saving article:', error);
    return null;
  }

  return data?.id || null;
}

export async function updateArticle(id: string, updates: Partial<NewsArticle>): Promise<boolean> {
  const { error } = await supabase
    .from('articles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    console.error('Error updating article:', error);
    return false;
  }

  return true;
}

export async function getArticles(status?: string) {
  let query = supabase
    .from('articles')
    .select('*')
    .order('created_at', { ascending: false });

  if (status) {
    query = query.eq('fact_check_status', status);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching articles:', error);
    return [];
  }

  return data || [];
}
