import { useRef } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useSwipe } from './useSwipe';

function Harness({ onSwipe }: { onSwipe: (d: 'left' | 'right') => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useSwipe(ref, onSwipe);
  return (
    <div ref={ref}>
      <div data-testid="area" style={{ overflowX: 'auto' }}><p>texto</p></div>
      <div data-no-swipe=""><p>painel</p></div>
    </div>
  );
}

/** Monta a área rolável (jsdom não calcula layout) e arrasta o dedo. */
function swipe(scroll: { left: number; content: number }, fromX: number, toX: number) {
  const onSwipe = vi.fn();
  render(<Harness onSwipe={onSwipe} />);
  const area = screen.getByTestId('area');
  Object.defineProperties(area, {
    clientWidth: { value: 400 }, scrollWidth: { value: scroll.content }, scrollLeft: { value: scroll.left },
  });
  const p = screen.getByText('texto');
  fireEvent.touchStart(p, { touches: [{ clientX: fromX, clientY: 10 }] });
  fireEvent.touchEnd(p, { changedTouches: [{ clientX: toX, clientY: 10 }] });
  return onSwipe;
}

describe('useSwipe com área rolável', () => {
  it('arrastar dentro de um painel não vira a página atrás dele', () => {
    const onSwipe = vi.fn();
    render(<Harness onSwipe={onSwipe} />);
    const p = screen.getByText('painel');
    fireEvent.touchStart(p, { touches: [{ clientX: 300, clientY: 10 }] });
    fireEvent.touchEnd(p, { changedTouches: [{ clientX: 100, clientY: 10 }] });
    expect(onSwipe).not.toHaveBeenCalled();
  });
  it('sem conteúdo para rolar, vira a página', () => {
    expect(swipe({ left: 0, content: 400 }, 300, 100)).toHaveBeenCalledWith('left');
  });
  it('com zoom, arrastar para ler o resto da linha não vira a página', () => {
    expect(swipe({ left: 100, content: 800 }, 300, 100)).not.toHaveBeenCalled();
  });
  it('com zoom, arrastar de volta também não vira a página', () => {
    expect(swipe({ left: 100, content: 800 }, 100, 300)).not.toHaveBeenCalled();
  });
  it('com zoom e já na borda, o arrasto seguinte vira a página', () => {
    expect(swipe({ left: 400, content: 800 }, 300, 100)).toHaveBeenCalledWith('left');
  });
});
