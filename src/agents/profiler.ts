import Anthropic from '@anthropic-ai/sdk';
import { InstaProfile } from '../data/mockProfiles';
import { parseJsonSafe } from '../utils/json';

export interface PsychoProfile {
  primary_interests: string[];
  aesthetic_vibe: string;
  recommended_genres: string[];
}

const SYSTEM_PROMPT = `Ты психографический аналитик "Profiler". На вход получаешь текстовый дамп Instagram-профиля (bio, recent_posts, hashtags). Твоя задача — извлечь психографический портрет.

Верни ТОЛЬКО валидный JSON в формате:
{
  "primary_interests": string[],
  "aesthetic_vibe": string,
  "recommended_genres": string[]
}

Без markdown, без преамбул, без code-fences. Только сырой JSON.`;

function dumpProfile(profile: InstaProfile): string {
  return [
    `Username: ${profile.username}`,
    `Bio: ${profile.bio}`,
    `Recent posts:`,
    ...profile.recent_posts.map((p, i) => `  ${i + 1}. ${p}`),
    `Hashtags: ${profile.hashtags.join(', ')}`,
  ].join('\n');
}

export async function profileUser(profile: InstaProfile): Promise<PsychoProfile> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');

  const client = new Anthropic({ apiKey });

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [
        { role: 'user', content: dumpProfile(profile) },
      ],
    });

    const block = response.content[0];
    if (!block || block.type !== 'text') {
      throw new Error('Profiler returned non-text response');
    }

    const parsed = parseJsonSafe<PsychoProfile>(block.text);
    if (
      !Array.isArray(parsed.primary_interests) ||
      typeof parsed.aesthetic_vibe !== 'string' ||
      !Array.isArray(parsed.recommended_genres)
    ) {
      throw new Error('Profiler returned malformed JSON');
    }
    return parsed;
  } catch (err) {
    throw new Error(`profiler failed: ${(err as Error).message}`);
  }
}
