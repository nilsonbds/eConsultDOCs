# Operação do sitemap

O Docusaurus gera o sitemap com `lastmod: "date"`. Não substituir as datas individuais pela data do deploy. A fonte padrão é o histórico Git dos arquivos que originam as rotas; páginas geradas sem fonte/data podem não ter lastmod.

## Build e validação

- `npm run build`: o prebuild confirma o histórico Git completo, aprofundando o clone raso do repositório público quando necessário. O HEAD permanece inalterado.
- O postbuild executa `npm run test:sitemap` e `npm run verify:sitemap`. O segundo verifica o XML gerado, URLs duplicadas, formato de datas e as páginas dos RAC em relação ao Git.
- Se não for possível aprofundar o clone, o build falha em vez de publicar datas não confiáveis.
- Alternativa de infraestrutura, somente se necessária: configurar `VERCEL_DEEP_CLONE=true` em Preview e Production e executar novo deploy. Não é exigida variável nova na configuração inicial.
- Nenhum SQL, alteração de URL ou de robots.txt.
- Após a aprovação do preview e a publicação, conferir o XML de produção e reenviar o sitemap pelo Search Console. Não há garantia de prazo de recrawl.

A data Git é uma aproximação operacional da última alteração do arquivo: mudanças somente em componentes compartilhados, e metadados de última revisão definidos manualmente, podem exigir tratamento específico no futuro. O teste de datas exatas cobre os documentos RAC; outras páginas têm verificação estrutural e de formato.
