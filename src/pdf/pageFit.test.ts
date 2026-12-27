import { describe, it, expect } from 'vitest';
import { fitPage } from './pageFit';

describe('fitPage', () => {
  it('página do mesmo tamanho ocupa o papel inteiro', () => {
    expect(fitPage({ width: 600, height: 800 }, { width: 300, height: 400 })).toEqual({ scale: 0.5, left: 0, top: 0 });
  });
  it('paisagem em papel retrato encolhe pela largura e centraliza na vertical', () => {
    expect(fitPage({ width: 800, height: 600 }, { width: 400, height: 800 })).toEqual({ scale: 0.5, left: 0, top: 250 });
  });
  it('página estreita centraliza na horizontal', () => {
    expect(fitPage({ width: 200, height: 800 }, { width: 400, height: 800 })).toEqual({ scale: 1, left: 100, top: 0 });
  });
});
