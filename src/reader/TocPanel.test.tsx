import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TocPanel } from './TocPanel';
import type { TocItem } from '../pdf/outline';

const items: TocItem[] = [
  {
    title: 'Origens', page: 9, items: [
      { title: 'O começo', page: 11, items: [{ title: 'Detalhe', page: 12, items: [] }] },
    ],
  },
  { title: 'Perdido', page: null, items: [] },
  { title: 'Expansão', page: 27, items: [] },
];

function open(page = 1) {
  const props = { onJump: vi.fn(), onClose: vi.fn() };
  render(<TocPanel items={items} page={page} {...props} />);
  return props;
}

describe('TocPanel', () => {
  it('mostra dois níveis com página e salta ao clicar', () => {
    const { onJump } = open();
    expect(screen.queryByText('Detalhe')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'O começo, página 11' }));
    expect(onJump).toHaveBeenCalledWith(11);
  });

  it('a seta abre e fecha o nível mais profundo', () => {
    open();
    const arrow = screen.getByRole('button', { name: 'Subitens de O começo' });
    expect(arrow.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(arrow);
    expect(screen.getByText('Detalhe')).toBeTruthy();
    expect(arrow.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(arrow);
    expect(screen.queryByText('Detalhe')).toBeNull();
  });

  it('abre com o item atual visível, marcado e com foco, mesmo em nível profundo', () => {
    open(13);
    const current = screen.getByRole('button', { name: 'Detalhe, página 12' });
    expect(current.getAttribute('aria-current')).toBe('location');
    expect(document.activeElement).toBe(current);
  });

  it('item com destino quebrado aparece, mas não é clicável', () => {
    open();
    expect(screen.getByText('Perdido')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Perdido/ })).toBeNull();
  });

  it('Esc e S fecham', () => {
    const { onClose } = open();
    const dialog = screen.getByRole('dialog', { name: 'Sumário' });
    fireEvent.keyDown(dialog, { key: 'Escape' });
    fireEvent.keyDown(dialog, { key: 's' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
