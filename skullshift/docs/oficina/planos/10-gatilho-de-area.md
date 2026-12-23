# Item 10 — Gatilho de área

**Objetivo:** uma faixa da fase que, quando o herói entra, abre um portão, liga uma ponte, solta inimigos ou mostra
uma placa. Cada gatilho traz o próprio alvo (funciona em qualquer fase da Oficina, sem quebra-cabeça).

## Dados (contrato pronto, `src/editor/triggers.ts`)
- `Editable.triggers?: TriggerDef[]` (lista da fase toda, como `winds`; até `TRIGGER_MAX = 12`). Novo `Kind` `'trigger'`
  (adaptador `obj('trigger', ['triggers'], 'n')`): mover/redimensionar/apagar/copiar já funcionam; `creatable` só na
  Oficina (`def.id === 'maker'`); `newData('trigger', act)` = `newTrigger(act)`.
- `TriggerDef = { screen, tile, h (−2..9), n (1–20, dentro do cenário), a, dx?, th?, w?, e?, t? }`:
  - `a: 'gate'` portão de pedra fechado desde o começo, abre ao disparar; `w` = altura 2–6 (3).
  - `a: 'bridge'` ponte apagada (contorno fraco), aparece sólida; `w` = comprimento 1–10 (4).
  - `a: 'foes'` `e` = 1–3 ids de inimigo (id desconhecido → goblin no jogo).
  - `a: 'sign'` `t` = texto 1–80 letras, sem alvo.
  - Alvo **relativo**: `dx` (−40..40 tiles desde o começo da zona) e `th` (altura absoluta −2..9). Mover a zona leva o
    alvo; copiar/colar/bolsa/inserir/apagar/trocar cenários não precisam de conta.
- Zona: colunas `tile..tile+n-1`; dispara quando os pés do jogador 0 estão nelas e entre `h−1` e `h+TRIGGER_TALL(4)`.
  **Uma vez por partida** (morrer e voltar do ponto de controle não rearma; recomeçar a fase rearma).
- `saneTrigger(s)` (em `sane.ts`): posição/ação malformadas recusam o gatilho; números presos; campos de outra ação
  saem; `foes` sem id válido e `sign` sem texto recusam. Mudar gatilho **pede nova prova** (muda o jogo).
- Ajudantes puros: `triggerSpots(t)` → `{ g0, g1, target }` (tiles globais), `triggerInside(t, g, h)`, `levelTriggers(def)`.

## Onde muda
### oficina-editor (`src/editor/editor.ts`, `src/editor/check.ts`)
- Paleta (só Oficina): grupo `Gatilhos` com 4 peças (variante = ação: Abre um portão / Liga uma ponte / Solta inimigos /
  Mostra uma placa — `TRIGGER_ACTS[a].text`). `KIND_NAME.trigger` já existe ("Gatilho de área"); falta `KIND_ICON`.
- Desenho: zona como retângulo tracejado translúcido (largura `n`, altura `TRIGGER_TALL`), alvo como fantasma do que vai
  aparecer (portão `w` alto, ponte `w` longa, carinhas dos inimigos, nada na placa) e uma linha pontilhada zona→alvo.
- Ligar ao alvo: arrastar o marcador do alvo muda `dx`/`th` (`setField`); no painel, botão `Escolher alvo` → o próximo
  clique no mapa define o alvo (Esc cancela).
- Painel do gatilho: ação (trocar mantém a zona; campos limpos por `saneTrigger`), `w` com limites, inimigos (até 3,
  seletor de `ENEMIES`), texto da placa (80).
- `check.ts`: aviso "Gatilho com alvo fora da fase" (`target.g` < 0 ou ≥ cenários×20) e "Portão fecha o caminho sem
  gatilho antes dele" (portão cujo alvo fica antes da zona — o herói não chega à zona). Teste em `check.test.ts`.
### oficina-jogo (`src/scenes/GameScene.ts`, novo `src/game/areatrigger.ts`)
- `src/game/areatrigger.ts` (Phaser, como `puzzle.ts`): `class AreaTriggers` com `host` (cena, `level`, jogador 0,
  `spawnEnemy`, `banner(text)`), monta os alvos no `create`:
  - portão: imagem `lock_gate` (já existe) + corpo sólido estático `TILE × w·TILE`; abrir = tween para baixo, some o corpo, `sfx`.
  - ponte: corpo sólido desligado + imagem em contorno a 0,25; ligar = alfa 1, corpo ligado, faíscas.
  - inimigos: no disparo, `spawnEnemy(id válido ou 'goblin', x, feet)` com fumaça (`smokeBurst`).
  - placa: faixa de texto do jogo (mesmo estilo das placas/`popText` grande no alto, 3 s). Texto do criador, sem tradução.
  - `update()`: converte os pés do jogador 0 em `g`/`h` (tiles) e chama `triggerInside`; marca `fired`.
- GameScene: `levelTriggers(def)` no `create` (qualquer fase, mas só a Oficina cria); `update` chama `triggers.update()`;
  rastro do teste (item 4) não muda. Recomeçar a fase cria tudo de novo (rearma).
### oficina-hub
- Nada.

## Textos novos do jogo (PT-BR)
Nenhum obrigatório (o texto da placa é do criador). Editor em PT: "Gatilho de área", "Abre um portão", "Liga uma ponte",
"Solta inimigos", "Mostra uma placa", "Escolher alvo", "Altura do portão", "Comprimento da ponte", "Inimigos", "Texto",
"Gatilho com alvo fora da fase", "Portão fecha o caminho sem gatilho antes dele".

## Testes
- Feito: `src/test/sane.test.ts` (limpeza, limites, recusas, teto 12, ida e volta, mover leva o alvo, paleta só na Oficina),
  `src/editor/bag.test.ts` (`triggerSpots`, `triggerInside`), `src/maker/store.test.ts` (gatilho pede prova).
- Jogo: se houver lógica nova fora do Phaser (ex. pés → tile), módulo puro com teste.
- E2E: fase com gatilho de portão no cenário 1 → portão fechado → andar até a zona → portão abre → vencer.

## Conferir na tela
Editor com as 4 ações e as linhas até o alvo; no jogo, antes/depois de cada ação (1280×720 e 1080×1920).
