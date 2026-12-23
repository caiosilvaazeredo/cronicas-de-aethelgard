# Item 6 — Mundos do criador

**Objetivo:** juntar até 5 fases guardadas (minhas ou baixadas) num "mundo" jogado em ordem, com mapa simples e
progresso; até 4 mundos. Fica só neste navegador (o mundo não vai em código).

## Dados (contrato pronto, `src/maker/worlds.ts`)
- `localStorage` `skullshift.maker.worlds.v1` = `MakerWorld[]` = `{ id: 'w1'..'w4', name (≤24), levels: uid[] (≤5, sem repetir), won }`.
- `won` = fases vencidas em sequência desde a primeira; a fase `i` abre se `i <= won` (`worldOpen`); `worldDone`.
- `saneWorlds(v, exists)`: lixo sai; fase apagada sai do mundo e o progresso recua; `won` preso ao tamanho.
- Edição pura: `worldAdd` (null com 4), `worldRemove`, `worldRename`, `worldSetLevels` (progresso zera se mudar a ordem
  das já vencidas; acrescentar no fim mantém). `readWorlds(exists)` / `writeWorlds(list)`.
- Partida (memória, como o desafio sem fim): `worldBegin(w, i)` (null se fechada), `worldRun()`, `worldCurrent()`,
  `worldLine()` → `{ name, at, of }`, `worldWin()` → `{ next, done }` (grava `won` só ao vencer a fase da frente),
  `worldEnd()`, `worldTakeResult()` → `{ id, name, done, reached }` (uma vez).
- Fases do mundo usam as estatísticas normais (jogadas, vitórias, mortes por cenário). Sem ouro nem XP (`setFreePlay`).

## Onde muda
### oficina-hub (só `src/scenes/MakerScene.ts`)
- Terceira aba `Mundos` (`tab: 'me' | 'code' | 'worlds'`). Lista de mundos com `readWorlds((u) => !!getMaker(u))`.
- Cartão do mundo: nome; **mapa simples** = fileira de até 5 marcos ligados por trilha pontilhada (canvas ou DOM),
  cada marco com a miniatura pequena/numero: ✓ vencida, ▶ aberta, 🔒 fechada; clicar num marco aberto joga dali.
  Botões: `▶ JOGAR` (da fase `min(won, n-1)`; mundo completo começa do início), `Fases`, `Renomear`, `Apagar` (confirma).
- Diálogo `Fases do mundo`: lista de todas as fases guardadas (minhas + baixadas, com o nome e o estilo), marcar até 5;
  ordem com ↑/↓; grava `worldSetLevels`. Aviso se mudar a ordem apaga o progresso.
- `+ NOVO MUNDO` (desligado com 4). Mundo sem fases: `JOGAR` desligado.
- Jogar: `worldBegin(w, i)`, `mountMaker`, `setMakerReturn(null)`, `setFreePlay(true)`, `scene.start('loading', …)` (igual `play`).
- `create`: se `worldRun()` ainda existe, `worldEnd()`; `worldTakeResult()` → aba Mundos e caixa curta:
  `MUNDO COMPLETO!` (done) ou `Você chegou à fase {0} de {1}.`.
- Apagar fase (`confirmDelete`): nada a fazer (o saneamento tira do mundo na próxima leitura).
### oficina-jogo (`src/scenes/GameScene.ts`, `src/scenes/UIScene.ts`)
- GameScene `init`: `this.worldRun = !!this.makerUid && !this.endless && worldCurrent() === this.makerUid` (desafio sem fim
  tem precedência; os dois nunca começam juntos).
- Vitória (onde já chama `endlessWin`): se mundo e a vitória **valeu** (mesma regra do `clearMaker`: condição cumprida),
  `worldWin()`; guardar `worldNext`. `done` → sub-linha `MUNDO COMPLETO!`.
- `nextLevel`: `worldNext` → monta a próxima (`getMaker` + `mountMaker` + `scene.start('loading', …)`, como `endlessPlay`);
  sem próxima → `leaveMaker`. `leaveMaker`: `worldEnd()` se em mundo.
- `makerWorldLine()` → `{0}   ·   Fase {1} de {2}` (nome do mundo sem tradução).
- UIScene: a linha do alto junta `makerWorldLine` às outras; botão de vitória `PRÓXIMA FASE` quando há próxima no mundo
  (hoje é `CONTINUAR`); pausa "SAIR PARA A OFICINA" já passa por `leaveMaker`.
### oficina-editor
- Nada.

## Textos novos do jogo (PT-BR)
`Mundos` · `NOVO MUNDO` · `Mundo {0}` · `Fases do mundo` · `Escolha até {0} fases, na ordem em que serão jogadas.` ·
`Renomear` · `Apagar mundo?` · `"{0}" some deste navegador. As fases continuam guardadas.` ·
`Nenhum mundo ainda. Junte até 5 fases numa campanha.` · `Este mundo ainda não tem fases.` ·
`Mudar a ordem das fases já vencidas apaga o progresso do mundo.` · `Mundos ficam só neste navegador.` ·
`MUNDO COMPLETO!` · `Você chegou à fase {0} de {1}.` · `Fase {0} de {1}` · `PRÓXIMA FASE` · `{0}/{1} vencidas`.
(`JOGAR`, `Cancelar`, `APAGAR`, `Fechar` já existem.)

## Testes
- Feito: `src/maker/worlds.test.ts` (limites, nomes, saneamento com fase apagada, ordem/progresso, partida, resumo).
- E2E: 3 fases → mundo com as 3 → a 2ª fechada → vencer a 1ª → PRÓXIMA FASE leva à 2ª → sair → hub mostra ✓▶🔒.

## Conferir na tela
Aba Mundos vazia e com 2 mundos; diálogo de fases; linha "Fase 2 de 3" no jogo; resumo no hub (1280×720 e 1080×1920).
