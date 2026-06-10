import Anthropic from '@anthropic-ai/sdk';
import { PsychoProfile } from './profiler';
import catalog from '../data/catalog.json';
import { parseJsonSafe } from '../utils/json';

export interface ShowRecommendation {
  title: string;
  reason: string;
}

export interface ShowMatcherResult {
  recommendations: ShowRecommendation[];
}

export interface CatalogShow {
  title: string;
  genres: string[];
  vibe: string;
  netflix: boolean;
  hbo: boolean;
}

const SYSTEM_PROMPT = `Ты эксперт по подбору сериалов для свиданий. На вход получаешь:
1) психографический JSON профиля одного человека,
2) список сериалов из каталога (с жанрами и vibe),
3) опционально — список ранее предложенных тайтлов (excluded), которые НЕЛЬЗЯ повторять.

Подбери ровно ТОП-3 сериала из каталога, которые идеально подойдут для совместного просмотра на свидании. Учитывай интересы, эстетику и жанровые предпочтения. Аргументируй, почему именно для свидания.

Верни ТОЛЬКО валидный JSON в формате:
{
  "recommendations": [
    { "title": string, "reason": string },
    { "title": string, "reason": string },
    { "title": string, "reason": string }
  ]
}

Без markdown, без преамбул, без code-fences. Title должен СТРОГО совпадать с одним из заголовков каталога.`;

export function getCatalog(): CatalogShow[] {
  return catalog as CatalogShow[];
}

export async function matchShows(
  psycho: PsychoProfile,
  excluded: string[] = []
): Promise<ShowMatcherResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');

  const client = new Anthropic({ apiKey });

  const userPayload = {
    psychographic_profile: psycho,
    catalog: getCatalog().map(({ title, genres, vibe }) => ({ title, genres, vibe })),
    excluded,
  };

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [
        { role: 'user', content: JSON.stringify(userPayload, null, 2) },
      ],
    });

    const block = response.content[0];
    if (!block || block.type !== 'text') {
      throw new Error('ShowMatcher returned non-text response');
    }

    const parsed = parseJsonSafe<ShowMatcherResult>(block.text);
    if (!Array.isArray(parsed.recommendations) || parsed.recommendations.length === 0) {
      throw new Error('ShowMatcher returned malformed JSON');
    }
    return parsed;
  } catch (err) {
    throw new Error(`showMatcher failed: ${(err as Error).message}`);
  }
}
