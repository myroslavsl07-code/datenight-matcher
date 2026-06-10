export function stripJsonFence(raw: string): string {
  let text = raw.trim();

  if (text.startsWith('```')) {
    text = text.replace(/^```(?:json|JSON)?\s*\n?/, '');
    text = text.replace(/\n?```\s*$/, '');
    text = text.trim();
  }

  const firstBrace = text.indexOf('{');
  const firstBracket = text.indexOf('[');
  let start = -1;
  if (firstBrace === -1) start = firstBracket;
  else if (firstBracket === -1) start = firstBrace;
  else start = Math.min(firstBrace, firstBracket);

  if (start > 0) text = text.slice(start);

  const lastBrace = text.lastIndexOf('}');
  const lastBracket = text.lastIndexOf(']');
  const end = Math.max(lastBrace, lastBracket);
  if (end !== -1 && end < text.length - 1) text = text.slice(0, end + 1);

  return text.trim();
}

export function parseJsonSafe<T>(raw: string): T {
  const cleaned = stripJsonFence(raw);
  return JSON.parse(cleaned) as T;
}
