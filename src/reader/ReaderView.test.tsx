import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ReaderView } from './ReaderView';
import { loadReadingState } from '../persistence/readingState';
import type { OpenBook } from '../app/appState';

// Documento que nunca termina de carregar páginas: o teste é sobre a posição
// de leitura, não sobre a rasterização (jsdom não tem canvas).
function fakeBook(outline: unknown = null): OpenBook {
  const doc = {
    numPages: 12,
    getPage: () => new Promise(() => {}),
    getOutline: async () => outline,
    getPageIndex: async (r: { num: number }) => r.num - 1,
  };
  return {
    loaded: { doc, pageCount: 12, pageSize: { width: 595, height: 842 } },
    name: 'a.pdf', size: 10, blob: new Blob(), initialPage: 1, initialZoom: 100,
  } as unknown as OpenBook;
}
const withToc = fakeBook([{ title: 'Fim', dest: [{ num: 9, gen: 0 }], items: [] }]);

/** Renderiza e espera o sumário, que é lido de forma assíncrona. */
async function open(book: OpenBook, onBack = vi.fn()) {
  await act(async () => { render(<ReaderView book={book} onBack={onBack} />); });
  return onBack;
}

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

describe('ReaderView', () => {
  it('voltar à biblioteca informa e grava a posição atual sem esperar o debounce', async () => {
    const book = fakeBook();
    const onBack = await open(book);
    fireEvent.keyDown(window, { key: 'End' });
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar zoom' }));
    fireEvent.click(screen.getByRole('button', { name: 'Biblioteca' }));
    expect(onBack).toHaveBeenCalledWith({ page: 12, zoom: 125 });
    expect(loadReadingState(book)).toMatchObject({ page: 12, zoom: 125 });
  });

  it('PDF sem sumário não mostra o botão e ignora a tecla S', async () => {
    await open(fakeBook());
    expect(screen.queryByRole('button', { name: 'Sumário' })).toBeNull();
    fireEvent.keyDown(window, { key: 's' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('salta pelo sumário, fecha a folha e oferece voltar à página de origem', async () => {
    const onBack = await open(withToc);
    fireEvent.keyDown(window, { key: 's' });
    fireEvent.click(screen.getByRole('button', { name: 'Fim, página 9' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Voltar à página 1' }));
    expect(screen.queryByRole('button', { name: /Voltar à página/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Biblioteca' }));
    expect(onBack).toHaveBeenCalledWith({ page: 1, zoom: 100 });
  });

  it('saltar para a página em que já se está não oferece volta', async () => {
    await open(fakeBook([{ title: 'Capa', dest: [{ num: 1, gen: 0 }], items: [] }]));
    fireEvent.click(screen.getByRole('button', { name: 'Sumário' }));
    fireEvent.click(screen.getByRole('button', { name: 'Capa, página 1' }));
    expect(screen.queryByRole('button', { name: /Voltar à página/ })).toBeNull();
  });

  it('Ctrl+S continua sendo do navegador', async () => {
    await open(withToc);
    fireEvent.keyDown(window, { key: 's', ctrlKey: true });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('abrir a busca fecha o sumário', async () => {
    await open(withToc);
    fireEvent.click(screen.getByRole('button', { name: 'Sumário' }));
    expect(screen.getByRole('dialog', { name: 'Sumário' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Buscar no livro' }));
    expect(screen.queryByRole('dialog', { name: 'Sumário' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Buscar no livro' })).toBeTruthy();
  });
});
