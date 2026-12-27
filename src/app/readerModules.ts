/**
 * O leitor e o pdf.js pesam ~3/4 do JavaScript do app e a biblioteca não usa
 * nenhum dos dois: carregá-los à parte faz a tela inicial aparecer antes.
 */
export const loadReaderView = () => import('../reader/ReaderView');
const loadPdfModule = () => import('../pdf/pdfDocument');

/** Traz tudo o que abrir um livro exige; repetir a chamada não baixa de novo. */
export async function loadReaderModules() {
  // O leitor vem junto para uma falha de rede cair na tela de erro da abertura,
  // e não no meio da montagem da tela de leitura.
  const [pdf] = await Promise.all([loadPdfModule(), loadReaderView()]);
  return pdf;
}

/**
 * Adianta o download quando a biblioteca já está na tela e o navegador ocioso:
 * abrir o primeiro livro não espera a rede, e uma aba antiga continua
 * funcionando depois de um novo deploy (que apaga os arquivos anteriores).
 */
export function prewarmReader(): () => void {
  // Falha aqui é inofensiva: a abertura do livro tenta de novo e avisa.
  const load = () => { void loadReaderModules().catch(() => undefined); };
  // O Safari só ganhou `requestIdleCallback` há pouco; o timer cobre os antigos.
  if (typeof window.requestIdleCallback !== 'function') {
    const t = window.setTimeout(load, 2000);
    return () => window.clearTimeout(t);
  }
  const id = window.requestIdleCallback(load, { timeout: 5000 });
  return () => window.cancelIdleCallback(id);
}
