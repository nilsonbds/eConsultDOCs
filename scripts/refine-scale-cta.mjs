import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const roots = ['avaliacoes-clinicas/010-escalas','avaliacoes-clinicas/011-escalas-assistivas'];
const walk = dir => fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):e.name.endsWith('.mdx')?[path.join(dir,e.name)]:[]);
const files = roots.flatMap(walk).sort();
assert.equal(files.length,38,'Inventário mudou');
const pending=[], errors=[];
let already=0;
for (const file of files) {
  try {
    const raw=fs.readFileSync(file,'utf8');
    const s=raw.replace(/\r\n/g,'\n');
    const imports="import { ScaleFreeInvite, ScaleArticleIndex } from '@site/src/components/ScaleOnlineCta/ArticleExtras';";
    const online=s.indexOf('<ScaleOnlineCta ');
    const download=s.indexOf('<ScaleDownload');
    assert(online>=0 && download>online,'Execute a primeira migração antes dos refinamentos');
    const clinical=s.indexOf('\n## ',download);
    const end=clinical===-1?s.length:clinical;
    let top=s.slice(0,end);
    const tail=s.slice(end);
    if(top.includes(imports)){
      assert(top.includes('<ScaleFreeInvite />') && /<ScaleDownload\b[\s\S]*?\bsecondary=\{true\}/.test(top),'Refinamento incompleto');
      already++; console.log('JA REFINADO',file); continue;
    }
    const pdf=top.match(/<ScaleDownload\b[\s\S]*?\/>/g);
    assert.equal(pdf?.length,1,'Download ambíguo');
    const invite=top.match(/^:::tip[^\n]*\n[\s\S]*?^:::[ \t]*$/gm);
    assert.equal(invite?.length,1,'CTA FREE ambíguo');
    assert(invite[0].includes('https://econsult.app.br/sistema-gratuito-para-psicologos'),'CTA FREE diferente');
    top=top.replace(pdf[0],pdf[0].replace(/\s*\/>$/,'\n  secondary={true}\n/>'));
    top=top.replace(invite[0],'<ScaleFreeInvite />');
    const idx=top.match(/^Neste artigo você encontrará:[ \t]*\n(?:\s*\n?✅[^\n]+)+/m);
    if(idx){
      const items=idx[0].split('\n').map(line=>line.trim()).filter(line=>line.startsWith('✅')).map(line=>line.slice(1).trim());
      assert(items.length>=3,'Índice não reconhecido');
      assert(items.every(item=>!/[<>{}*_\[\]\x60]/.test(item)),'Índice contém formatação especial; revisar manualmente');
      top=top.replace(idx[0],'<ScaleArticleIndex items={'+JSON.stringify(items)+'} />');
    }else assert(!top.includes('Neste artigo você encontrará:'),'Índice fora do padrão');
    top=top.replace(/^(import ScaleOnlineCta[^\n]*\n)/m,'$1'+imports+'\n');
    assert(top.includes(imports),'Import ausente');
    const next=top+tail;
    assert(next.endsWith(tail),'Conteúdo clínico alterado');
    pending.push({file,next:raw.includes('\r\n')?next.replace(/\n/g,'\r\n'):next});
    console.log('OK',file);
  } catch(e){errors.push(file+': '+e.message);}
}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
else if(process.argv.includes('--apply')){for(const {file,next} of pending)fs.writeFileSync(file,next,'utf8');console.log('REFINADAS',pending.length,'JA REFINADAS',already);}
else console.log('AUDITORIA VISUAL OK -',pending.length,'prontas;',already,'já refinadas; nenhum arquivo alterado.');
