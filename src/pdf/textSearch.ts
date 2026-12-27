export interface Occurrence { before: string; match: string; after: string }

// Caracteres de contexto ao redor do termo, para o trecho do resultado.
const CONTEXT = 30;

/**
 * Reduz o texto à forma comparável: sem acento, sem caixa e com espaços
 * colapsados. `origin[i]` diz de qual posição do texto original veio o
 * caractere `i`: a redução muda o comprimento (acento decomposto, ligadura
 * "ﬁ", espaços duplos entre pedaços de texto do PDF) e o trecho mostrado ao
 * leitor precisa ser o original.
 */
function fold(text: string): { folded: string; origin: number[] } {
  let folded = '';
  const origin: number[] = [];
  let at = 0;
  for (const char of text) {
    const plain = /\s/.test(char)
      ? (folded.endsWith(' ') ? '' : ' ')
      : char.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
    folded += plain;
    for (let i = 0; i < plain.length; i++) origin.push(at);
    at += char.length;
  }
  return { folded, origin };
}

export function foldText(text: string): string {
  return fold(text).folded.trim();
}

/** Conta sem montar trechos; os dois argumentos já vêm de `foldText`. */
export function countOccurrences(foldedText: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  for (let i = foldedText.indexOf(needle); i !== -1; i = foldedText.indexOf(needle, i + needle.length)) count++;
  return count;
}

/** `text` é o original; `needle` já vem de `foldText`. */
export function findOccurrences(text: string, needle: string, limit = Infinity): Occurrence[] {
  if (!needle) return [];
  const { folded, origin } = fold(text);
  const found: Occurrence[] = [];
  let i = folded.indexOf(needle);
  while (i !== -1 && found.length < limit) {
    const next = i + needle.length;
    const start = origin[i];
    // O início do caractere seguinte inclui acentos soltos no fim do termo; o
    // `max` cobre o termo que acaba no meio de uma ligadura.
    const end = Math.max(origin[next] ?? text.length, origin[next - 1] + 1);
    const from = Math.max(0, start - CONTEXT);
    const to = Math.min(text.length, end + CONTEXT);
    found.push({
      before: (from > 0 ? '…' : '') + text.slice(from, start).trimStart(),
      match: text.slice(start, end),
      after: text.slice(end, to).trimEnd() + (to < text.length ? '…' : ''),
    });
    i = folded.indexOf(needle, next);
  }
  return found;
}
