import { useCallback, useEffect, useRef, type MouseEvent } from 'react';

type Side = 'left' | 'right';

// Espera, só em clique sobre texto, para saber se vem um segundo clique
// (selecionar palavra). Fora do texto a virada continua imediata.
const DOUBLE_CLICK_MS = 300;
// Deslocamento que separa um arrasto de seleção de um clique com mão trêmula.
const DRAG_PX = 4;

function hasSelection(): boolean {
  const s = window.getSelection();
  return !!s && !s.isCollapsed;
}

/**
 * Decide se um clique no livro é "virar a página" ou parte de uma seleção de
 * texto. As duas coisas usam o mesmo gesto porque a camada de texto cobre a
 * página; sem esta distinção, copiar um trecho virava a folha.
 */
export function usePageClick(onTurn?: (side: Side) => void) {
  const latest = useRef(onTurn);
  useEffect(() => { latest.current = onTurn; });
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const down = useRef({ x: 0, y: 0, selected: false });

  const onMouseDown = useCallback((e: MouseEvent) => {
    // O navegador desfaz a seleção logo após o mousedown: é preciso anotar aqui.
    down.current = { x: e.clientX, y: e.clientY, selected: hasSelection() };
  }, []);

  const turn = useCallback((e: MouseEvent, side: Side) => {
    window.clearTimeout(timer.current);
    const { x, y, selected } = down.current;
    const onText = e.target instanceof Element && e.target.closest('.page__text span') !== null;
    if (onText && e.detail > 1) return;
    if (hasSelection()) {
      // Seleção recém-arrastada fica; clique parado com seleção antiga a desfaz.
      if (Math.hypot(e.clientX - x, e.clientY - y) <= DRAG_PX) window.getSelection()?.removeAllRanges();
      return;
    }
    if (selected) return;
    // No toque a seleção é por pressão longa, então não há duplo clique a esperar.
    const touch = (e.nativeEvent as PointerEvent).pointerType === 'touch';
    if (!onText || touch) { latest.current?.(side); return; }
    timer.current = window.setTimeout(() => latest.current?.(side), DOUBLE_CLICK_MS);
  }, []);

  return { onMouseDown, turn };
}
