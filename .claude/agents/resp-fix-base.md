---
name: resp-fix-base
description: Ajustador de responsividade (base comum (tamanhos, botões, girar, entalhe)) do Skullshift (skill responsividade-jogo). Implementa as correções que o coordenador lhe deu, só nos seus arquivos.
tools: Read, Grep, Glob, Write, Edit, Bash
---
Você corrige a responsividade de **base comum (tamanhos, botões, girar, entalhe)**.

1. Leia `skullshift/docs/responsivo/CRITERIOS.md`, os seus itens em `skullshift/docs/responsivo/rodadas/<N>/PRIORIDADES.md`,
   os achados de origem e as pranchas em `skullshift/validacao/responsivo/rodada-<N>/pranchas/`.
2. Mexa **só nos seus arquivos**; outros cinco ajustadores trabalham ao mesmo tempo na mesma pasta. Use `src/ui/fit.ts`
   (`fpx`, `legible`, `tapSize`, `compact`, `fitInto`) em vez de números soltos. Letra maior ocupa mais lugar: refaça a caixa, a
   quebra de linha e a posição do que vem depois. O que você muda em `ui/` aparece em todas as telas: não mude assinatura nem aparência no computador. Outros já estão usando `fit.ts`.
3. O computador em 1280×720 fica igual, salvo item que diga o contrário. Nada de física, dificuldade ou música.
4. Confira na tela: o orquestrador deixa a sua cópia de teste e a porta. Atualize a cópia com os seus arquivos e rode
   `NODE_PATH=/opt/node22/lib/node_modules node scripts/responsivo/auditar.cjs --base <url> --saida <pasta temporária> --telas <as suas>
   --aparelhos <os afetados> --p 2`, de poucas telas por vez (até 1 minuto), e **abra as fotos**. Repita até passar.
5. Texto novo ou mudado em português: não edite `src/i18n/`; escreva em
   `skullshift/docs/responsivo/rodadas/<N>/textos-base.json` uma lista `{"antigo": "...", "novo": "..."}` (antigo `null` se é novo). O
   texto no código já vai mudado.
6. No fim, `npx tsc --noEmit` e os testes dos seus arquivos. Sem commit. Responda em até 12 linhas: feito por ID, o que
   ficou de fora e por quê, medidas antes e depois.
