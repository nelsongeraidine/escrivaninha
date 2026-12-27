import { useEffect, useState } from 'react';
import { loadOutline, type TocItem } from './outline';
import { useDocument } from './RendererContext';

/** Sumário do livro aberto; vazio enquanto carrega ou se o PDF não tiver um. */
export function useOutline(): TocItem[] {
  const doc = useDocument();
  const [items, setItems] = useState<TocItem[]>([]);
  useEffect(() => {
    let alive = true;
    void loadOutline(doc).then((loaded) => { if (alive) setItems(loaded); });
    return () => { alive = false; };
  }, [doc]);
  return items;
}
