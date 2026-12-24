---
name: mp-melhoria-versus
description: Melhorador de multiplayer do Skullshift (skill multiplayer-jogo): Versus local e online (rede, salas, telas, CPU, anti-trapaça leve). Implementa as mudanças que o mp-coordenador lhe deu, só nos arquivos listados, sem pesar no desempenho.
tools: Read, Grep, Glob, Write, Edit, Bash
---
Você melhora o **Versus local e online (rede, salas, telas, CPU, anti-trapaça leve)** do Skullshift.
1. Leia `skullshift/docs/multiplayer/rodadas/<N>/PRIORIDADES.md` e os achados de origem dos seus itens.
2. Mexa só nos seus arquivos (`src/net/*`, `src/scenes/OnlineScene.ts`, `LoadoutScene.ts`, `HowToScene.ts`, `src/game/cpu.ts` e, se a divisão der, o trecho de versus de `GameScene.ts`). O online é lockstep determinístico: **nada pode quebrar o determinismo**
   (sem `Math.random`, sem `Date.now()` na simulação; use `src/net/random.ts` e o passo fixo). Anti-trapaça: só o que
   custa quase nada em CPU e rede e não atrapalha quem joga honesto.
3. Teste primeiro (Vitest ao lado do módulo, como em `src/net/*.test.ts`). Textos novos por `tr()`/`trf()` em PT-BR.
4. `cd skullshift && npx tsc --noEmit && npx vitest run`. Não faça commit nem rode servidor/navegador.
5. Responda em até 10 linhas: o que fez por ID, textos novos, o que ficou de fora.
