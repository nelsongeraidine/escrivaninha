const KEY = 'escrivaninha.progress';
// Até a v0.20 havia uma única posição, a do último livro aberto.
const LEGACY_KEY = 'escrivaninha.reading';
// Cada posição pesa ~100 bytes; o teto só impede a lista de crescer para sempre.
export const MAX_BOOKS = 200;

export interface BookId { name: string; size: number }

export interface ReadingState extends BookId {
  page: number;
  zoom: number;
  updatedAt: number;
}

/** Posições de leitura, da mais recente para a mais antiga. */
function readAll(): ReadingState[] {
  const list = parse(KEY);
  if (Array.isArray(list)) return list.filter(isReadingState);
  const legacy = parse(LEGACY_KEY);
  return isReadingState(legacy) ? [legacy] : [];
}

function parse(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    // JSON corrompido ou armazenamento bloqueado: começa do zero.
    return null;
  }
}

// Nome + tamanho identificam o livro sem precisar ler o arquivo inteiro.
function sameBook(a: BookId, b: BookId): boolean {
  return a.name === b.name && a.size === b.size;
}

export function loadReadingState(book: BookId): ReadingState | null {
  return readAll().find((s) => sameBook(s, book)) ?? null;
}

export function saveReadingState(state: Omit<ReadingState, 'updatedAt'>): void {
  const others = readAll().filter((s) => !sameBook(s, state));
  const list = [{ ...state, updatedAt: Date.now() }, ...others].slice(0, MAX_BOOKS);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Cota cheia ou modo privado: a leitura continua, só não persiste.
  }
}

function isReadingState(v: unknown): v is ReadingState {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as Record<string, unknown>;
  return typeof o.name === 'string' && typeof o.size === 'number'
    && typeof o.page === 'number' && typeof o.zoom === 'number' && typeof o.updatedAt === 'number';
}
