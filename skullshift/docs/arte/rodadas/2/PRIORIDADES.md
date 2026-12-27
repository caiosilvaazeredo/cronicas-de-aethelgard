# Arte · Rodada 2 · Prioridades (arte-coordenador)

Fontes: `achados/arte-val-{personagens,cenario,efeitos,interface,mundos}.md`, `validacao/arte/rodada-2/` (pranchas,
`referencias.png`) e as capturas do coop `validacao/coop/v1/` e `validacao/coop/v1/volta2/`.
Ordem: (quanto aparece no jogo) × (quanto destoa do Tiny Swords) ÷ custo. **Prioridade alta desta rodada: a arte órfã
do modo coop**, que já foi desenhada em `coopart.ts` no estilo certo mas não chega à tela, e o ícone de vidas do HUD do coop.

**Restrição desta rodada (3 equipes ao mesmo tempo).** Nenhum artista toca em:
`src/scenes/GameScene.ts`, `src/game/Fighter.ts`, `src/scenes/OnlineScene.ts`, `src/net/*`, `src/scenes/MakerScene.ts`,
`src/maker/*`, `src/scenes/UIScene.ts`, `src/game/level.ts`. O que depende deles está em "Pedidos a outras equipes" ou
no backlog.

Regras para todos: pixel sem antisserrilhado (`Px`, nada de `Graphics` liso, `arc`, `fillCircle`, degradê), contorno
`0x1d1a2b` (`0x161c2e` quando encosta em sprite original), 3 tons por material, luz de cima à esquerda, **escala de
pixel inteira** (nada de `setScale(0.5)`, `1.2`, `1.6, 1.4`). Manter a chave e o tamanho de exibição das texturas que
já existem. Textura nova: gerar uma vez (`textures.exists`) **no próprio arquivo do dono**. `src/ui/pixelart.ts` é só
do dono de mundos, sempre compatível (os outros só importam `Px`). Mudança de lógica de jogo: nenhuma (só o que se vê).

## Correções da rodada (15)

| ID | Textura(s) / peça | Origem | Dono | Arquivos (exclusivos) | Aceite visual |
|----|-------------------|--------|------|-----------------------|---------------|
| R2-01 | `pico_*` / `bolota_*` nas fases (pele do coop) | Pers. 1 (S2), Pers. 2 | arte-px-efeitos | `src/game/coopscene.ts` | Em `spawnPlayers` (`coopscene.ts:278`): chamar `makeCoopArt(scene)` (idempotente, cobre a entrada pelo online sem tocar na GameScene) e, depois de `spawnPlayer`, `attachCoopSkin(scene, () => f.sprite, COOP_BASES[pi])`, guardando o `off` e chamando no `dispose()` (`:620`). Captura de qualquer fase do coop: Pico de túnica **azul** dentro da aura azul e Bolota de gorro **vermelho**; ao trocar de forma a pele some, ao voltar à base volta. |
| R2-02 | `coop_balloon_p1/p2`, `coop_balloon_pop`, `coop_link` | Pers. 2, EFX2-01, EFX2-09 (S2) | arte-px-efeitos | `src/game/coopscene.ts` | `:855` usa `` `coop_balloon_p${owner + 1}` `` em escala 1, origem (0.5, 0.3), sem tint e sem alpha (apagar `:856`). Apagar o fio vetorial (`:861`, a textura já tem fio) e o anel do `makeCoopFx` (`:862-865`): o cronômetro fica **só** no HUD (R2-08). No estouro tocar `coop_balloon_pop` (3 quadros) antes de destruir; na reanimação tocar `coop_link` em escala 1 entre os dois jogadores. Captura `11-balao-reanimar`: balão de caveira de pixel 36×58 com laço na cor do dono, **um** anel (o do HUD), nenhum esqueleto tingido em meia escala. |
| R2-03 | `coop_formbone`, `coop_trail_p1/p2`, `dust` no passe | EFX2-03, EFX2-14, Pers. 2 | arte-px-efeitos | `src/game/coopscene.ts` | `:843` usa `tex('coop_formbone', 'bone')` em escala 1; girar só em passos de 90° a cada 3 quadros (`:846`); soltar um `coop_trail_p${n}` (3 quadros, sem tint) a cada 3 quadros na posição anterior; poeira da troca de forma em `setScale(1)` (`:872`). Captura `14-passe-pego`: osso de pixel nítido, sem serrilhado de rotação livre, rastro de losangos na cor de quem passou. |
| R2-04 | `guard_arc` no Troll do Vau → `guard_arc_p1/p2` | EFX2-02 (S2), Pers. 7 | arte-px-personagens | `src/game/coopart.ts` (gerar as texturas em `makeCoopArt`, mesmo traço da `makeGuardArc` de `BootScene.ts:630-654`, só leitura), `src/game/coopboss.ts` | Duas texturas já coloridas no tamanho final (≈114×198, pixel 3×): P1 `0x6fb4ff/0x2f86e0/0x1f4f99`, P2 `0xff8a6e/0xe5463a/0x8f2430`, contorno `0x1d1a2b`. Em `coopboss.ts:454` e `:503-508`: `setScale(1)`, sem tint, sem alpha, trocar de textura por `b.target`, profundidade `DEPTH.fighters - 0.5` (na frente do troll, atrás dos jogadores). Captura `coop_boss-arena`/`luta-2`: meia-lua de pixel quadrado e igual ao do troll, na cor do alvo, sem tapar o jogador. |
| R2-05 | avisos do troll (`troll_warn`, setas, sombra da pedra) e `coop_target` | EFX2-04, Pers. 2 | arte-px-personagens | `src/game/coopboss.ts` | Pancada: `tileSprite` de `troll_warn` (`Px(16,6)` 3×, listras diagonais `0xff4a3a/0x8f2430`, contorno em cima) com a largura de `TROLL.slamReach`, força em 3 quadros (rala/média/cheia), não por alpha (`:516`). Investida: 3 setas de pixel `»` `0xffb03a`/sombra `0xb06a1e` piscando no chão no lugar da faixa de 900 px (`:518`). Sombra da pedra: elipse `Px` em degrau, 3 tamanhos (`:551`). `coop_target` em escala 1 sobre a cabeça do jogador-alvo. Captura da luta: nenhum retângulo liso translúcido. |
| R2-06 | recolores escuros de reis e chefes | Pers. 3 (S2) | arte-px-personagens | `src/game/sheets.ts` (só as paletas `SPIDER_QUEEN_PALETTE` `:108-116`, `BAT_KING_PALETTE` `:130-138`), `src/game/sharkart.ts:8`, `src/game/kingsart.ts:23` | Valores do achado Pers. 3 (regra da R1-06: tom mais escuro do corpo ≥ 25 de luminância acima do contorno, nunca abaixo de `#2e2a3e`; apagar `0x161c2e: 0x0a0608`). Prancha/capturas: Aranha-Rainha, Rei Morcego, Rei Tubarão e Rei da Tocha com silhueta e volumes legíveis, não massas chapadas. |
| R2-07 | vidas da dupla no HUD do coop (`coop_bones`) | Interface 1 (S2), Pers. 2 | arte-px-interface | `src/ui/coophud.ts` | Trocar `drawBones` (`:144-169`, chamado em `:97`) por uma `image`: textura `coop_bones` `Px(15,15)` `toTexture(…,3)` (45 px) e `coop_bones_p` em escala 4 para retrato (spec do achado Interface 1: dois ossos em X, 3 tons, nó azul/vermelho, `outline(0x1d1a2b)`); se a textura não existir, cair no `coop_lives` de `coopart.ts` em escala inteira. Plaqueta sem o traço creme alpha 0,7 (`:103`). Captura `06-coop1-inicio` e `cel-em-pe-fase`: dois ossos cruzados de pixel nítidos no centro do HUD, nenhuma mancha cinza. |
| R2-08 | anel de reanimar/tempo do balão | Interface 3, EFX2-01 | arte-px-interface | `src/ui/coophud.ts` | `updateBalloons` (`:223-231`): o anel de tempo vira 24 quadradinhos de 6×6 com contorno `INK` (acesos na cor do dono até `t`, apagados `0x445566`), o reanimar 16 de 8×8 `0xffe066`/sombra `0xd8a530` por dentro; disco sólido `0x10223a` no lugar do `strokeCircle` alpha 0,55; piscar trocando cor, não alpha. Captura do balão: um único anel em degraus de pixel (R2-02 tira o outro). |
| R2-09 | telas do coop: glifos e escala dos bichos | Interface 4, Pers. 5 | arte-px-interface | `src/scenes/CoopScene.ts` | `drawNode` (`:488-492`): `🔒`/`✔`/`☠` viram `image` de `icon_lock` (9×10), `icon_check` (9×8) em `Px` escala 3 gerados neste arquivo e `sym_skull` no chefe; idem `:535` (tirar o `✔` do texto). Escalas inteiras e iguais para a dupla: `:352` 2× nos dois cartões, `:432` 1× no mapa (2× em retrato), `:723` `P ? 2 : 1`, `:597-602` um `sc` só pelo maior `head`. Capturas `pc-dupla`, `pc-mapa`, `coop-final-fim`: pixel de Pico e Bolota do mesmo tamanho, nenhum emoji do sistema. |
| R2-10 | `block_red/blue(_off)`, `switch_red/blue` | Cenário 1 (S2) | arte-px-mundos | `src/ui/pixelart.ts` (`makePuzzleArt` `:1302-1336`) | Mesmo 64×64. Pedra 3 tons `0x9aa6b0/0x6e7a88/0x4a5260` com contorno e gema central (vermelha `0xff8a7a/0xe04848/0x8a2034`, azul `0x8fd9ff/0x2f86e0/0x1c4f8a`); `_off` = pedra inteira com tons × 0,6 e gema apagada `0x3a3a48`, sem tracejado. Capturas `coop_1-c2`, `coop_2-c1`, `coop_3-c2`: escada apagada lê como bloco de pedra desligado, não como moldura de seleção. |
| R2-11 | `plate_up/down`, `gate` (+ `gate_top` opcional) | Cenário 3 (S2), Cenário 10 | arte-px-mundos | `src/ui/pixelart.ts` (`:1338-1360`) | Placa 56×16: moldura de pedra 3 tons com contorno em toda a largura e botão de latão `0xffe066/0xd8a530/0x8a6a1a` com losango; `plate_down` afunda 2 px. Portão 64×64: barras 3 tons (`0x9aa3b5` luz), sem travessas repetidas no tile do corpo (no máximo 1). Se criar `gate_top`, só gerar a textura: quem usa é `puzzle.ts` (dono cenário, R2-13). Captura `coop_1-c4`: placa lê como "pedra com botão", portão sem faixas duplas a cada 64 px. |
| R2-12 | catálogo: `coop_*`, escadas e fundos sob demanda | Cenário 13, EFX (obs.), Mundos (lacuna), Pers. 2 | arte-px-mundos | `scripts/arte/catalogo.cjs` | Antes de listar as texturas: `import('/src/game/coopart.ts')` → `makeCoopArt(cena)` (exportar as 19 de `COOP_TEXTURES`); gerar `ladder_*`/`ladder_top_*` para cada paleta de `secrets.ts`; forçar os lazy de `BootScene.ts:192-203` (`volcano_bg`, `cave_bg`, `sky_high`, `haunt_bg`) via `lazytex` (`prepareLazy`/`installLazy`) ou visitando uma fase de cada tema; `makeComboArt` (`combo_wing`), `chest_base/lid`. Classificar `coop_*` por família (balão/passe/elo/alvo → efeitos; `coop_mark_*`/`coop_lives` → interface; `pico_*`/`bolota_*` → personagens; `coop_vision` → mundos; `coop_cocoon_bolota` → cenário), `lock_gate`/`key_item`/`cloud_plank` → cenário, UUID e `sym_*` → interface. Aceite: `catalogo.json` da rodada 3 com 0 erros e contendo todas essas chaves; pranchas mostram as peças do coop. |
| R2-13 | cadeado da porta → `lock_item` | Cenário 8 | arte-px-cenario | `src/game/puzzle.ts` (`:157-164`; gerar a textura aqui) | `Px(14,16)` `s=2`: alça `0xc4beca/0x8a8494`, corpo `0xffe066/0xd8a530/0x8a6a1a`, fechadura e contorno INK, família da `key_item`; manter posição e tween. Se mundos criar `gate_top` (R2-11), empilhar aqui (`:181-189`). Captura `coop_1-c4-chave`: cadeado de pixel ao lado da chave de pixel. |
| R2-14 | escada da mina (`ladder_mine`) | Cenário 4 | arte-px-cenario | `src/game/secrets.ts` (`:57-70`) | Paleta `mine`: madeira `0xa8743f/0x8a5a35/0x5a3a22/0x3a2416`, corda `0xd9c48e/0x9c8758`, sem cipó (vine = corda); `tiles_mine: 'mine'`. Captura `coop_1-c2-entrada`: escada de madeira marrom combinando com as vigas, não grade de ferro azul. |
| R2-15 | fios da ponte de teia e do casulo | Cenário 2 (S2) | arte-px-cenario | `src/game/sea.ts` (`:132-140` e `:153-160`) | Fios na família da `web_plank`: `tileSprite` de fio em `Px` (2×8, `s=2`, `0xd6e6ea/0x9fbcc4`, contorno `0x2a3a44`, alpha 0,75) ou, se inclinado, `lineStyle(2, 0x9fbcc4, 0.7)` sobre `lineStyle(4, 0x2a3a44, 0.6)` e só 2 fios por ponte. Captura `webbridge` e `coop_2` c4: fios não são mais o elemento mais claro da caverna. |

## Divisão por dono (arquivos exclusivos)

- **arte-px-efeitos:** R2-01, R2-02, R2-03 · `src/game/coopscene.ts`
- **arte-px-personagens:** R2-04, R2-05, R2-06 · `src/game/coopart.ts`, `src/game/coopboss.ts`, `src/game/sheets.ts`
  (só paletas), `src/game/sharkart.ts`, `src/game/kingsart.ts`
- **arte-px-interface:** R2-07, R2-08, R2-09 · `src/ui/coophud.ts`, `src/scenes/CoopScene.ts`
- **arte-px-mundos:** R2-10, R2-11, R2-12 · `src/ui/pixelart.ts`, `scripts/arte/catalogo.cjs`
- **arte-px-cenario:** R2-13, R2-14, R2-15 · `src/game/puzzle.ts`, `src/game/secrets.ts`, `src/game/sea.ts`

Contratos entre donos (ninguém edita o arquivo do outro):
- `coopart.ts` é de **personagens**. Efeitos e interface só importam (`makeCoopArt`, `attachCoopSkin`, `COOP_BASES`,
  `PLAYER_TONES`, `COOP_TEXTURES`). Se faltar algo exportado, peça no relatório; não edite.
- O cronômetro do balão é **um só**: efeitos apaga o de `coopscene.ts` (R2-02), interface refaz o de `coophud.ts` (R2-08).
- `gate_top` (se existir) é gerado por mundos em `pixelart.ts` e usado por cenário em `puzzle.ts` com fallback para `gate`.
- Mundos não muda chave nem tamanho de nenhuma textura de `pixelart.ts`.

## Pedidos a outras equipes (arquivos proibidos para a arte)

| Arquivo · linha | Mudança pedida | Por quê |
|---|---|---|
| `src/game/Fighter.ts:1003-1018` (`buildMarkers`) | Quando `scene.textures.exists('coop_mark_p1')`, usar `image('coop_mark_p{n}')` em escala 1 no lugar da etiqueta `fillRoundedRect`+`fillTriangle`+texto (`makeCoopArt` precisa ter rodado; fora do coop chamar `makeCoopArt` ou manter a etiqueta). Manter a elipse dos pés por ora. | Pers. 6, EFX2-05: vetor liso ao lado da versão de pixel não usada. |
| `src/game/Fighter.ts:573` | `dust` da esquiva: `setScale(1.2)` → `setScale(1)`. | EFX2-14. |
| `src/scenes/GameScene.ts:2782` (`addHanger`) | `web_px`: `.setTint(0xd6e6ea).setAlpha(0.85)`. | Cenário 9: teia branca pura no teto. |
| `src/scenes/GameScene.ts:4283-4300` (`updateAccessories`) e `src/game/variants.ts:205-213` | Mínimo: `gnoll.horns` → `[-4, 84]` e esconder acessório nos quadros de `attack`. Ideal: carimbar o acessório na folha (rodada 3, com personagens). | Pers. 4: capacete na boca do Brutamontes. |
| `src/scenes/UIScene.ts:1084` | Fonte do "x ∞": `"Arial Black"` → `FONT` com o `stroke` do contador de ouro. | Interface 2. A textura `life_skull` fica para a rodada 3 (dono interface, quando o arquivo liberar). |
| `src/game/level.ts:4715-4750` (`enchantedCloud`) | Avisar quando liberar: a arte do chão de nuvem (Mundos M1, S2) vai trocar o `Graphics` por peças `Px`. | Bloqueado nesta rodada. |

## Backlog (rodada 3+)

Bloqueados por arquivo proibido: Mundos M1 chão de nuvem e M3 caverna/mina (`level.ts`), Cenário 5 X dos tablados e 7
troncos (`level.ts`), M2 céus (`BootScene.makeSky` + névoa em `level.ts`), M7 lua (`GameScene.ts`), Interface 2 vida
`life_skull` e 11 corações (`UIScene.ts`), EFX2-05 anel dos pés e `smokeBurst` (`Fighter.ts`, `GameScene.ts`), EFX2-12
meia-lua do contra-ataque e `spark_sm` (`GameScene.ts`), Pers. 6 anel dos pés `Px`.

Demais, por ordem:
1. Pers. 8 Troll em `setScale(1)` com folha original (mexe na caixa `TROLL` e em `lazytex`; precisa da equipe de coop) · Minotauro.
2. Mundos M4 mapa do coop como ilha (`CoopScene.ts`, grande) · `coop_vision` no tile `[3,14]` da `coop_3` em S=2 (`coopLevels.ts` + quem monta a fase).
3. Mundos M5 `backdrop()` em `Px` + `sky_night` (`src/ui/backdrop.ts`) · Cenário 12 `cocoon` (`pixelart.ts`).
4. EFX2-06 `streak`/`leaf`, EFX2-07 `web_ball`, EFX2-08 cuspes em 3×, EFX2-13 confete / remover `boom`.
5. Interface 5 RESERVA/disco (`Hud.ts`), 6–8 Empório (`shopart.ts`, `ShopScene.ts`), 9 vela/farol e Mundos M11 (`MapScene.ts`).
6. Mundos M6 `ember_isle`, M8 estratos do vulcão, M9 mapa-múndi, M10 pixel 3× (`mine_brace`, `mine_lamp`, `haunt_bg` primeiro).
7. Pers. 9 elites, 10 nado do tubarão, 11 Mercador, 12 aliados/coroa, 13 retrato do aldeão, 14 `INK_CHAR` único, 15 agachar.
8. Cenário 6 barril/baú/trono, 11 vela do navio · EFX2-10 `light_px`, EFX2-11 `vsmoke` · Interface 10, 12–15 · Mundos M12, M13.

Nota para a verificação: as capturas de `validacao/qualidade/rodada-2/` são de antes da rodada 1; a rodada 3 deve
recapturar as fases do coop (`coop_1..3`, `coop_boss`) e as telas `pc-dupla`/`pc-mapa` depois destas correções.
