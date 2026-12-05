const { execFileSync } = require('node:child_process');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const remote = 'https://github.com/nilsonbds/eConsultDOCs.git';
const git = (args, options = {}) => execFileSync('git', args, {
  cwd: root, encoding: 'utf8', timeout: 180_000,
  env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, ...options,
}).trim();

function ensureHistory() {
  if (git(['rev-parse', '--is-inside-work-tree']) !== 'true') {
    throw new Error('O build do sitemap exige um checkout Git.');
  }
  const head = git(['rev-parse', 'HEAD']);
  if (git(['rev-parse', '--is-shallow-repository']) === 'true') {
    console.log('[sitemap] Histórico raso detectado. Recuperando o histórico do commit em build.');
    // O repositório é público. Não depende de token nem altera a branch em build.
    // O filtro evita baixar blobs antigos (imagens/PDFs); commits e árvores são necessários.
    git(['fetch', '--unshallow', '--no-tags', '--filter=blob:none', remote, head]);
  }
  if (git(['rev-parse', '--is-shallow-repository']) !== 'false' ||
      git(['rev-parse', 'HEAD']) !== head) {
    throw new Error('Histórico completo não confirmado ou HEAD alterado.');
  }
  console.log('[sitemap] Histórico Git completo confirmado; HEAD preservado.');
}

try {
  ensureHistory();
} catch (error) {
  console.error('[sitemap] Build interrompido para não publicar datas lastmod incorretas.');
  console.error(error.message);
  console.error('Na Vercel, se o clone raso não puder ser aprofundado, configure VERCEL_DEEP_CLONE=true em Preview e Production e repita o deploy.');
  process.exitCode = 1;
}
