# Item 5 — Desafio sem fim

**Objetivo:** jogar as fases baixadas em sequência sorteada, com vidas; o recorde (fases vencidas numa
partida) fica guardado. Sem servidor: usa só as baixadas deste navegador.

## Dados (contrato pronto, `src/maker/endless.ts`, módulo puro)
- Partida em andamento só na memória (sobrevive à troca de cena); recorde em `localStorage`
  `skullshift.maker.endless.v1` = `{ best }` (inteiro 0–9999; lixo → 0).
- Regras: mínimo `ENDLESS_MIN = 3` baixadas; `ENDLESS_LIVES = 5`; vencer = +1 fase e, a cada
  `ENDLESS_BONUS_EVERY = 5`, +1 vida (teto 9); morrer, perder o desafio da fase ou pular = −1 vida; 0 vidas =
  fim. Sorteio sem repetir até acabar a lista; na volta nova não repete a última.
- API: `endlessPool(list)` (só `from === 'code'`), `endlessBegin(pool)`, `endlessRun()`, `endlessCurrent()`,
  `endlessWin()` → `{ bonus, next }`, `endlessLose()` → `{ lives, over }`, `endlessSkip()` → `{ over, next }`,
  `endlessEnd()` → `{ cleared, best, record }` (grava), `endlessTakeResult()` (o hub lê uma vez), `endlessBest()`.
- Estatísticas normais das baixadas continuam contando (jogadas, mortes por cenário, vitórias, recorde).

## Onde muda
### oficina-hub (só `src/scenes/MakerScene.ts`)
- Aba Baixadas: botão `∞ DESAFIO SEM FIM`. Caixa: regras, `Recorde: {0} fases`, `{0} fases no sorteio`
  (a lista da aba **com os filtros atuais** — etiqueta e favoritas), `▶ COMEÇAR`. Menos de 3: aviso e botão
  desligado.
- Começar: `endlessBegin(endlessPool(lista))`, `getMaker(endlessCurrent())`, `mountMaker`, `setMakerReturn(null)`,
  `setFreePlay(true)`, `scene.start('loading', …)` (igual ao `play`).
- `create`: se `endlessRun()` ainda existe (saiu por outro caminho), `endlessEnd()`. Depois
  `endlessTakeResult()` → caixa "Fim do desafio" com `Fases vencidas: {0}`, `NOVO RECORDE!` ou `Recorde: {0} fases`.
### oficina-jogo (`src/scenes/GameScene.ts`, `src/scenes/UIScene.ts`)
- GameScene: `this.endless = !!this.makerUid && endlessCurrent() === this.makerUid`.
  - Morte do jogador 0: `endlessLose()`; `over` → fim do desafio (abaixo).
  - `makerFail` em desafio sem fim: −1 vida, **exceto** quando a falha veio de uma morte (já paga); também na
    chegada (`atEnd`) a fase recomeça sozinha em ~2 s (sem a tela de repetir). `over` → fim.
  - Vitória: `endlessWin()`; o "próximo" da vitória (`nextLevel`) monta `next` (`getMaker` + `mountMaker`) e
    inicia o jogo de novo; `bonus` → faixa `+1 VIDA!`.
  - Fim: `endlessEnd()` na hora (o recorde não se perde), tela `FIM DO DESAFIO` com `Fases vencidas: {0}` e
    `NOVO RECORDE!`/`Recorde: {0} fases`, só com o botão de voltar (→ `makerReturn`).
  - Linha no alto `makerEndlessLine()`: `♥ {0}   ·   Fase {1}` (fase = vencidas + 1).
- UIScene: mostrar a linha; na pausa, `PULAR FASE (−1 VIDA)` (`endlessSkip`: monta a próxima ou fim) e
  "SAIR PARA A OFICINA" chama `endlessEnd()` antes de `makerReturn`. Tela de fim sem "repetir".
### oficina-editor
- Nada.

## Textos novos do jogo
`DESAFIO SEM FIM` · `Fases baixadas em sequência, sorteadas. Você tem {0} vidas: morrer, perder o desafio da fase ou pular custa uma. Vida extra a cada {1} fases.` ·
`Recorde: {0} fases` · `{0} fases no sorteio` · `Baixe pelo menos {0} fases para jogar o desafio sem fim.` ·
`COMEÇAR` · `Fim do desafio` · `FIM DO DESAFIO` · `Fases vencidas: {0}` · `+1 VIDA!` · `Fase {0}` ·
`PULAR FASE (−1 VIDA)` · (`NOVO RECORDE!` já existe).

## Testes
- Feito: `src/maker/endless.test.ts` (pool só de baixadas, mínimo, sorteio sem repetir e virada, vidas, vida
  extra, pular, recorde, resultado uma vez, lixo no armazenamento).
- Jogo: a regra "falha por morte não cobra duas vezes" isolada num helper puro em `src/maker/rules.ts`
  (`endlessCost(reason)` ou parecido) com teste — dono oficina-jogo (rules.ts é dele nesta onda).
- E2E: 3 baixadas, começar, morrer 5× → tela de fim → hub com resumo.

## Conferir na tela
Hub com < 3 e ≥ 3 baixadas; linha de vidas no jogo (1280×720 e 1080×1920); tela de fim; resumo no hub.
