// Deixa o app pronto para `Abrir Escrivaninha.bat`: instala dependências e gera
// o build só quando algo mudou desde a última vez (ex.: depois de um git pull).
// Compara conteúdo, não data: o OneDrive e o ZIP do GitHub alteram as datas.
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
process.chdir(root);

function hashOf(paths) {
  const hash = createHash('sha256');
  for (const path of paths) hash.update(path).update(readFileSync(path));
  return hash.digest('hex');
}

function runIfChanged({ stamp, inputs, ready, message, command }) {
  const current = hashOf(inputs);
  if (ready && existsSync(stamp) && readFileSync(stamp, 'utf8') === current) return;
  console.log(message);
  execSync(command, { stdio: 'inherit' });
  // Só marca depois do sucesso: se o comando falhar, a próxima abertura repete.
  writeFileSync(stamp, current);
}

const manifests = ['package.json', 'package-lock.json'];
const sources = readdirSync('src', { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && !e.name.includes('.test.'))
  .map((e) => `${e.parentPath}/${e.name}`)
  .sort();

try {
  runIfChanged({
    stamp: 'node_modules/.escrivaninha-install',
    inputs: manifests,
    ready: existsSync('node_modules'),
    message: 'Instalando as dependencias, aguarde alguns minutos...',
    command: 'npm install --no-audit --no-fund',
  });
  runIfChanged({
    stamp: 'node_modules/.escrivaninha-build',
    inputs: [...manifests, 'index.html', 'vite.config.ts', ...sources],
    ready: existsSync('dist/index.html'),
    message: 'Preparando a Escrivaninha, aguarde...',
    command: 'npm run build',
  });
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
