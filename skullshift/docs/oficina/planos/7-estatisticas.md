# Item 7 — Estatísticas por fase

**Objetivo:** cada fase guarda taxa de vitória, recorde e mortes por cenário; o cartão do hub mostra a taxa, o
recorde e o cenário onde mais se morre.

## Dados (contrato pronto, `src/maker/store.ts`)
- `MakerLevel.deathsBy?: number[]` (índice = cenário; inteiros 0–999999; só cenários que a fase tem; tudo zero →
  ausente). Local, não vai no código SKS1 (estatística é de quem joga neste navegador).
- `diedMaker(uid, screen)` soma 1 (cenário fora da fase é ignorado). `editMaker` corta as mortes de cenários apagados.
- `makerStats(lv)` → `{ plays, clears, rate (0–1 ou null sem jogadas), bestMs?, deadliest: { screen, deaths } | null }`.
- Recorde = `bestMs` (já existe; com o item 16 só vale com a condição cumprida). Taxa = `clears / plays`.

## Onde muda
### oficina-jogo
- `src/scenes/GameScene.ts`: na morte do jogador 0 com `makerUid` (onde hoje chama `deaths().add(...)`), calcular o
  cenário pela posição x (`Math.floor(x / larguraDoCenário)`, mesma conta do resto da cena) e chamar `diedMaker`.
  `playedMaker` já conta cada partida (inclusive "Reiniciar" da pausa); manter. Na vitória, mostrar a taxa nova se útil.
- `src/scenes/UIScene.ts`: nada obrigatório.
### oficina-hub
- `src/scenes/MakerScene.ts` → cartão: `Vitórias: {0}%` (ou `Sem jogadas`), `Recorde: {0}s`,
  `Mais mortes: cenário {0} ({1})` (cenário contado a partir de 1). Nada se não houver dado.

## Textos novos do jogo
`Vitórias: {0}%` · `Recorde: {0}s` · `Sem jogadas` · `Mais mortes: cenário {0} ({1})`.

## Testes
- Feito: `store.test.ts` (taxa, recorde, cenário mais mortal, corte ao apagar cenário, lixo guardado).
- Jogo: conferir o cálculo do cenário em `rules.ts` (`screenOfX(x, screenW)`) com teste.

## Conferir na tela
Jogar uma fase, morrer 2× no cenário 2 e vencer uma vez em 4 tentativas → cartão: 25%, recorde, "cenário 2 (2)".
