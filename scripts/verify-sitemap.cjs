const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const origin = 'https://documents.econsult.app.br';
const racRoot = 'avaliacoes-clinicas/011-escalas-assistivas';
const racIndex = '/avaliacoes-clinicas/escalas/escalas-assistivas';
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

function validDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
}

function decodeXml(s) {
  return s.replace(/&(?:amp|lt|gt|quot|apos);/g, entity =>
    ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" })[entity]);
}

function parseSitemap(xml) {
  assert.match(xml, /<urlset\b/, 'XML sem urlset');
  assert.match(xml, /<\/urlset>/, 'XML sem fechamento de urlset');
  const entries = new Map();
  for (const [, block] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
    assert.ok(loc, 'Entrada sem loc');
    const url = new URL(decodeXml(loc.trim()));
    assert.equal(url.origin, origin, 'URL de origem inesperada');
    assert.equal(url.search + url.hash, '', 'URL com query ou fragmento');
    const key = url.pathname.replace(/\/$/, '') || '/';
    assert.ok(!entries.has(key), 'URL duplicada: ' + key);
    const lastmodTags = [...block.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)];
    assert.ok(lastmodTags.length <= 1, 'lastmod duplicado: ' + key);
    const lastmod = lastmodTags[0]?.[1].trim();
    if (lastmod !== undefined) assert.ok(validDate(lastmod), 'lastmod inválido: ' + key);
    entries.set(key, lastmod);
  }
  assert.ok(entries.size > 0, 'Sitemap vazio');
  return entries;
}

function expectedDates(file) {
  const raw = git('log', '-1', '--format=%aI%n%cI', '--', file);
  assert.ok(raw, 'Sem histórico para ' + file);
  // O Docusaurus utiliza o timestamp Git. Aceitamos data de autoria ou de commit,
  // quando elas diferirem, convertidas para o dia UTC utilizado no sitemap.
  return [...new Set(raw.split('\n').map(s => new Date(s).toISOString().slice(0, 10)))];
}

function validateRac(entries, resources) {
  for (const { file, route, suffix, dates } of resources) {
    const matches = [...entries.keys()].filter(key =>
      route ? key === route : key.startsWith('/avaliacoes-clinicas/') && key.endsWith('/' + suffix));
    assert.equal(matches.length, 1, 'URL RAC ausente ou ambígua: ' + file);
    const value = entries.get(matches[0]);
    assert.ok(dates.includes(value), file + ': lastmod esperado ' + dates.join(' ou ') + ', obtido ' + value);
  }
}

function verify() {
  assert.equal(git('rev-parse', '--is-shallow-repository'), 'false', 'Histórico Git raso');
  const tracked = git('ls-files', '--', racRoot).split('\n').filter(Boolean);
  const resources = tracked.flatMap(file => {
    if (file === racRoot + '/apresentacao-rac.md') {
      return [{ file, route: racIndex, dates: expectedDates(file) }];
    }
    const match = file.match(/\/(?:\d+-)?(ec-[a-z0-9]+)\.mdx?$/i);
    return match ? [{ file, suffix: match[1].toLowerCase(), dates: expectedDates(file) }] : [];
  });
  assert.ok(resources.length >= 14, 'Esperados pelo menos os 13 RAC e a apresentação');
  assert.ok(resources.some(resource => resource.route === racIndex), 'Apresentação dos RAC ausente');
  const entries = parseSitemap(fs.readFileSync(path.join(root, 'build', 'sitemap.xml'), 'utf8'));
  validateRac(entries, resources);
  console.log('[sitemap] OK: ' + entries.size + ' URLs sem duplicidade; datas presentes válidas; ' +
    resources.length + ' páginas RAC conferidas contra o Git.');
}

module.exports = { validDate, parseSitemap, validateRac };
if (require.main === module) {
  try { verify(); } catch (error) { console.error('[sitemap] FALHA: ' + error.message); process.exitCode = 1; }
}
