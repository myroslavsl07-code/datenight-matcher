import Anthropic from '@anthropic-ai/sdk';
import { readInstagramProfile } from './agents/instaReader';
import { profileUser } from './agents/profiler';
import { matchShows } from './agents/showMatcher';
import { filterByStreaming, AvailableShow } from './agents/streamingChecker';

const PRESENTER_SYSTEM_PROMPT = `Ты тёплый и остроумный помощник, который рекомендует сериал для свидания, как лучший друг. Получаешь:
- ник пользователя,
- его психографический профиль,
- финальный список сериалов (с reason и platforms).

Сделай красивый, дружелюбный текстовый вывод для консоли:
- используй эмодзи умеренно (🎬 ✨ 🍿 💌 и т.п.),
- кратко объясни, почему именно эти сериалы подходят под её/его вайб,
- по каждому сериалу: название, 1-2 предложения почему, на какой платформе смотреть,
- заверши тёплой фразой-пожеланием на вечер.

Без markdown-кодеблоков. Просто красивый текст, готовый к print в консоль.`;

export async function runOrchestrator(username: string): Promise<void> {
  console.log(`\n🔎  Читаю Instagram-профиль ${username}...`);
  const instaProfile = await readInstagramProfile(username);

  console.log(`🧠  Анализирую вайб и интересы...`);
  const psycho = await profileUser(instaProfile);

  console.log(`🎬  Подбираю топ-3 сериала из каталога...`);
  const initial = await matchShows(psycho);

  console.log(`📺  Проверяю доступность на Netflix / HBO через MCP...`);
  const available = await filterByStreaming(psycho, initial.recommendations);

  if (available.length === 0) {
    console.log(
      '\n😕  Не удалось найти ни одного сериала, доступного на Netflix или HBO, после двух итераций переподбора.'
    );
    return;
  }

  console.log(`✍️   Готовлю рекомендацию...\n`);
  const finalText = await formatFinalOutput(username, psycho, available);
  console.log('─'.repeat(60));
  console.log(finalText);
  console.log('─'.repeat(60));
}

async function formatFinalOutput(
  username: string,
  psycho: unknown,
  shows: AvailableShow[]
): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');

  const client = new Anthropic({ apiKey });

  const payload = {
    username,
    psychographic_profile: psycho,
    final_shows: shows,
  };

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 1500,
      system: PRESENTER_SYSTEM_PROMPT,
      messages: [
        { role: 'user', content: JSON.stringify(payload, null, 2) },
      ],
    });

    const block = response.content[0];
    if (!block || block.type !== 'text') {
      throw new Error('Presenter returned non-text response');
    }
    return block.text.trim();
  } catch (err) {
    const fallback = [
      `🎬  Рекомендации для ${username}:`,
      '',
      ...shows.map(
        (s, i) =>
          `${i + 1}. ${s.title} — ${s.reason}\n   📺 Смотреть на: ${s.platforms.join(', ')}`
      ),
      '',
      '✨ Хорошего вечера!',
      `(presenter fallback: ${(err as Error).message})`,
    ];
    return fallback.join('\n');
  }
}
