import { useEffect, type RefObject } from 'react';

export function detectSwipe(
  start: { x: number; y: number },
  end: { x: number; y: number },
  threshold = 50,
): 'left' | 'right' | null {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (Math.abs(dx) < threshold) return null;
  // Predominantemente horizontal: evita disparar em rolagem vertical com zoom.
  if (Math.abs(dy) > Math.abs(dx) * 0.6) return null;
  return dx < 0 ? 'left' : 'right';
}

/**
 * Diz se o conteúdo sob o dedo ainda rola na horizontal em cada sentido. Com
 * zoom, o mesmo arrasto serve para ler o resto da linha; só vira a página quem
 * já começou o gesto encostado na borda.
 */
function horizontalRoom(target: EventTarget | null, root: HTMLElement): { left: boolean; right: boolean } {
  for (let el = target instanceof Element ? target : null; el && el !== root; el = el.parentElement) {
    const { overflowX } = getComputedStyle(el);
    if (overflowX !== 'auto' && overflowX !== 'scroll') continue;
    const max = el.scrollWidth - el.clientWidth;
    // Folga de 1px: scrollLeft é fracionário em telas com densidade alta.
    if (max > 1) return { left: el.scrollLeft < max - 1, right: el.scrollLeft > 1 };
  }
  return { left: false, right: false };
}

export function useSwipe(ref: RefObject<HTMLElement | null>, onSwipe: (dir: 'left' | 'right') => void): void {
  // Deps `[ref, onSwipe]`: `onSwipe` vem de um `useCallback` com `[nav]` no
  // chamador, e `nav` e um objeto novo a cada render do hook de navegacao, entao
  // os listeners de touch se re-registram a cada render. E barato (um add/remove
  // de 'touchstart'/'touchend' no elemento) e aceitavel para o MVP; nao vale a
  // complexidade de um ref para estabilizar. Mesmo racional de `useKeyboardNav.ts`.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start: { x: number; y: number } | null = null;
    let room = { left: false, right: false };
    // Um único ponto de contato: pinça de zoom (2+ dedos) não deve virar página.
    const onStart = (e: TouchEvent) => {
      // Com a tela ampliada pela pinça nativa, um dedo só move a área visível.
      const pinched = (window.visualViewport?.scale ?? 1) > 1.01;
      // Painéis abertos sobre o livro: o gesto é deles, não da página atrás.
      const inPanel = e.target instanceof Element && e.target.closest('[data-no-swipe]') !== null;
      if (e.touches.length === 1 && !pinched && !inPanel) {
        start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        room = horizontalRoom(e.target, el);
      } else start = null;
    };
    const onEnd = (e: TouchEvent) => {
      if (!start) return;
      const t = e.changedTouches[0];
      const dir = detectSwipe(start, { x: t.clientX, y: t.clientY });
      start = null;
      if (dir && !room[dir]) onSwipe(dir);
    };
    // Listeners passivos: só lemos as coordenadas, nunca chamamos preventDefault,
    // então o navegador mantém a rolagem/zoom nativos fluidos.
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchend', onEnd, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchend', onEnd);
    };
  }, [ref, onSwipe]);
}
