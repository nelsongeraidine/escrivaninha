import type { PDFDocumentProxy } from 'pdfjs-dist';

/** Entrada do sumário embutido no PDF. `page` é 1-based; null = destino que não leva a página nenhuma. */
export interface TocItem { title: string; page: number | null; items: TocItem[] }

type OutlineNode = Awaited<ReturnType<PDFDocumentProxy['getOutline']>>[number];

// Quebras de linha e nulos aparecem em títulos exportados por editores de texto;
// só os invisíveis saem, acentos ficam.
function cleanTitle(raw: string): string {
  return raw.replace(/\p{Cc}/gu, ' ').replace(/\s+/g, ' ').trim().normalize('NFC') || 'Sem título';
}

async function resolvePage(doc: PDFDocumentProxy, dest: OutlineNode['dest']): Promise<number | null> {
  try {
    const target: unknown = (typeof dest === 'string' ? await doc.getDestination(dest) : dest)?.[0];
    // O PDF aponta a página por referência ao objeto; alguns geradores gravam o índice direto.
    const index = typeof target === 'number'
      ? target
      : target ? await doc.getPageIndex(target as Parameters<PDFDocumentProxy['getPageIndex']>[0]) : -1;
    return Number.isInteger(index) && index >= 0 && index < doc.numPages ? index + 1 : null;
  } catch {
    // Destino quebrado é defeito comum de PDF, não falha do leitor: o item fica
    // no sumário sem número, e os demais seguem funcionando.
    return null;
  }
}

function resolveItems(doc: PDFDocumentProxy, nodes: OutlineNode[]): Promise<TocItem[]> {
  return Promise.all(nodes.map(async (n) => {
    const [page, items] = await Promise.all([resolvePage(doc, n.dest), resolveItems(doc, n.items ?? [])]);
    return { title: cleanTitle(n.title), page, items };
  }));
}

/** Lê o sumário do PDF. Sem sumário, ou com ele ilegível, devolve lista vazia. */
export async function loadOutline(doc: PDFDocumentProxy): Promise<TocItem[]> {
  try {
    // A tipagem do pdf.js promete um array, mas sem sumário vem null.
    const nodes: OutlineNode[] | null = await doc.getOutline();
    return nodes ? await resolveItems(doc, nodes) : [];
  } catch (err) {
    console.error('Falha ao ler o sumário do PDF', err);
    return [];
  }
}

/**
 * Chave (caminho de índices, ex.: "0.2.1") do item em que a leitura está: o de
 * maior página já alcançada. Empate fica com o último em ordem de leitura, que é
 * o mais específico (a seção que abre na mesma página do capítulo).
 */
export function currentItemKey(items: TocItem[], page: number): string | null {
  let best: { key: string; page: number } | null = null;
  const visit = (list: TocItem[], prefix: string) => {
    list.forEach((item, i) => {
      const key = prefix + i;
      if (item.page !== null && item.page <= page && item.page >= (best?.page ?? 0)) best = { key, page: item.page };
      visit(item.items, `${key}.`);
    });
  };
  visit(items, '');
  // O TypeScript não acompanha a atribuição feita dentro do callback.
  return (best as { key: string } | null)?.key ?? null;
}
