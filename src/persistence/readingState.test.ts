import { describe, it, expect, beforeEach } from 'vitest';
import { loadReadingState, saveReadingState, MAX_BOOKS } from './readingState';

const A = { name: 'a.pdf', size: 10 };
const B = { name: 'b.pdf', size: 20 };

beforeEach(() => localStorage.clear());

describe('readingState', () => {
  it('salva e lê', () => {
    saveReadingState({ ...A, page: 4, zoom: 125 });
    const s = loadReadingState(A);
    expect(s).toMatchObject({ ...A, page: 4, zoom: 125 });
    expect(typeof s!.updatedAt).toBe('number');
  });
  it('cada livro guarda a própria posição', () => {
    saveReadingState({ ...A, page: 4, zoom: 125 });
    saveReadingState({ ...B, page: 9, zoom: 100 });
    expect(loadReadingState(A)).toMatchObject({ page: 4, zoom: 125 });
    expect(loadReadingState(B)).toMatchObject({ page: 9, zoom: 100 });
  });
  it('mesmo nome com outro tamanho é outro livro', () => {
    saveReadingState({ ...A, page: 4, zoom: 100 });
    expect(loadReadingState({ ...A, size: 11 })).toBeNull();
  });
  it('retorna null se vazio ou corrompido, e volta a gravar', () => {
    expect(loadReadingState(A)).toBeNull();
    localStorage.setItem('escrivaninha.progress', '{nope');
    expect(loadReadingState(A)).toBeNull();
    saveReadingState({ ...A, page: 2, zoom: 100 });
    expect(loadReadingState(A)).toMatchObject({ page: 2 });
  });
  it('aproveita a posição gravada no formato antigo (até a v0.20)', () => {
    localStorage.setItem('escrivaninha.reading', JSON.stringify({ ...A, page: 7, zoom: 150, updatedAt: 1 }));
    expect(loadReadingState(A)).toMatchObject({ page: 7, zoom: 150 });
    saveReadingState({ ...B, page: 1, zoom: 100 });
    expect(loadReadingState(A)).toMatchObject({ page: 7 });
  });
  it('acima do limite descarta o livro lido há mais tempo', () => {
    for (let i = 0; i <= MAX_BOOKS; i++) saveReadingState({ name: `${i}.pdf`, size: 1, page: 2, zoom: 100 });
    expect(loadReadingState({ name: '0.pdf', size: 1 })).toBeNull();
    expect(loadReadingState({ name: `${MAX_BOOKS}.pdf`, size: 1 })).not.toBeNull();
  });
});
