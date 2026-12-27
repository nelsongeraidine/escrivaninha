// Gera PDFs simples (texto "Página N" em Helvetica) para testar 3, 50 e 800 páginas.
// Escrito à mão para não adicionar dependência só para fixtures.
import { writeFileSync, mkdirSync } from 'node:fs';

function makePdf(pageCount, toc = []) {
  const objects = [];
  const add = (body) => { objects.push(body); return objects.length; };
  // WinAnsiEncoding: sem isso a Helvetica base-14 usa StandardEncoding e o octal
  // \341 vira a ligadura "Æ" em vez de "á" (renderizava "PÆgina N").
  const fontId = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const pageIds = [];
  const pagesId = objects.length + 1 + pageCount * 2; // reservado depois dos conteúdos
  for (let i = 1; i <= pageCount; i++) {
    const text = `BT /F1 36 Tf 200 500 Td (P\\341gina ${i}) Tj ET BT /F1 14 Tf 72 720 Td (Escrivaninha fixture ${pageCount} paginas) Tj ET`;
    const contentId = add(`<< /Length ${text.length} >>\nstream\n${text}\nendstream`);
    const pageId = add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`);
    pageIds.push(pageId);
  }
  const realPagesId = add(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>`);
  if (realPagesId !== pagesId) throw new Error('cálculo do id de /Pages divergiu');
  const extra = toc.length ? addOutline(add, objects.length + 1, toc, (n) => `${pageIds[n - 1]} 0 R`) : '';
  const catalogId = add(`<< /Type /Catalog /Pages ${pagesId} 0 R ${extra}>>`);

  return serialize(objects, catalogId);
}

// Título em UTF-16BE, como os geradores reais gravam acentos no sumário.
const utf16 = (t) => `<FEFF${[...t].map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('')}>`;

// Escreve a árvore do sumário (lista ligada de objetos) e devolve as entradas do
// catálogo. Cada item é [título, destino, subitens]; o destino é o número da
// página, ou texto pronto para exercitar as outras formas que o formato permite.
function addOutline(add, rootId, toc, pageRef) {
  let nextId = rootId + 1;
  const plan = (list, parent) => {
    const nodes = list.map(([title, dest, children = []]) => {
      const node = { id: nextId++, title, dest, parent };
      node.children = plan(children, node.id);
      return node;
    });
    return nodes;
  };
  const roots = plan(toc, rootId);
  const range = (nodes) => (nodes.length ? `/First ${nodes[0].id} 0 R /Last ${nodes.at(-1).id} 0 R /Count ${nodes.length} ` : '');
  add(`<< /Type /Outlines ${range(roots)}>>`);
  const write = (nodes) => nodes.forEach((n, i) => {
    const prev = i > 0 ? `/Prev ${nodes[i - 1].id} 0 R ` : '';
    const next = i < nodes.length - 1 ? `/Next ${nodes[i + 1].id} 0 R ` : '';
    const dest = typeof n.dest === 'number' ? `[${pageRef(n.dest)} /Fit]` : n.dest;
    const id = add(`<< /Title ${utf16(n.title)} /Parent ${n.parent} 0 R ${prev}${next}${range(n.children)}/Dest ${dest} >>`);
    if (id !== n.id) throw new Error('cálculo do id do sumário divergiu');
    write(n.children);
  });
  write(roots);
  return `/Outlines ${rootId} 0 R /Dests << /expansao [${pageRef(15)} /Fit] >> `;
}

const TOC = [
  ['Apresentação', 2],
  ['Parte I: Origens', 4, [
    ['O começo de tudo', 5, [['Os primeiros anos', 6], ['A travessia', 8]]],
    ['A formação de uma biblioteca particular e os livros que resistiram ao tempo', 10],
  ]],
  ['Parte II: Expansão', '/expansao', [
    ['Novos leitores', 16],
    ['Índice direto (página 21)', '[20 /Fit]'],
    ['Destino quebrado', '/nao-existe'],
  ]],
  ['Conclusão', 28],
];

function serialize(objects, catalogId) {
  let out = '%PDF-1.5\n%\xE2\xE3\xCF\xD3\n';
  const offsets = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(out, 'latin1'));
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out, 'latin1');
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) out += `${String(o).padStart(10, '0')} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

// Círculo azul em quadrado vermelho, 64x64, em JPEG 2000: formato comum em livros
// escaneados. Embutido porque nenhuma dependência do projeto codifica JPX.
const JPX = Buffer.from('AAAADGpQICANCocKAAAAFGZ0eXBqcDIgAAAAAGpwMiAAAAAtanAyaAAAABZpaGRyAAAAQAAAAEAAAwcHAAAAAAAPY29scgEAAAAAABAAAAPDanAyY/9P/1EALwAAAAAAQAAAAEAAAAAAAAAAAAAAAEAAAABAAAAAAAAAAAAAAwcBAQcBAQcBAf9SAAwAAAABAAUEBAAB/1wAE0BASEhQSEhQSEhQSEhQSEhQ/2QAJQABQ3JlYXRlZCBieSBPcGVuSlBFRyB2ZXJzaW9uIDIuNS40/5AACgAAAAADPAAB/5PfeCgP72jHls+wEAiFn1PPsBQIZh2XR8fYCx9gLD6QgAxIzFJSDhR5nksKoEDagMfYCx9gLD4wgAtGyVKWDRXrOwMLySCJz6R8+kfHzCwgyA3SOH724xv+uamx4j4ZwoR9QttXHSHGyJtlazMksIbYrOf4KsGBvIDPoHT6B0fGKCAcC9I4fvj3a2CJHb9aGn8JjXwSwEteXvJr7WokWoX0kwfQjt6fz5TM+Y1D4Fhf27Y/yeW4zIfINpj/czCqBL6466s/O4swUjVX14mKjqEQATPVxwfYWX2ZvuNdPz6hnJQYzwvu6vod26CXNnzXyesSq5J/NzPYgM+Y3PmNw+BYXy+0P8nluMyHyDaY/3MwiWvu4+eO17rN6LHFUvB1F98ivdx16CnTqV5x3qZFFXXxRg7hY8J4GXsN7ur6HduglzZ818nrEquSfzcz2MeejzsfC4BroXNzl03+PsdIKi7pgsYuOySFfnrHG98bxbGybbgtvv3Qoo9mp6vnAF6qeT+Psl/migPeL5AnsrQNkCQTxRtRvJdLDcAgXnWNxibj4JguHRR/3L8DpBmAx1iPgoI+FwBsScG5y6b/D7HRcZDwxCdlXTEe3v17r6MtEvvQoo9mp6u6qpie0k1+KNkMQgRo70W/vGzinpxPgiTNPqzXm6lc8b9Q8IMWJlpCGHXz8D6/xZQ3xCnHa+O2MfBXAJbJV1Exyu4E9wDstFQIh86taHSs2HDy6M6qXikMK0nllmQiGWPzBFs9Na/o84UiXGrk7j42uiTs9EK/0ny3N8N8pSozH0mo3hfRZijMFtMzSwmSs88J5PvvLcERHlimv5W4desn8k3/UE8ymhI7Au3wKWbzN4vS8000SKxopaqDPjTo9cCdCwQyz0X285eAx2vjthHqoJaeVtExyu4E9wDstFQIh86taHSs2HDy6M6qXikNnFwRAf41YK4Pt9buUjHH/sDYXSf69pQORc2Ku9AHaZAfeIYshhKQRVU38k/cYJXg0lYEpwDi9lM4u1bjYRegPH5ilBmPXTCYsPwVfruIKGqItiQxuW11PdPO2Mh9JfGFcg7b2+K+lXmPnEng/9k=', 'base64');

// Páginas de formatos diferentes, todas com a mesma imagem: se o círculo virar
// elipse, houve deformação; se sumir, faltou o decodificador.
function makeMixedPdf() {
  const pages = [
    { box: [595, 842], label: 'Retrato' },
    { box: [842, 595], label: 'Paisagem' },
    { box: [595, 842], label: 'Girada 90', rotate: 90 },
    { box: [298, 420], label: 'Pequena' },
    { box: [595, 842], label: 'Final' },
  ];
  const objects = [
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    `<< /Type /XObject /Subtype /Image /Width 64 /Height 64 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /JPXDecode /Length ${JPX.length} >>\nstream\n${JPX.toString('latin1')}\nendstream`,
  ];
  const pagesId = objects.length + pages.length * 2 + 1;
  const kids = pages.map(({ box, label, rotate = 0 }) => {
    const text = `q 150 0 0 150 60 100 cm /I Do Q BT /F1 24 Tf 60 ${box[1] - 80} Td (${label}) Tj ET`;
    objects.push(`<< /Length ${text.length} >>\nstream\n${text}\nendstream`);
    objects.push(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${box.join(' ')}] /Rotate ${rotate} /Resources << /Font << /F1 1 0 R >> /XObject << /I 2 0 R >> >> /Contents ${objects.length} 0 R >>`);
    return `${objects.length} 0 R`;
  });
  objects.push(`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pages.length} >>`);
  objects.push(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  return serialize(objects, objects.length);
}

mkdirSync('fixtures', { recursive: true });
for (const n of [3, 50, 800]) {
  writeFileSync(`fixtures/livro-${n}.pdf`, makePdf(n));
  console.log(`fixtures/livro-${n}.pdf`);
}
writeFileSync('fixtures/livro-sumario.pdf', makePdf(30, TOC));
console.log('fixtures/livro-sumario.pdf');
writeFileSync('fixtures/livro-misto.pdf', makeMixedPdf());
console.log('fixtures/livro-misto.pdf');
