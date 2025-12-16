import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || '',
});

export interface NewsStory {
  headline: string;
  lede: string;
  body: string;
  summary: string;
}

const JOURNALISTIC_STYLE_GUIDE = `You are a professional news writer following AP Style guidelines.

INVERTED PYRAMID STRUCTURE:
1. Lead/Lede (first paragraph): Most important information - Who, What, When, Where, Why
2. Body: Supporting details in descending order of importance
3. Background: Context and less critical information

WRITING RULES:
- Use active voice
- Short, clear sentences (15-20 words average)
- Avoid jargon and technical terms unless necessary
- Attribute all claims to sources
- Use neutral, objective tone
- No opinion or bias
- Present facts only
- Use quotes sparingly and only when they add value
- Write in third person
- Use AP Style for dates, numbers, titles

STRUCTURE:
- Headline: 6-10 words, clear and informative
- Lede: 25-35 words, answers the 5 W's
- Body: 3-5 paragraphs, organized by importance
- Keep total length under 500 words`;

export async function writeNewsStory(
  headline: string,
  fullText: string,
  factCheckNotes: string
): Promise<NewsStory> {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: JOURNALISTIC_STYLE_GUIDE
        },
        {
          role: 'user',
          content: `Write a professional news story based on this source material:

Original Headline: ${headline}

Source Text:
${fullText}

Fact-Check Notes:
${factCheckNotes}

Generate a complete news story following the inverted pyramid structure. Return JSON with:
{
  "headline": "clear, neutral headline",
  "lede": "25-35 word opening paragraph with key facts",
  "body": "full story body with supporting details",
  "summary": "2-3 sentence summary"
}`
        }
      ],
      temperature: 0.4,
      response_format: { type: "json_object" }
    });

    const resultText = completion.choices[0]?.message?.content || '{}';
    const story = JSON.parse(resultText);

    return {
      headline: story.headline || headline,
      lede: story.lede || '',
      body: story.body || '',
      summary: story.summary || ''
    };
  } catch (error) {
    console.error('Error writing news story:', error);
    return {
      headline: headline,
      lede: 'Unable to generate story',
      body: '',
      summary: ''
    };
  }
}

export async function rewriteWithStyle(
  originalStory: NewsStory,
  styleInstructions: string
): Promise<NewsStory> {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: JOURNALISTIC_STYLE_GUIDE
        },
        {
          role: 'user',
          content: `Rewrite this news story with the following style adjustments:
${styleInstructions}

Original Story:
Headline: ${originalStory.headline}
Lede: ${originalStory.lede}
Body: ${originalStory.body}

Return JSON with the rewritten version.`
        }
      ],
      temperature: 0.5,
      response_format: { type: "json_object" }
    });

    const resultText = completion.choices[0]?.message?.content || '{}';
    const story = JSON.parse(resultText);

    return {
      headline: story.headline || originalStory.headline,
      lede: story.lede || originalStory.lede,
      body: story.body || originalStory.body,
      summary: story.summary || originalStory.summary
    };
  } catch (error) {
    console.error('Error rewriting story:', error);
    return originalStory;
  }
}

export function formatStoryForDisplay(story: NewsStory): string {
  return `# ${story.headline}

${story.lede}

${story.body}

---
*Summary: ${story.summary}*`;
}
