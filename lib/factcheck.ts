import axios from 'axios';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || '',
});

const serpApiKey = process.env.SERPAPI_API_KEY || '';

export interface FactCheckResult {
  status: 'verified' | 'flagged' | 'rejected';
  confidence: number;
  notes: string;
  sources: string[];
}

export async function searchForFacts(query: string): Promise<string[]> {
  try {
    const response = await axios.get('https://serpapi.com/search', {
      params: {
        engine: 'google',
        q: query,
        api_key: serpApiKey,
        num: 5
      }
    });

    const results = response.data.organic_results || [];
    return results.map((r: any) => ({
      title: r.title,
      snippet: r.snippet,
      link: r.link
    }));
  } catch (error) {
    console.error('Error searching for facts:', error);
    return [];
  }
}

export async function extractClaims(articleText: string): Promise<string[]> {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: 'You are a fact-checking assistant. Extract all factual claims from the given article text. Return only the claims, one per line. Focus on verifiable facts, statistics, quotes, and assertions.'
        },
        {
          role: 'user',
          content: articleText
        }
      ],
      temperature: 0.3,
    });

    const claimsText = completion.choices[0]?.message?.content || '';
    return claimsText.split('\n').filter(c => c.trim().length > 0);
  } catch (error) {
    console.error('Error extracting claims:', error);
    return [];
  }
}

export async function verifyClaimsWithAI(claims: string[], searchResults: any[]): Promise<FactCheckResult> {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `You are a professional fact-checker. Analyze the claims against the search results provided.

Rules:
- Return "verified" if claims are supported by multiple credible sources
- Return "flagged" if claims are questionable or need human review
- Return "rejected" if claims directly contradict known facts
- Provide confidence score (0-1)
- List sources that support or contradict the claims
- Write detailed notes explaining your assessment

Respond in JSON format:
{
  "status": "verified|flagged|rejected",
  "confidence": 0.0-1.0,
  "notes": "detailed explanation",
  "sources": ["source1", "source2"]
}`
        },
        {
          role: 'user',
          content: `Claims to verify:\n${claims.join('\n')}\n\nSearch results:\n${JSON.stringify(searchResults, null, 2)}`
        }
      ],
      temperature: 0.2,
      response_format: { type: "json_object" }
    });

    const resultText = completion.choices[0]?.message?.content || '{}';
    const result = JSON.parse(resultText);

    return {
      status: result.status || 'flagged',
      confidence: result.confidence || 0.5,
      notes: result.notes || 'Unable to verify',
      sources: result.sources || []
    };
  } catch (error) {
    console.error('Error verifying claims:', error);
    return {
      status: 'flagged',
      confidence: 0,
      notes: 'Error during verification',
      sources: []
    };
  }
}

export async function factCheckArticle(headline: string, fullText: string): Promise<FactCheckResult> {
  // Extract factual claims
  const claims = await extractClaims(fullText);

  if (claims.length === 0) {
    return {
      status: 'verified',
      confidence: 0.7,
      notes: 'No specific factual claims found to verify',
      sources: []
    };
  }

  // Search for each major claim
  const searchPromises = claims.slice(0, 3).map(claim => searchForFacts(claim));
  const searchResults = await Promise.all(searchPromises);
  const flatResults = searchResults.flat();

  // Verify claims against search results
  const result = await verifyClaimsWithAI(claims, flatResults);

  return result;
}
