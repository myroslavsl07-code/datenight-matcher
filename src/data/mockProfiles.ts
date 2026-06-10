export interface InstaProfile {
  username: string;
  bio: string;
  recent_posts: string[];
  hashtags: string[];
}

const profiles: Record<string, InstaProfile> = {
  '@art_girl': {
    username: '@art_girl',
    bio: 'Painter ✦ Lover of slow mornings ✦ Museum hopper ✦ Berlin → Lisbon',
    recent_posts: [
      'Закончила новую серию акварелей про утренний свет в кафе',
      'Vermeer in Amsterdam — у меня нет слов, только тишина и свет',
      'Ставлю на репит ambient-плейлист и рисую до рассвета',
      'Винтажные платья + блошиные рынки = моё счастье',
      'Прочитала "Норвежский лес" Мураками за два вечера',
    ],
    hashtags: ['#art', '#aesthetic', '#slowliving', '#vintage', '#museum', '#watercolor', '#moodyvibes'],
  },
  '@tech_babe': {
    username: '@tech_babe',
    bio: 'Software engineer @ a startup • AI nerd • Sci-fi reader • Coffee + code',
    recent_posts: [
      'Запустила side-project: AI-агент, который пишет за меня PR-ревью',
      'Перечитываю "Дюну" перед новым сезоном',
      'GDC was insane this year — VR demo blew my mind',
      'Любимая часть дня — тихое утро с латте и терминалом',
      'Хакатон в Берлине: 36 часов без сна, заняли 2 место',
    ],
    hashtags: ['#tech', '#ai', '#scifi', '#coding', '#startup', '#cyberpunk', '#futurism'],
  },
  '@fitness_queen': {
    username: '@fitness_queen',
    bio: '💪 Personal trainer | 🥗 Whole foods | 🧘‍♀️ Mind-body | NYC',
    recent_posts: [
      'Утренняя пробежка по Central Park — 10км и хорошее настроение',
      'Meal prep на неделю готов: курица, киноа, овощи',
      'Новый PR в становой: 110кг! 🎉',
      'Йога-ретрит в Тулуме — лучший подарок самой себе',
      'Smoothie bowl recipe в сторис, маст-трай',
    ],
    hashtags: ['#fitness', '#wellness', '#yoga', '#health', '#strongnotskinny', '#mindfulness'],
  },
  '@travel_vibes': {
    username: '@travel_vibes',
    bio: '🌍 30 countries and counting • Solo travel • Sunsets & street food',
    recent_posts: [
      'Закат в Санторини, который я не забуду никогда',
      'Уличная еда Бангкока — рай для авантюриста',
      'Сафари в Кении: львы в 5 метрах от джипа',
      'Маленькая деревня в Португалии, где время остановилось',
      'Собираю чемодан в Японию — ханами waiting!',
    ],
    hashtags: ['#travel', '#wanderlust', '#solotravel', '#streetfood', '#sunset', '#adventure'],
  },
};

export function getProfile(username: string): InstaProfile {
  const normalized = username.startsWith('@') ? username : `@${username}`;
  const found = profiles[normalized];
  if (found) return found;
  const keys = Object.keys(profiles);
  const randomKey = keys[Math.floor(Math.random() * keys.length)]!;
  return profiles[randomKey]!;
}
