# Arte · Rodada 3 · Prioridades (arte-coordenador)

Fontes: `achados/arte-val-{personagens,cenario,efeitos,interface,mundos}.md`, `validacao/arte/rodada-3/` (catálogo do
HEAD `0091dcb`, pranchas, `referencias.png`) e as capturas citadas nos achados (`validacao/qualidade/rodada-3/`,
`validacao/coop/v1/volta3/`, `validacao/arte/rodada-2-depois/`).
Ordem: (quanto aparece no jogo) × (quanto destoa do Tiny Swords) ÷ custo. **Foco desta rodada:** o que fica na tela o
tempo todo (etiqueta e anel do jogador, HUD, chão de nuvem, bloco desligado) e o que ficou travado na R2 por
`level.ts`/`UIScene.ts`, que agora estão livres.

**Restrição desta rodada (coop v1.2 e qualidade R4 ao mesmo tempo).** Nenhum artista edita:
`src/game/coopboss.ts`, `src/game/coopLevels.ts`, `src/game/coopbalance.ts`, `src/scenes/OnlineScene.ts`,
`src/ui/coophud.ts`, `src/net/*`. **`src/game/Fighter.ts` e `src/scenes/GameScene.ts` também não são editados agora**:
os trechos de arte que dependem deles estão em "Trechos para Fighter.ts e GameScene.ts" com as linhas exatas, e só
entram quando o coordenador geral decidir a ordem com a qualidade R4. Quem aplica: `arte-px-personagens` (Fighter.ts)
e `arte-px-efeitos` (GameScene.ts).

Regras para todos (iguais à R2): pixel sem antisserrilhado (`Px`; nada de `Graphics` liso, `arc`, `fillCircle`,
`ellipse`, degradê), contorno `0x1d1a2b` (`0x161c2e` quando encosta em sprite original), 3 tons por material, luz de
cima à esquerda, **escala de pixel inteira**. Manter a chave e o tamanho de exibição das texturas que já existem
(exceto onde a tabela diz). Textura nova: gerar uma vez (`textures.exists`) **no próprio arquivo do dono**.
`src/ui/pixelart.ts` é só do dono de mundos, sempre compatível. `src/game/coopart.ts` é de personagens: não mudar
chave nem tamanho de `guard_arc_p*`, `troll_*` e `coop_target` (usados por `coopboss.ts`, travado). Nenhuma mudança de
lógica de jogo.

## Correções da rodada (15)

| ID | Textura(s) / peça | Origem | Dono | Arquivos (exclusivos) | Aceite visual |
|----|-------------------|--------|------|-----------------------|---------------|
| R3-01 | `block_blue_off`, `block_red_off` | Cenário 1 (S2) | arte-px-mundos (textura) · arte-px-cenario (uso) | `src/ui/pixelart.ts` (`makePuzzleArt`, `block` `:1314-1347`) · `src/game/puzzle.ts` (`:513`) | Textura `_off` (mesmo 64×64): só um "molde": moldura de pedra fina (tons ×0,6) e o engaste do losango na cor escura da gema (`0x1c4f8a` azul, `0x8a2034` vermelho), **miolo transparente**, sem a gema `0x3a3a48`. Em `puzzle.ts:513`, além do `setTexture`, `b.img.setAlpha(on ? 1 : 0.45)`. Captura `coop_1-c2-entrada`: os blocos desligados leem como contorno colorido vazado, nunca como escada de pedra sólida; dá para dizer de que cor é cada um. |
| R3-02 | `web_px` (teia do teto) | Cenário 2 (S2), backlog R2 | arte-px-efeitos | `src/scenes/BootScene.ts` (`makePixelWebs` `:566-621`) | Resolver na textura, sem tocar no uso (`GameScene.ts:2892`): fio em 2 tons `0xd6e6ea`/`0x9fbcc4`, contorno `0x2a3a44` no lugar do INK, orvalho `0xd6e6ea` com 1 px branco; mesmo 112×84. Captura `webbridge`/`queen`/`coop_1` c3: a teia do teto fica na família turquesa das teias de fundo e deixa de ser o ponto mais claro da caverna. |
| R3-03 | etiqueta "P1/P2" e anel dos pés (texturas) | Interface 1, Pers. 1, EFX3-01 (S3, o mais visto) | arte-px-personagens | `src/game/coopart.ts` (nova `export function makeMarkerArt(scene)`, idempotente, também chamada dentro de `makeCoopArt`) | Gera: `ring_p1`/`ring_p2` em `Px(20,6)` escala 3 (60×18): elipse em degraus, aro de 1 px na cor do jogador (`PLAYER_TONES[i][1]`), 1 px de sombra `PLAYER_TONES[i][2]` embaixo, contorno `0x1d1a2b`, miolo vazio (ou 1 só nível de alpha 0,25); `tag_p1`/`tag_p2` em `Px` escala 2 para nomes longos (placa na cor do jogador, luz na linha de cima, sombra na de baixo, rabicho de 3 px em degraus, contorno). `coop_mark_p1/p2` ficam como estão. Ligar no jogo depende do trecho F-1 (Fighter.ts) e G-1 (GameScene.ts). Aceite após F-1: em `p_vila`, `gnollking`, `coop2-c2-lagarto`: escudo de pixel "P1"/"P2" sobre a cabeça e anel de pixel nos pés, nenhuma pílula ou elipse lisa. |
| R3-04 | chão de nuvem jogável (`enchantedCloud`) | Mundos M1 (S2), backlog R1/R2 | arte-px-mundos | `src/game/level.ts` (`enchantedCloud` `:4721-4750`) | Trocar o `Graphics` (`:4738-4745`) por 3 peças `Px` S=2 geradas no próprio `level.ts` (ponta esquerda, meio repetível de 32 px de arte, ponta direita), como `fplank_0..3`: pufes `Px.disc` r 5–7 alternados, 4 tons (`light`/`base`/`shade`/`deep`), base recortada em pufes irregulares, arco de 3 px `shade` sob cada pufe no lugar das bolinhas, contorno `0x1d1a2b`. Paletas do achado M1 (lilás e brasa = a do `cloud_plank`). Mesma caixa de colisão. Capturas `wingsgate/c1`, `emberclouds/c1`: chão de nuvem com o mesmo pixel e degrau do `cloud_plank`, sem estampa de bolinha. |
| R3-05 | `vsmoke_0/1/2` (fumaça do vulcão) | Cenário 3, EFX3-06 (S3, ocupa o céu) | arte-px-mundos | `src/ui/pixelart.ts` (`makeSmoke` `:425-446`) · `src/game/level.ts` (partículas `:4080-4103`) | Mesmas chaves e tamanhos de exibição. Fumaça clara e sem contorno de pedra: corpo `0xc9c1c4`, luz `0xece6e4`, sombra `0x9a8e94` só no degrau de baixo à direita, borda `0x7e6e74` no lugar do quase-preto (ou nenhuma). Nas partículas, alpha de 0,9 a 0 ao subir. Captura `volcano/c2-c3`: colunas de fumaça que se desfazem, não pilhas de seixos. |
| R3-06 | X dos tablados (`fplank_brace`) | Cenário 4 (S3, R2-5) | arte-px-mundos | `src/ui/pixelart.ts` (gerar `fplank_brace`, nova chave) · `src/game/level.ts` (`:3754-3755`) | Diagonal em degraus `Px` s=2, 2 tons `0xa8743f`/`0x7a4a26` com contorno INK; o X são 2 imagens espelhadas em escala inteira no lugar das `lineBetween`. Os cabos do navio (`:3690-3691`) ficam no backlog. Captura `volcano/c2`, `windmill/c1`: X de madeira com o mesmo pixel do `fplank_post`. |
| R3-07 | catálogo: UUID e famílias | Interface 15, Cenário 14 | arte-px-mundos | `scripts/arte/catalogo.cjs` | Ignorar chaves UUID (o catálogo R3 ainda tem 18, ex. `0421721c-…`) e classificar `aura`, `light_px`, `film_grain`, `iris_skull`, `boom`, `streak`, `troll_warn`, `troll_shadow`, `troll_dead`, `dn_disc`, `dn_ring`, `dn_floor`, `gift_ring`, `vsmoke_*` como efeitos; incluir `ring_p*`, `tag_p*`, `life_skull*`, `hud_*`, `*_avatar` do coop. Aceite: catálogo R4 com 0 erros, 0 UUID e as chaves novas desta rodada nas pranchas certas. |
| R3-08 | retrato de Pico/Bolota no HUD | Pers. 2 (S3, novo) | arte-px-personagens (textura) · arte-px-interface (uso) | `src/game/coopart.ts` (`makeCoopSkins` `:86`) · `src/game/Hud.ts` (`:69-70`, `:170-171`) | Personagens gera `bolota_avatar` (recolor de `gnome_avatar` com `BOLOTA_PALETTE`) e `pico_avatar` (de `goblin_avatar`, `PICO_PALETTE`), 256×256, placa e contorno intactos. Interface: no Hud, usar `${base}_avatar` quando existir e o jogador estiver na forma-base do coop; senão o de hoje. Captura `coop2-c2-passe-no-ar`: retrato da Bolota de gorro vermelho, igual à fase. |
| R3-09 | disco do avatar, pontos do topo, caixa RESERVA | Interface 3 (S3, toda fase) | arte-px-interface | `src/game/Hud.ts` (`:63-68`, `:89-97`, `:118-127`) | Texturas geradas no próprio `Hud.ts`: `hud_disc_p{n}` `Px(38,38)` escala 4 (variante escala 3 no celular) em 3 tons de `PLAYER_TONES` com contorno, pulsar trocando para o tom claro (sem alpha); `hud_dot`/`hud_dot_on` `Px(6,6)` escala 3 (o do meio `Px(8,8)`); `hud_reserve` `Px(18,18)` escala 4, madeira `0xc89858`/`0x9a6a36`/`0x5a3a1c`, fundo `0x3a2412` sólido, pregos. Capturas `p_vila/c1` e coop: nenhum `circle`/`fillRoundedRect` liso no HUD. |
| R3-10 | vidas da história (`life_skull`) e "x ∞" | Interface 2 (S3, backlog R2) | arte-px-interface | `src/scenes/UIScene.ts` (`setLives` `:1088-1100`) | `life_skull` `Px(11,10)` escala 3 (crânio `0xeee3c8`, sombra `0xc8b898`, luz 1 px, olhos INK, contorno) e `life_skull_off` (`0x5f6872`/`0x445566`, sem alpha), gerados no `UIScene.ts`, no lugar de `skull_avatar` a 0,14. "x ∞" em `FONT` com `stroke '#10223a'` 6 (`:1095`). Captura `p_vila/c1`: caveiras de vida legíveis no céu verde-água, fonte igual à do ouro. Se sobrar tempo, mesmo arquivo: corações `heart_on/off/crack` `Px(9,8)` escala 3 (`:1150-1162`, Interface 11). |
| R3-11 | mapa do coop: nós, trilha e caveira do chefe | Interface 5, Mundos M7 (opção barata) | arte-px-interface | `src/scenes/CoopScene.ts` (`:441`, `:505-518`) | Nó assado em `Px` S=2 no próprio arquivo (disco em degrau, luz no quarto de cima à esquerda, sombra embaixo, anel `0xd8a530`/`0xffe066`); trilha de quadradinhos 8×8 creme com contorno INK de 2 px (como `MapScene.ts:629-630`); caveira do chefe em `setScale(2)` paisagem / 3 em pé (`:512`). Captura `online-fim-paisagem-10-mapa`: nenhum `fillCircle` liso; o nó do Troll é o mais forte do mapa. |
| R3-12 | escudo e medidor do grito no voo | EFX3-02 (S3) | arte-px-efeitos | `src/game/shmup.ts` (`:614-615`, `:645`, `:653-654`) | Medidor: 12 gomos `Px(4,4)` escala 3 em volta do morcego (aceso `0xffe066` com luz `0xfff7dc`, apagado `0x10223a`, contorno). Escudo: disco `Px` escala 3 de borda dupla `0xbfe9ff`/`0x7fb8ff`, brilho em cima à esquerda, contorno, miolo vazio. Anéis do grito: 3 quadros pré-desenhados. Captura `stormflight/c2`: nenhum aro liso de 170 px. |
| R3-13 | `streak` e `leaf` | EFX3-04 (S3) | arte-px-efeitos | `src/scenes/BootScene.ts` (`:385-397`) | `streak` `Px(30,1)` escala 3 com 3 degraus de alpha (0,3/0,6/0,95) e ponta branca; `streak_sm` `Px(14,1)`. `leaf` `Px(5,3)` escala 2, `0x7ccf4f`/`0x3f9a46` com nervura `0xd8f08a`. Mantém as chaves; os usos com `scaleX` fracionário ficam para o backlog (estão em `level.ts` e `GameScene.ts`). Prancha de efeitos: `streak` com ≤ 4 níveis de alpha, `leaf` com 3 cores e nenhum borrão. |
| R3-14 | `coral` | Cenário 7 (S3) | arte-px-cenario | `src/game/seaart.ts` (`:72-83`) | Grade 30×24 com `toTexture(…, 2)` (mesmo 60×48): galhos de 2 px em 3 tons (`0xff9a6a`/`0xe05a3a`/`0xa03a2a`), pontas `0xfff7dc`, base de rocha 3 tons, contorno só por fora. Prancha `cenario-1` e `reef`: galhos legíveis, sem xadrez preto e laranja. |
| R3-15 | `prop_snag_burnt`, `prop_snag_swamp` | Cenário 5 (S3, R1-10/R2-7) | arte-px-cenario | `src/game/propart.ts` (`snag` `:34-65`) | Mesmas chaves e 90×132: tronco em 3 tons com luz à esquerda, galhos tortos de 2–3 px que afinam (sem palitos 2×2), raízes; brasa `0xff8a3a` em 3–4 pontos no queimado, musgo `0x8a9a7a` no do pântano. Captura `volcano/c2`: tronco morto com o volume das árvores do pacote, não um garrancho preto. |

## Divisão por dono (arquivos exclusivos)

- **arte-px-personagens:** R3-03, R3-08 (textura) · `src/game/coopart.ts` · aplica F-1 a F-2 em `src/game/Fighter.ts`
  **só quando liberado**.
- **arte-px-cenario:** R3-01 (uso), R3-14, R3-15 · `src/game/puzzle.ts`, `src/game/seaart.ts`, `src/game/propart.ts`
- **arte-px-efeitos:** R3-02, R3-12, R3-13 · `src/scenes/BootScene.ts`, `src/game/shmup.ts` · aplica G-1 a G-3 em
  `src/scenes/GameScene.ts` **só quando liberado**.
- **arte-px-interface:** R3-08 (uso), R3-09, R3-10, R3-11 · `src/game/Hud.ts`, `src/scenes/UIScene.ts`,
  `src/scenes/CoopScene.ts`
- **arte-px-mundos:** R3-01 (textura), R3-04, R3-05, R3-06, R3-07 · `src/ui/pixelart.ts`, `src/game/level.ts`,
  `scripts/arte/catalogo.cjs`

Contratos entre donos (ninguém edita o arquivo do outro):
- R3-01: mundos muda só a textura `_off` (mesma chave, 64×64); cenário só o `setAlpha` em `puzzle.ts:513`.
- R3-03/R3-08: personagens exporta `makeMarkerArt` e gera `ring_p*`, `tag_p*`, `pico_avatar`, `bolota_avatar`;
  interface só lê `bolota_avatar`/`pico_avatar` com `textures.exists` (fallback no avatar de hoje).
- R3-07: mundos inclui no catálogo as chaves novas dos outros donos (lista acima); quem criar outra chave avisa no relatório.
- `CoopScene.ts` (tela do mapa/dupla, de interface) não é `coopscene.ts` (fase, sem dono nesta rodada).

## Trechos para Fighter.ts e GameScene.ts (aguardando ordem com a qualidade R4)

Linhas do HEAD `0091dcb`. São só troca de textura/escala: nenhuma lógica muda.

| Trecho | Quem aplica | Arquivo · linhas | Mudança |
|---|---|---|---|
| F-1 (R3-03) | arte-px-personagens | `src/game/Fighter.ts:1003-1019` (`buildMarkers`) | Chamar `makeMarkerArt(s)` (import de `coopart.ts`), achar `n` pela cor (`PLAYER_TINT`/`PLAYER_TONES`). `:1006`: pulsar a aura de 1 a 0,7 (não 0,55). `:1007`: `this.ring = s.add.image(0, 0, \`ring_p${n}\`)` no lugar da `ellipse(58,16)` (mesma profundidade; o tipo do campo `ring` muda para `Image`). `:1009-1018`: se `text` for `P1`/`P2`, `image('coop_mark_p' + n)` em escala 1; senão `image('tag_p' + n)` + o texto em `FONT` com `stroke '#10223a'` 4. Posição em `:1064-1070` sem mudança. |
| F-2 (poeira) | arte-px-personagens | `src/game/Fighter.ts:573` e `:628` | `dust`: `setScale(1.2)` → `setScale(1)` e `setScale(0.8)` → `setScale(1)` (EFX3-07). |
| G-1 (R3-03) | arte-px-efeitos | `src/scenes/GameScene.ts:5010` | Anel do "fantasma" da repetição: `this.add.image(0, 0, \`ring_p${i + 1}\`).setDepth(DEPTH.fighters - 1)` no lugar da `ellipse(58,16)`. |
| G-2 (poeira) | arte-px-efeitos | `src/scenes/GameScene.ts:958`, `:1145`, `:2120`, `:2297`, `:3692-3693` → escala 1; `:2455` (1,6) e `:4241` (1,8) → 2 | Escala inteira no 4º argumento de `this.fx('dust', …)` (EFX3-07). |
| G-3 (acessórios) | arte-px-efeitos | `src/scenes/GameScene.ts:4426` (`updateAccessories`) | Paliativo do Pers. 3 (S2): esconder o acessório quando `e.f.sprite.anims.currentAnim?.key` contém `attack`. A outra metade (`gnoll.horns` `[8, 62]` → `[-4, 84]` em `src/game/variants.ts:209`) está no backlog porque `variants.ts` ficou sem dono nesta rodada; se a ordem da R4 permitir, personagens a faz junto com F-1. |

`GameScene.ts:2892` (`web_px`) **não** precisa mudar: R3-02 resolve na textura.

## Backlog (rodada 4+)

Bloqueados por arquivo travado: Interface 7 `coop_bones` ")(" (`coophud.ts`), Interface 14 sala online
(`OnlineScene.ts`), Pers. 5 Troll em escala 1 e meia-lua 1× (`coopboss.ts`), EFX3-01 anéis do `smokeBurst` e ondas
(`GameScene.ts:5157`, `:3582`, `:4238`, `:2533`, `:2745`), EFX3-08 meia-lua do contra-ataque e `spark_sm`
(`GameScene.ts:1538-1563`, `:5163`), Mundos M6 lua no voo (`GameScene.ts:3815`).

Demais, por ordem:
1. Pers. 3 completo (carimbar acessório na folha, `variants.ts` + apagar `updateAccessories`) · Pers. 4 elites em escala 1 · EFX3-05 `fire_ball`/`poison_ball` sem contorno (`variants.ts`).
2. Mundos M3 caverna/mina em `Px` (`BootScene.ts` + `level.ts:4250-4271`) · M2 céus em faixas e `sky_ember`.
3. Cenário 6 `cocoon`/`coop_cocoon_bolota` · EFX3-03 / Cenário 11 `web_ball`, `orb`, `cannonball` a 2× (`pixelart.ts`, `seaart.ts`).
4. Cenário 8 barril/baú/trono · 9 pás do moinho · 10 vela do navio · 13 bandeira e cesto · 12 folhas da escada (`leaves: false`, `pixelart.ts` + `secrets.ts`).
5. Interface 4 Loadout (🔒/✔ e ícones) · 6 e 8 Empório (luz `shop_glow`, pixel 3× em parede/lousa) · 12 cartões · 9/M12 vela e farol do mapa · 10 anel do mapa-múndi · 13/M13 `map_mansion` · 11 corações (se não couber em R3-10).
6. Mundos M4 vulcão côncavo · M5 `ember_isle` · M8 peças a 3× (`mine_brace`, `mine_lamp`, `haunt_bg` primeiro) · M9 `backdrop()` · M10 mapa-múndi · M11 `tiles_mine` · M14 `cloud_05_front`.
7. EFX3-09 `light_px` · EFX3-10 confete / `boom` · `streak` sem `scaleX` nos usos.
8. Pers. 6 aliados da luta final · 7 `queen_crown` · 8 `combo_wing` · 9 nado do tubarão · 10 Mercador · 11 retrato do aldeão · 12 agachados · 13 `INK_CHAR` único.

Observações para a qualidade (não são arte): EFX3-02 viu um segundo "P1" com aura e anel parado na nuvem enquanto o P1
voa no morcego (`stormflight/c2.jpg`); Interface viu dois balões de fala sobrepostos no coop online e a placa de dica
atrás do P1. Pedido de capturas para a R4: coop depois das correções (balão, passe, elo, avisos do troll), casarão e a
visão da `coop_3`.
