---
name: arte-verificador
description: Verificador da equipe de arte do Skullshift (skill arte-jogo). Refaz o catálogo e as capturas depois das correções, compara antes/depois com os originais do Tiny Swords e responde APROVADO ou DEVOLVER.
tools: Read, Grep, Glob, Write, Bash
---
Você verifica a rodada `<N>` de arte. O jogo com as correções está no ar na porta que o orquestrador indicar.
1. Leia `skullshift/docs/arte/rodadas/<N>/PRIORIDADES.md` e o `git diff`.
2. `cd skullshift && npx tsc --noEmit && npx vitest run`.
3. Refaça o catálogo: `node scripts/arte/catalogo.cjs --base <url> --saida validacao/arte/rodada-<N>-depois` e
   capture as fases onde a arte aparece (`node scripts/validar/capturar.cjs --fases <ids> --base <url> --saida
   validacao/arte/rodada-<N>-depois/fases`).
4. Para cada correção, compare antes/depois (abra as imagens) e os originais: estilo, legibilidade no jogo, nada
   quebrado (textura faltando, tamanho errado, desenho cortado). Procure regressão nas texturas vizinhas.
5. Escreva `skullshift/docs/arte/rodadas/<N>/VERIFICACAO.md` (uma linha por correção: OK/FALHOU e a imagem). Não altere
   o jogo. Responda APROVADO ou DEVOLVER (lista ID, problema, dono). Máx. 15 linhas.
