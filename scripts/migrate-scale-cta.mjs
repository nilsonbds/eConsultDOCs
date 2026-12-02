import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const roots = ['avaliacoes-clinicas/010-escalas', 'avaliacoes-clinicas/011-escalas-assistivas'];
const walk = dir => fs.readdirSync(dir, {withFileTypes:true}).flatMap(e => e.isDirectory() ? walk(path.join(dir,e.name)) : e.name.endsWith('.mdx') ? [path.join(dir,e.name)] : []);
const files = roots.flatMap(walk).sort();
assert.equal(files.length,38,'Inventário de escalas mudou; revisar antes de migrar');
const apply = process.argv.includes('--apply');
const planned = [];
const errors = [];
const trimRules = s => s.trim().replace(/^(?:---\s*\n)+/,'').replace(/(?:\n---\s*)+$/,'').trim();
for (const file of files) {
  try {
    const raw = fs.readFileSync(file,'utf8');
    const s = raw.replace(/\r\n/g,'\n');
    if (s.includes("from '@site/src/components/ScaleOnlineCta'")) {
      assert.equal((s.match(/<ScaleOnlineCta\b/g)||[]).length,1);
      assert.equal((s.match(/<ScaleDownload\b/g)||[]).length,1);
      assert(!/Online Gratuitamente|Gratuito e sem necessidade de cadastro/i.test(s));
      console.log('JA MIGRADO',file); continue;
    }
    const idx = s.search(/^Neste artigo você encontrará:\s*$/m);
    const dl = s.search(/^## Download[^\n]*PDF[^\n]*$/m);
    const on = s.search(/^## Responda[^\n]*Online Gratuitamente\s*$/m);
    assert(dl>0 && on>dl && (idx===-1 || (idx>0 && dl>idx)),'Estrutura inicial fora do padrão');
    const restStart = s.slice(on+1).search(/^## /m);
    assert(restStart>=0,'Seção clínica não encontrada');
    const end = on+1+restStart;
    const downloadBlock = s.slice(dl,on);
    const pdf = downloadBlock.match(/<ScaleDownload\b[\s\S]*?\/>/g);
    assert(pdf?.length===1,'Download ausente ou duplicado');
    const scale = pdf[0].match(/\bscale="([^"]+)"/)?.[1];
    const invite = downloadBlock.match(/^:::tip[^\n]*\n[\s\S]*?^:::\s*$/m)?.[0]?.trim();
    assert(scale && invite && invite.includes('/sistema-gratuito-para-psicologos'),'Identidade ou CTA FREE ausente');
    const online = s.slice(on,end);
    const urls = [...online.matchAll(/\]\((https:\/\/econsult\.app\.br\/teste-psicologico\/[^)\s]+)\)/g)];
    assert.equal(urls.length,1,'URL online ausente ou ambígua');
    const benefits = [...online.matchAll(/^\s*[-*]\s*✅\s*(.+)$/gm)].map(m=>m[1].trim()).filter(x=>!/gratuit|sem necessidade de cadastro/i.test(x));
    assert(benefits.length>=2,'Benefícios não reconhecidos');
    const quote = online.split('\n').filter(line=>line.startsWith('>')).join('\n');
    const introEnd = idx===-1 ? dl : idx;
    let intro = s.slice(0,introEnd).trimEnd().replace(/(?:\n---\s*)+$/,'').replace(/^(import ScaleDownload[^\n]*\n)/m,"$1import ScaleOnlineCta from '@site/src/components/ScaleOnlineCta';\n");
    if (!intro.includes("import ScaleOnlineCta")) {
      assert(/^import ScaleDownload[^\n]*$/m.test(downloadBlock),'Import não reconhecido');
      assert(/^# /m.test(intro),'Título principal ausente');
      intro = intro.replace(/^# /m,"import ScaleDownload from '@site/src/components/ScaleDownload';\nimport ScaleOnlineCta from '@site/src/components/ScaleOnlineCta';\n\n# ");
    }
    assert(intro.includes("import ScaleOnlineCta"),'Import não reconhecido');
    const index = idx===-1 ? '' : trimRules(s.slice(idx,dl));
    const oldHeading = online.split('\n')[0].replace(/^## /,'').trim();
    const oldId = oldHeading.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu,'').replace(/\s+/g,'-');
    const newTop = [
      '## Aplicar '+scale+' Online {#'+oldId+'}',
      '<ScaleOnlineCta scale='+JSON.stringify(scale)+' onlineUrl='+JSON.stringify(urls[0][1])+' benefits={'+JSON.stringify(benefits)+'} />',
      downloadBlock.split('\n')[0],
      'Prefere utilizar o instrumento em papel? Baixe gratuitamente a versão em PDF.',
      pdf[0],
      invite,
      index,
      quote,
      '---'
    ].filter(Boolean).join('\n\n');
    const next = intro.trimEnd()+'\n\n'+newTop+'\n\n'+s.slice(end);
    assert(!/Online Gratuitamente|Gratuito e sem necessidade de cadastro/i.test(next),'Alegação de gratuidade online restante');
    assert.equal((next.match(/<ScaleDownload\b/g)||[]).length,1);
    assert.equal((next.match(/<ScaleOnlineCta\b/g)||[]).length,1);
    assert(next.includes(pdf[0]) && next.includes(urls[0][1]) && next.endsWith(s.slice(end)),'Conteúdo original alterado');
    planned.push({file,next:raw.includes('\r\n')?next.replace(/\n/g,'\r\n'):next});
    console.log('OK',file);
  } catch(e) {errors.push(file+': '+e.message);}
}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
else if(apply){for(const {file,next} of planned) fs.writeFileSync(file,next,'utf8'); console.log('MIGRADAS',planned.length);}
else console.log('AUDITORIA OK -',planned.length,'páginas prontas; nenhum arquivo alterado. Use --apply para migrar.');
