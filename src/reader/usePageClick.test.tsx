import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { usePageClick } from './usePageClick';

function Harness({ onTurn }: { onTurn: (s: 'left' | 'right') => void }) {
  const { onMouseDown, turn } = usePageClick(onTurn);
  return (
    <div data-testid="page" onMouseDown={onMouseDown} onClick={(e) => turn(e, 'right')}>
      <div className="page__text"><span>palavra</span></div>
    </div>
  );
}

function select(el: HTMLElement) { getSelection()!.selectAllChildren(el); }
function setup() {
  const onTurn = vi.fn();
  render(<Harness onTurn={onTurn} />);
  return { onTurn, page: screen.getByTestId('page'), word: screen.getByText('palavra') };
}

beforeEach(() => { vi.useFakeTimers(); getSelection()!.removeAllRanges(); });
afterEach(() => { vi.useRealTimers(); });

describe('usePageClick', () => {
  it('clique no papel vira na hora', () => {
    const { onTurn, page } = setup();
    fireEvent.mouseDown(page); fireEvent.click(page, { detail: 1 });
    expect(onTurn).toHaveBeenCalledWith('right');
  });
  it('clique simples sobre o texto também vira (RF07)', () => {
    const { onTurn, word } = setup();
    fireEvent.mouseDown(word); fireEvent.click(word, { detail: 1 });
    act(() => { vi.runAllTimers(); });
    expect(onTurn).toHaveBeenCalledTimes(1);
  });
  it('duplo clique em palavra seleciona sem virar', () => {
    const { onTurn, word } = setup();
    fireEvent.mouseDown(word); fireEvent.click(word, { detail: 1 });
    fireEvent.mouseDown(word); select(word); fireEvent.click(word, { detail: 2 });
    act(() => { vi.runAllTimers(); });
    expect(onTurn).not.toHaveBeenCalled();
    expect(String(getSelection())).toBe('palavra');
  });
  it('arrastar para selecionar mantém a seleção e não vira', () => {
    const { onTurn, word } = setup();
    fireEvent.mouseDown(word, { clientX: 10 }); select(word); fireEvent.click(word, { detail: 1, clientX: 80 });
    act(() => { vi.runAllTimers(); });
    expect(onTurn).not.toHaveBeenCalled();
    expect(String(getSelection())).toBe('palavra');
  });
  it('com texto selecionado, o clique seguinte só desfaz a seleção', () => {
    const { onTurn, page, word } = setup();
    select(word);
    fireEvent.mouseDown(page); fireEvent.click(page, { detail: 1 });
    expect(onTurn).not.toHaveBeenCalled();
    expect(getSelection()!.isCollapsed).toBe(true);
    fireEvent.mouseDown(page); fireEvent.click(page, { detail: 1 });
    expect(onTurn).toHaveBeenCalledTimes(1);
  });
});
