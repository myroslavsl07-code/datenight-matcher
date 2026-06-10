import 'dotenv/config';
import { runOrchestrator } from './orchestrator';

function printUsage(): void {
  console.log('');
  console.log('DateNight Show Matcher 🎬');
  console.log('');
  console.log('Использование:');
  console.log('  npm start -- /get-show @username');
  console.log('');
  console.log('Примеры ников: @art_girl, @tech_babe, @fitness_queen, @travel_vibes');
  console.log('');
}

function parseArgs(argv: string[]): string | null {
  const args = argv.slice(2);
  const getShowIdx = args.indexOf('/get-show');
  if (getShowIdx === -1) return null;
  const username = args[getShowIdx + 1];
  if (!username) return null;
  return username;
}

async function main(): Promise<void> {
  const username = parseArgs(process.argv);
  if (!username) {
    printUsage();
    process.exit(1);
  }

  try {
    await runOrchestrator(username);
  } catch (err) {
    console.error(`\n❌  Ошибка: ${(err as Error).message}`);
    process.exit(1);
  }
}

main();
