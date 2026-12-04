// Mismas reglas que backend/src/hashtag/hashtag.util.ts: si se cambian allí, hay que cambiarlas aquí.
// El backend es quien decide qué hashtags se guardan; aquí solo se usan para resaltarlos en el texto.

export const MAX_HASHTAGS_PER_THREAD = 5;
export const MAX_HASHTAG_LENGTH = 30;

const WORD_CHARS = '0-9A-Za-z_\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F\u0300-\u036F';
const hashtagRegex = () => new RegExp(`(^|[^${WORD_CHARS}#])#([${WORD_CHARS}]+)`, 'g');

// "#Cólicos" -> "colicos"
export function normalizeHashtag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
}

export function isValidHashtag(name: string): boolean {
  return name.length > 0 && name.length <= MAX_HASHTAG_LENGTH && /[a-z]/.test(name);
}

export type TextSegment = { text: string; hashtag?: string };

// Trocea el texto en partes normales y hashtags (con su nombre normalizado) para pintarlos distinto
export function splitHashtags(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(hashtagRegex())) {
    const name = normalizeHashtag(match[2]);
    if (!isValidHashtag(name)) continue;
    const start = (match.index ?? 0) + match[1].length;
    const end = start + 1 + match[2].length;
    if (start > last) segments.push({ text: text.slice(last, start) });
    segments.push({ text: text.slice(start, end), hashtag: name });
    last = end;
  }
  if (last < text.length) segments.push({ text: text.slice(last) });
  return segments;
}

// Hashtags que se guardarán al publicar: sin repetir y como máximo MAX_HASHTAGS_PER_THREAD
export function extractHashtags(text: string): string[] {
  const names: string[] = [];
  for (const { hashtag } of splitHashtags(text)) {
    if (hashtag && !names.includes(hashtag)) names.push(hashtag);
  }
  return names.slice(0, MAX_HASHTAGS_PER_THREAD);
}
