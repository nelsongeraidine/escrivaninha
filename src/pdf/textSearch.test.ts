import { describe, it, expect } from 'vitest';
import { foldText, findOccurrences } from './textSearch';

const find = (text: string, query: string) => findOccurrences(text, foldText(query));

describe('findOccurrences', () => {
  it('ignora acento e caixa nos dois sentidos, devolvendo o trecho original', () => {
    expect(find('A Nação', 'nacao')[0].match).toBe('Nação');
    expect(find('A NACAO', 'nação')[0].match).toBe('NACAO');
  });
  it('acha todas as ocorrências', () => {
    expect(find('pão, pao e PÃO', 'pao').map((o) => o.match)).toEqual(['pão', 'pao', 'PÃO']);
  });
  it('acento decomposto (comum em PDF) não desloca o trecho', () => {
    const [o] = find('a nac\u0327a\u0303o livre', 'nação');
    expect(o.match.normalize('NFC')).toBe('nação');
    expect(o.after).toBe(' livre');
  });
  it('espaços repetidos entre pedaços de texto não quebram a frase', () => {
    expect(find('estado  \n de direito', 'estado de')).toHaveLength(1);
  });
  it('termo no meio da palavra não ganha espaço que o livro não tem', () => {
    const [o] = find('os internacionais', 'nacio');
    expect([o.before, o.match, o.after]).toEqual(['os inter', 'nacio', 'nais']);
  });
  it('corta o contexto com reticências', () => {
    const [o] = find(`${'x'.repeat(50)} alvo ${'y'.repeat(50)}`, 'alvo');
    expect(o.before.startsWith('…')).toBe(true);
    expect(o.after.endsWith('…')).toBe(true);
  });
  it('busca vazia não acha nada', () => { expect(find('abc', '  ')).toEqual([]); });
});
