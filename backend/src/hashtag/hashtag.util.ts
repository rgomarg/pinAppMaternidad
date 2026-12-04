// Reglas de los hashtags del foro. El front (frontend/src/utils/hashtags.ts) aplica las mismas
// para resaltarlos mientras se escribe: si se cambian aquí, hay que cambiarlas también allí.

export const MAX_HASHTAGS_PER_THREAD = 5;
export const MAX_HASHTAG_LENGTH = 30;

// Letras (incluidas las latinas con tilde y la ñ), números y guion bajo.
// Sin \p{L} para que el mismo patrón funcione en Hermes (React Native)
const WORD_CHARS = '0-9A-Za-z_\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F\u0300-\u036F';

// Un # al inicio o tras un carácter que no sea de palabra ni otro #
// (así "email#tag" o "#uno#dos" no generan hashtags extra)
const HASHTAG_REGEX = new RegExp(`(^|[^${WORD_CHARS}#])#([${WORD_CHARS}]+)`, 'g');

// "#Cólicos" -> "colicos", "Sueño" -> "sueno". Devuelve '' si no queda nada válido
export function normalizeHashtag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
}

// Un hashtag válido tiene al menos una letra (#2024 no cuenta) y no supera la longitud máxima
export function isValidHashtag(name: string): boolean {
  return name.length > 0 && name.length <= MAX_HASHTAG_LENGTH && /[a-z]/.test(name);
}

// Hashtags del texto, normalizados, sin repetir y en orden de aparición.
// Solo cuentan los MAX_HASHTAGS_PER_THREAD primeros; los inválidos se ignoran
export function extractHashtags(text: string): string[] {
  const found: string[] = [];
  for (const match of text.matchAll(HASHTAG_REGEX)) {
    const name = normalizeHashtag(match[2]);
    if (isValidHashtag(name) && !found.includes(name)) {
      found.push(name);
      if (found.length === MAX_HASHTAGS_PER_THREAD) break;
    }
  }
  return found;
}
