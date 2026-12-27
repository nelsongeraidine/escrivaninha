/// <reference types="vitest/config" />
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// O pdf.js busca estes arquivos por nome em tempo de execucao (nao por import),
// entao o bundler nao os enxerga. Servir direto do pacote evita uma copia em
// `public/` que ficaria desatualizada a cada upgrade do pdfjs-dist.
function pdfjsAssets(): Plugin {
  const root = fileURLToPath(new URL('./node_modules/pdfjs-dist/', import.meta.url));
  const files = ['wasm', 'cmaps', 'standard_fonts', 'iccs']
    .flatMap((dir) => readdirSync(root + dir).map((name) => `${dir}/${name}`));
  const mime: Record<string, string> = { wasm: 'application/wasm', js: 'text/javascript' };
  return {
    name: 'pdfjs-assets',
    configureServer(server) {
      server.middlewares.use('/pdfjs/', (req, res, next) => {
        const file = (req.url ?? '').split('?')[0].replace(/^\//, '');
        // Lista fechada: so sai o que existe nas pastas acima.
        if (!files.includes(file)) { next(); return; }
        res.setHeader('Content-Type', mime[file.split('.').pop() ?? ''] ?? 'application/octet-stream');
        res.end(readFileSync(root + file));
      });
    },
    generateBundle() {
      for (const file of files) {
        this.emitFile({ type: 'asset', fileName: `pdfjs/${file}`, source: readFileSync(root + file) });
      }
    },
  };
}

// Node 22+ traz um `localStorage` proprio que, sem arquivo configurado, vem
// indefinido e encobre o do jsdom. Versoes sem a flag recusariam subir com ela.
const execArgv = process.allowedNodeEnvironmentFlags.has('--experimental-webstorage')
  ? ['--no-experimental-webstorage']
  : [];

// Config unica para Vite e Vitest: o bloco `test` fica aqui para nao
// duplicar a resolucao de plugins/alias entre build e testes.
export default defineConfig({
  plugins: [react(), pdfjsAssets()],
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    // globals: false porque cada teste importa explicitamente de vitest;
    // evita poluir o escopo global e mantem o lint honesto.
    globals: false,
    execArgv,
  },
});
