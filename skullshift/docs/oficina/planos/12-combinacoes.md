# Item 12 — Combinações

**Objetivo:** peças que levam outra junto: inimigo com asas (voa), inimigo carregando um item que cai ao derrotá-lo e
baú que solta um inimigo ao abrir. Só a Oficina cria; o jogo respeita em qualquer fase (a campanha não tem nenhuma).

## Dados (contrato pronto, `src/editor/combos.ts`, módulo puro)
- **Inimigo**: na própria tupla `screens[s].enemies[i] = [tile, id, asas?, carrega?]` (mover/copiar/bolsa levam junto,
  o adaptador `enemy` já copia o resto da tupla). Formas canônicas (`saneFoe`): `[t,id]`, `[t,id,1]`, `[t,id,0,item]`,
  `[t,id,1,item]`. `asas` = 1; `carrega` = um `ItemId` (`CARRY_ITEMS`, os 11 itens da paleta "Item (história)").
- **Recusas** (o campo sai, o inimigo fica): asas em quem já voa (morcegos, abelhas, `wing*`), bicho de água (tubarões,
  baiacu), quem cava (`burrow`) e os grandes (3+ de vida, trolls, montado). `wingsOk(id)` / `wingsWhy(id)` (motivo para a
  dica: "Já voa", "Bicho de água", "Cava no chão", "Grande demais"). Item desconhecido sai. Teste confere a tabela com `VARIANTS`.
- **Baú**: `Kind` novo `'chest'`, `Editable.chests?: ChestDef[]` (lista da fase, adaptador `obj('chest', ['chests'])`),
  até `CHEST_MAX = 12`. `ChestDef = { screen, tile 0–19, h −2..9, e: id do inimigo, w?: 1 (sai com asas, só se wingsOk) }`.
  `saneChest(s)`: cenário fora da fase / tile não numérico / id malformado recusam o baú. `newChest(variant)`;
  `levelChests(def)` para o jogo. `creatable` só na Oficina. `KIND_NAME.chest` = "Baú com inimigo" já está no editor.
- Mudar combinação **pede nova prova** (muda o jogo; já é assim por `gameplayKey`). Vai no código SKS1 (está no `Editable`).

## Onde muda
### oficina-editor (`src/editor/editor.ts`)
- Painel do inimigo (só Oficina): caixa "Com asas" (desligada com `title` = `wingsWhy(id)` quando não pode) → `setField(id, 2, 1|0)`;
  seletor "Carrega" (Nada + `CARRY_ITEMS` com o nome do item) → `setField(id, 3, item)`; depois de qualquer troca (inclusive
  trocar o tipo do inimigo, também na seleção múltipla da linha ~3185) passar a tupla por `saneFoe`.
- Desenho no mapa: asinhas sobre o inimigo com asas (desenhado ~1,5 tile acima do chão, como no jogo) e o ícone do item carregado.
- Paleta (só Oficina): grupo `Combinações` com "Baú com inimigo" (variante = inimigo, padrão goblin). `KIND_ICON.chest` = 🧰;
  `SYSTEM_KINDS` + `'chest'`. Painel do baú: inimigo (seletor de `ENEMIES`) e "Sai com asas" (mesma regra).
### oficina-jogo (`src/scenes/GameScene.ts`, novo `src/game/combo.ts` se precisar de Phaser à parte)
- Ao criar inimigos da fase: `foeCombo(tupla)`. **Asas**: corpo sem gravidade, paira 1,5 tile acima do chão onde nasceu
  (balanço senoidal de ½ tile, 2 s), anda como a IA manda; asinhas em pixel art (`Px`, nada copiado) seguindo o sprite.
  Primeiro golpe arranca as asas (usar +1 de `armor`; ao gastar, liga a gravidade e some a asa, com penas `smokeBurst`).
- **Carrega**: item pequeno acima da cabeça seguindo o inimigo; ao morrer, `spawnItem(x, item, false)` onde caiu (além do `drops`).
- **Baú**: `levelChests(def)`; imagem `prop_chest` (já existe em `propart.ts`) no pé `h`; abre quando os pés do jogador 0
  ficam a ≤ 48 px na horizontal e ≤ 64 px na vertical: sobe a tampa (tween), fumaça, `spawnEnemy(e ou goblin, x, pés)` com asas
  se `w`. Uma vez por partida (recomeçar rearma, como os gatilhos).
- `spawnEnemy` ganha um parâmetro opcional de asas (gatilho de área continua igual).
### oficina-hub
- Nada.

## Textos novos do jogo (PT-BR)
Nenhum obrigatório. Editor (português, sem tradução): "Com asas", "Carrega", "Nada", "Combinações", "Baú com inimigo",
"Sai com asas", "Já voa", "Bicho de água", "Cava no chão", "Grande demais".

## Testes
- Feito: `src/test/combos.test.ts` (tabela de asas × `VARIANTS`/`CHARS`, formas da tupla, baú nos limites, teto, `saneEditable`,
  baú só na Oficina, mover leva asas/item). Fuzz do `sane.test.ts` passa.
- Jogo: lógica nova fora do Phaser (ex.: altura do voo, perto do baú) em módulo puro com teste.
- E2E: fase com goblin com asas carregando lança e um baú com imp → no jogo o goblin voa, o golpe derruba, a lança cai; encostar no baú solta o imp.

## Conferir na tela
Editor (asas e item no inimigo, baú na paleta e no mapa) e jogo (voo, queda das asas, item caindo, baú abrindo) em 1280×720 e 1080×1920.
