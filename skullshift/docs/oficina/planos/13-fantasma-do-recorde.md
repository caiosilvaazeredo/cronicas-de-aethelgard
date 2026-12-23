# Item 13 — Fantasma do melhor tempo

**Objetivo:** a vitória que bate o recorde (do início, com a condição cumprida) grava o caminho do herói; nas partidas
seguintes da mesma fase, uma caveira translúcida refaz esse caminho no mesmo relógio.

## Dados (contrato pronto)
- `src/maker/ghost.ts` (puro): amostra a cada `GHOST_STEP_MS = 100` (alinhada ao `runMs`), posições em múltiplos de
  `GHOST_Q = 4` px; texto `G1<passo><varint base64url zigue-zague, 1º par absoluto, depois diferenças>` (~2 letras por amostra).
  Teto `GHOST_MAX_CHARS = 8000` por fase (60 fases × 8 KB no pior caso); passou, o passo dobra (200/400/800 ms) até caber;
  gravação para em `GHOST_MAX_SAMPLES = 6000` (10 min). `encodeGhost`, `decodeGhost` (lixo → null), `saneGhost`,
  `ghostPos(g, ms)` → `{ x, y, dir, done }` (interpola), `class GhostRec { tick(x, y, runMs); encode() }`.
- O rastro do teste (`trail.ts`) não serve: pula pontos parados e não guarda o tempo.
- `MakerLevel.ghost?: string` (no `localStorage` com a fase; **não vai no SKS1**, nem em `importMaker`/`replaceMaker`).
  `saneMaker` só mantém com `bestMs` e texto válido. `makerGhost(lv)`.
- `clearMaker(uid, ms, goalOk, ghost?)`: guarda o fantasma **só se for recorde** com `goalOk` (do início + condição);
  recorde com fantasma inválido/ausente apaga o antigo. Armazenamento cheio → grava sem o fantasma.
- `editMaker` com mudança de jogo apaga o fantasma (o recorde fica, como antes). Trilha/luz/nome não apagam.

## Onde muda
### oficina-jogo (só `src/scenes/GameScene.ts`)
- No começo da partida com `makerUid`: `new GhostRec()`; se `decodeGhost(makerGhost(lv))`, sprite `skull_idle`/`skull_run`
  (corre quando andou, parado senão) com alfa 0,4, tom azulado (como o fantasma do contra-relógio), profundidade abaixo dos lutadores.
- `update`/`trialTick`: `rec.tick(p0.sprite.x, p0.sprite.y, runMs)` com o jogador 0 vivo; mover o fantasma com `ghostPos`
  (`setFlipX(dir < 0)`); `done` → some em 300 ms.
- Vitória (linha ~3949): `clearMaker(uid, runMs, makerFromStart, rec.encode())`. A vitória já mostra "NOVO RECORDE!".
- `trialEligible` fica falso com `makerUid` (hoje todas as fases da Oficina dividiriam o recorde do id `maker`).
- Vale em teste do editor, jogo normal, desafio sem fim e mundos (o fantasma é da fase).
### oficina-hub (`src/scenes/MakerScene.ts`) — opcional
- No cartão, junto do recorde: "👻" com `title` "Fantasma do recorde" quando `makerGhost(lv)`. Pode ficar sem.
### oficina-editor
- Nada.

## Textos novos do jogo (PT-BR)
Nenhum obrigatório. Se o hub fizer o selo: "Fantasma do recorde" (passa pelo `oficina-traducao`).

## Testes
- Feito: `src/maker/ghost.test.ts` (ida e volta ±2 px, dobra do passo, lixo, interpolação, gravador) e `src/maker/store.test.ts`
  (só recorde válido grava, editar apaga, saneamento, não vai no `shareEd`).
- E2E: vencer uma fase do início → jogar de novo → existe o sprite translúcido andando; perder/começar no meio não muda o fantasma.

## Conferir na tela
Segunda partida com o fantasma à frente/atrás do herói (1280×720 e 1080×1920), sem cobrir o HUD.
