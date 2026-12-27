import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ReturnPill } from './ReturnPill';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('ReturnPill', () => {
  it('some sozinha depois de dez segundos', () => {
    const onExpire = vi.fn();
    render(<ReturnPill page={42} onReturn={vi.fn()} onExpire={onExpire} />);
    act(() => { vi.advanceTimersByTime(9900); });
    expect(onExpire).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(200); });
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it('não some com o mouse em cima, e volta a contar quando ele sai', () => {
    const onExpire = vi.fn();
    render(<ReturnPill page={42} onReturn={vi.fn()} onExpire={onExpire} />);
    const button = screen.getByRole('button', { name: 'Voltar à página 42' });
    fireEvent.mouseEnter(button);
    act(() => { vi.advanceTimersByTime(60000); });
    expect(onExpire).not.toHaveBeenCalled();
    fireEvent.mouseLeave(button);
    act(() => { vi.advanceTimersByTime(10100); });
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it('não some enquanto tem o foco do teclado', () => {
    const onExpire = vi.fn();
    render(<ReturnPill page={42} onReturn={vi.fn()} onExpire={onExpire} />);
    fireEvent.focus(screen.getByRole('button', { name: 'Voltar à página 42' }));
    act(() => { vi.advanceTimersByTime(60000); });
    expect(onExpire).not.toHaveBeenCalled();
  });
});
