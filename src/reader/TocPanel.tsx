import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { currentItemKey, type TocItem } from '../pdf/outline';

interface Props {
  items: TocItem[];
  /** Última página visível: decide qual item aparece marcado como atual. */
  page: number;
  onJump: (page: number) => void;
  onClose: () => void;
}

/** Chaves dos ancestrais de "0.2.1": "0" e "0.2". */
function ancestors(key: string | null): string[] {
  const parts = key?.split('.') ?? [];
  return parts.slice(1).map((_, i) => parts.slice(0, i + 1).join('.'));
}

export function TocPanel({ items, page, onJump, onClose }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const current = currentItemKey(items, page);
  // Ramos abertos à mão. Começa com o caminho do item atual, senão ele poderia
  // estar escondido dentro de um nível recolhido.
  const [expanded, setExpanded] = useState(() => new Set(ancestors(current)));

  // Só ao abrir: rolar de novo a cada mudança de página tiraria do lugar quem
  // está percorrendo a lista.
  useEffect(() => {
    const panel = panelRef.current;
    const target = panel?.querySelector<HTMLElement>('[aria-current]') ?? panel;
    target?.focus({ preventScroll: true });
    // jsdom não implementa scrollIntoView.
    if (target !== panel) target?.scrollIntoView?.({ block: 'center' });
  }, []);

  function onKeyDown(e: KeyboardEvent) {
    // Sem propagar: com a folha aberta, setas e PageDown rolam a lista em vez
    // de virar a página do livro atrás dela.
    e.stopPropagation();
    const plainS = e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (e.key === 'Escape' || plainS) onClose();
  }

  function toggle(key: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }

  function renderList(list: TocItem[], depth: number, prefix: string) {
    return (
      <ul className="toc__list" data-depth={Math.min(depth, 3)}>
        {list.map((item, i) => {
          const key = prefix + i;
          // Dois níveis sempre à vista; do terceiro em diante, sob a seta.
          const collapsible = depth >= 1 && item.items.length > 0;
          const open = !collapsible || expanded.has(key);
          return (
            <li key={key}>
              <div className="toc__row">
                {collapsible && (
                  <button type="button" className="toc__arrow" aria-expanded={open}
                    aria-label={`Subitens de ${item.title}`} onClick={() => toggle(key)}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
                      <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                )}
                {item.page === null ? (
                  <span className="toc__item toc__item--broken">{item.title}</span>
                ) : (
                  <button type="button" className="toc__item" aria-label={`${item.title}, página ${item.page}`}
                    aria-current={key === current ? 'location' : undefined}
                    onClick={() => { if (item.page !== null) onJump(item.page); }}>
                    <span className="toc__title">{item.title}</span>
                    <span className="toc__dots" aria-hidden="true" />
                    <span className="toc__page">{item.page}</span>
                  </button>
                )}
              </div>
              {item.items.length > 0 && open && renderList(item.items, depth + 1, `${key}.`)}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <>
      {/* Clicar fora fecha a folha. Sem esta camada, o mesmo clique cairia no
          livro e viraria a página. Teclado e leitor de tela usam Esc ou o ✕. */}
      <div className="toc-backdrop" data-no-swipe="" aria-hidden="true" onClick={onClose} />
      <div className="toc" role="dialog" aria-label="Sumário" ref={panelRef} tabIndex={-1} data-no-swipe="" onKeyDown={onKeyDown}>
        <div className="toc__head">
          <h2 className="toc__heading">Sumário</h2>
          <button type="button" className="toc__close" onClick={onClose} aria-label="Fechar sumário">✕</button>
        </div>
        <nav className="toc__body" aria-label="Capítulos">{renderList(items, 0, '')}</nav>
      </div>
    </>
  );
}
