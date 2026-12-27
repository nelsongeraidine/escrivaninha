import { describe, it, expect, vi } from 'vitest';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { currentItemKey, loadOutline, type TocItem } from './outline';

const ref = (num: number) => ({ num, gen: 0 });

/** Documento falso: o objeto `n` é a página `n`; destinos nomeados em `named`. */
function fakeDoc(outline: unknown, named: Record<string, unknown[]> = {}): PDFDocumentProxy {
  return {
    numPages: 50,
    getOutline: async () => outline,
    getDestination: async (id: string) => named[id] ?? null,
    getPageIndex: async (r: { num: number }) => {
      if (r.num > 50) throw new Error('página inexistente');
      return r.num - 1;
    },
  } as unknown as PDFDocumentProxy;
}
const node = (title: string, dest: unknown, items: unknown[] = []) => ({ title, dest, items });

describe('loadOutline', () => {
  it('resolve destino por referência, por nome e por índice, mantendo os níveis', async () => {
    const doc = fakeDoc(
      [node('Um', [ref(3)], [node('Um ponto um', 'cap11')]), node('Dois', [9])],
      { cap11: [ref(5)] },
    );
    expect(await loadOutline(doc)).toEqual([
      { title: 'Um', page: 3, items: [{ title: 'Um ponto um', page: 5, items: [] }] },
      { title: 'Dois', page: 10, items: [] },
    ]);
  });

  it('destino quebrado fica sem página e não derruba os outros', async () => {
    const doc = fakeDoc([
      node('Nome inexistente', 'x'),
      node('Página inexistente', [ref(99)]),
      node('Índice fora', [80]),
      node('Só link', null),
      node('Bom', [ref(2)]),
    ]);
    expect((await loadOutline(doc)).map((i) => i.page)).toEqual([null, null, null, null, 2]);
  });

  it('limpa o título e nomeia o que veio vazio', async () => {
    const doc = fakeDoc([node('  Parte\u0000\n I ', [ref(1)]), node(' ', [ref(2)])]);
    expect((await loadOutline(doc)).map((i) => i.title)).toEqual(['Parte I', 'Sem título']);
  });

  it('sem sumário ou com falha de leitura devolve lista vazia', async () => {
    expect(await loadOutline(fakeDoc(null))).toEqual([]);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = { getOutline: async () => { throw new Error('x'); } } as unknown as PDFDocumentProxy;
    expect(await loadOutline(broken)).toEqual([]);
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});

describe('currentItemKey', () => {
  const items: TocItem[] = [
    {
      title: 'Um', page: 3, items: [
        { title: '1.1', page: 3, items: [] },
        { title: '1.2', page: 8, items: [] },
      ],
    },
    { title: 'Quebrado', page: null, items: [] },
    { title: 'Dois', page: 20, items: [] },
  ];

  it('aponta o item mais específico que já começou', () => {
    expect(currentItemKey(items, 3)).toBe('0.0');
    expect(currentItemKey(items, 12)).toBe('0.1');
    expect(currentItemKey(items, 50)).toBe('2');
  });

  it('antes do primeiro item não aponta nada', () => {
    expect(currentItemKey(items, 1)).toBeNull();
  });
});
