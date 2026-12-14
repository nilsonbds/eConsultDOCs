const test = require('node:test');
const assert = require('node:assert/strict');
const { validDate, parseSitemap, validateRac } = require('./verify-sitemap.cjs');

const xml = (...rows) => '<urlset>' + rows.map(([route, date]) =>
  '<url><loc>https://documents.econsult.app.br' + route + '</loc>' +
  (date === undefined ? '' : '<lastmod>' + date + '</lastmod>') + '</url>').join('') + '</urlset>';
const route = '/avaliacoes-clinicas/escalas/escalas-assistivas';
const suffix = 'ec-eaf';
const rac = route + '/processos-clinicos/' + suffix;
const resources = [
  { file: 'apresentacao-rac.md', route, dates: ['2026-12-05'] },
  { file: '040-ec-eaf.mdx', suffix, dates: ['2026-12-05'] },
];

test('datas de calendário válidas e inválidas', () => {
  assert.equal(validDate('2026-12-05'), true);
  assert.equal(validDate('2026-02-30'), false);
  assert.equal(validDate('05/12/2026'), false);
});
test('sitemap com datas individuais e página gerada sem lastmod', () => {
  const entries = parseSitemap(xml([route, '2026-12-05'], [rac, '2026-12-05'], ['/outra', '2026-11-10'], ['/categoria']));
  assert.equal(entries.get('/outra'), '2026-11-10');
  validateRac(entries, resources);
});
test('rejeita data antiga em RAC', () => {
  assert.throws(() => validateRac(parseSitemap(xml([route, '2026-12-05'], [rac, '2026-11-10'])), resources), /lastmod esperado/);
});
test('rejeita RAC sem data ou sem URL', () => {
  assert.throws(() => validateRac(parseSitemap(xml([route, '2026-12-05'], [rac])), resources), /lastmod esperado/);
  assert.throws(() => validateRac(parseSitemap(xml([route, '2026-12-05'])), resources), /ausente ou ambígua/);
});
test('rejeita URL duplicada, inclusive variação de barra final', () => {
  assert.throws(() => parseSitemap(xml([rac, '2026-12-05'], [rac + '/', '2026-12-05'])), /duplicada/);
});
test('rejeita data inválida e sitemap vazio', () => {
  assert.throws(() => parseSitemap(xml([rac, '2026-02-30'])), /inválido/);
  assert.throws(() => parseSitemap(xml()), /vazio/);
});
