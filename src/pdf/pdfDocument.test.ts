import { describe, it, expect, vi } from 'vitest';
import * as pdfjs from 'pdfjs-dist';
import { loadDocument } from './pdfDocument';

// pdf.js real exige worker e canvas; a decodificação em si é validada no
// navegador (docs/validation.md). Aqui a garantia é a configuração não sumir.
vi.mock('pdfjs-dist', () => ({ GlobalWorkerOptions: {}, getDocument: vi.fn() }));

describe('loadDocument', () => {
  it('informa ao pdf.js onde estão os decodificadores, CMaps, fontes e perfis ICC', async () => {
    const page = { getViewport: () => ({ width: 1, height: 1 }) };
    vi.mocked(pdfjs.getDocument).mockReturnValue(
      { promise: Promise.resolve({ numPages: 1, getPage: async () => page }) } as unknown as ReturnType<typeof pdfjs.getDocument>,
    );
    await loadDocument(new Blob(['%PDF-']));
    expect(pdfjs.getDocument).toHaveBeenCalledWith(expect.objectContaining({
      wasmUrl: '/pdfjs/wasm/',
      cMapUrl: '/pdfjs/cmaps/',
      standardFontDataUrl: '/pdfjs/standard_fonts/',
      iccUrl: '/pdfjs/iccs/',
    }));
  });
});
