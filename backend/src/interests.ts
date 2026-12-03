/**
 * Interest matching keys.
 *
 * People write the same interest in many ways: "K-Pop", "kpop" and "k pop", or
 * "movie", "movies" and "films". Matching compares a canonical key instead of
 * the raw text so these people still meet. The key is only used for comparison:
 * people still see the words they typed.
 *
 * Both sides of a comparison go through the same function, so the key only has
 * to be consistent, not grammatically correct ("series" becomes "serie").
 */

/** Words that mean the same thing, keyed by the canonical form (after `baseKey`). */
const SYNONYMS: Record<string, string[]> = {
  game: ["gaming", "gamer", "videogame", "videogaming", "pcgame", "pcgaming"],
  movie: ["film", "cinema"],
  music: ["song"],
  coding: ["code", "coder", "programming", "programmer"],
  fitness: ["gym", "workout", "exercise"],
  book: ["reading", "novel"],
  travel: ["traveling", "travelling", "traveler", "traveller"],
  tvshow: ["tvserie", "webserie"],
  languageexchange: ["language", "languagelearning"],
};

const ALIASES = new Map<string, string>();
for (const [canonical, words] of Object.entries(SYNONYMS)) {
  for (const word of words) ALIASES.set(word, canonical);
}

/** Lowercase, no accents, no spaces or punctuation, simple plural -> singular. */
function baseKey(interest: string): string {
  const folded = interest
    .toLowerCase()
    .normalize("NFKD")
    // Accents only ("café" -> "cafe"). Other marks, such as Devanagari vowel signs, are part of the word.
    .replace(/[̀-ͯ]/g, "")
    // "k-pop" / "k pop" -> "kpop". Keep + and # so "c++" and "c#" stay distinct.
    .replace(/[^\p{L}\p{M}\p{N}+#]/gu, "");
  // Interests made only of symbols or emoji ("🎮") keep their own text.
  if (!folded) return interest.trim().toLowerCase();

  if (folded.length > 4 && /(?:ss|ch|sh|x)es$/.test(folded)) return folded.slice(0, -2); // classes, watches
  if (folded.length > 3 && /[^siu]s$/.test(folded)) return folded.slice(0, -1); // movies, games (not chess, bus, tennis)
  return folded;
}

/** The key two interests must share to count as the same interest. */
export function interestKey(interest: string): string {
  const key = baseKey(interest);
  return ALIASES.get(key) ?? key;
}
