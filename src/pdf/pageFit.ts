export interface Size { width: number; height: number }

/**
 * Encaixa a página inteira no papel do livro, centralizada e sem deformar.
 * O livro tem um tamanho único de folha (o da página 1), mas um PDF pode
 * misturar formatos: retrato com tabelas em paisagem, encartes, capas.
 */
export function fitPage(page: Size, paper: Size): { scale: number; left: number; top: number } {
  const scale = Math.min(paper.width / page.width, paper.height / page.height);
  return {
    scale,
    left: (paper.width - page.width * scale) / 2,
    top: (paper.height - page.height * scale) / 2,
  };
}
