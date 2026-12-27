import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ReaderView } from './ReaderView';
import { loadReadingState } from '../persistence/readingState';
import type { OpenBook } from '../app/appState';

// Documento que nunca termina de carregar páginas: o teste é sobre a posição
// de leitura, não sobre a rasterização (jsdom não tem canvas).
const doc = { getPage: () => new Promise(() => {}) };
const book = {
  loaded: { doc, pageCount: 12, pageSize: { width: 595, height: 842 } },
  name: 'a.pdf', size: 10, blob: new Blob(), initialPage: 1, initialZoom: 100,
} as unknown as OpenBook;

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

describe('ReaderView', () => {
  it('voltar à biblioteca informa e grava a posição atual sem esperar o debounce', () => {
    const onBack = vi.fn();
    render(<ReaderView book={book} onBack={onBack} />);
    fireEvent.keyDown(window, { key: 'End' });
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar zoom' }));
    fireEvent.click(screen.getByRole('button', { name: 'Biblioteca' }));
    expect(onBack).toHaveBeenCalledWith({ page: 12, zoom: 125 });
    expect(loadReadingState(book)).toMatchObject({ page: 12, zoom: 125 });
  });
});
