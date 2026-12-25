# Arte · Rodada 1 · Prioridades (arte-coordenador)

Fontes: `achados/arte-val-{personagens,cenario,efeitos,interface,mundos}.md`, pranchas de
`validacao/arte/rodada-1/pranchas/` e `referencias.png`.
Ordem: (quanto aparece no jogo) × (quanto destoa do Tiny Swords) ÷ custo.

**Restrição desta rodada:** há uma rodada de qualidade em paralelo mexendo em `GameScene.ts`, `shmup.ts`,
`sharkking.ts`, `boss.ts`, `music.ts`, `Fighter.ts`, `SettingsScene.ts` e `lore.ts`. **Nenhum artista toca nesses
arquivos.** Correções que dependem deles foram para o backlog ou limitadas à textura.

Regras para todos: pixel sem antisserrilhado (`Px`, sem `createRadialGradient`/`Graphics` suave), contorno escuro,
3 a 4 tons por material, luz de cima à esquerda. Manter o nome e o tamanho de exibição das texturas (quem usa não
pode precisar mudar). `src/ui/pixelart.ts` é só do dono de mundos, sempre compatível.

## Correções da rodada (15)

| ID | Textura(s) | Origem | Dono | Arquivos (exclusivos) | Aceite visual |
|----|-----------|--------|------|-----------------------|---------------|
| R1-01 | `puff` (fumaça de `smokeBurst`) | EFX-01 (S2, 14 usos) | arte-px-efeitos | `src/scenes/BootScene.ts` (`makePuff`) | Fumaça em pufes de pixel (2–3 tons claros neutros, sem degradê), aceita o tint; captura de inimigo derrotado mostra fumaça pixelada que não cobre a luta inteira. |
| R1-02 | `guard_arc` | EFX-03 (S2) | arte-px-efeitos | `src/scenes/BootScene.ts` (`makeGuardArc`) | Meia-lua em degraus de pixel, 3 tons de azul, contorno escuro, sem degradê; mesmo tamanho 72×140. |
| R1-03 | `spark`, `star` | EFX-04, EFX-06 | arte-px-efeitos | `src/scenes/BootScene.ts` | Faísca = losango/cruz de pixel com miolo claro (borda dura); estrela de 5 pontas em 2 tons com contorno. Nada de borda borrada. |
| R1-04 | `aura`, `bubble` | EFX-05, EFX-10 | arte-px-efeitos | `src/scenes/BootScene.ts`, `src/game/secretfx.ts` (`secret_orb`) | Brilhos em 2–3 anéis sólidos de pixel (alpha por anel, não por pixel); bolha = anel de pixel com brilho de 2 px, legível na escala 0,12. |
| R1-05 | `goblin_captain_*` (paleta), `acc_eyepatch` | Personagens 1 (S2) | arte-px-personagens | `src/game/variants.ts` (paleta `GOBLIN_CAPTAIN`, acessórios) | Captura do Convés: rosto, capacete e olhos do capitão legíveis; tom mais escuro do corpo ≥ ~25 de luminância acima do contorno `#161c2e`. |
| R1-06 | recolores escuros (inimigos/elites/reis em `variants.ts`), martelo e nadadeiras | Personagens 4, 12 | arte-px-personagens | `src/game/variants.ts` | Nenhuma variante com tom de corpo colado no contorno; martelo e nadadeiras recoloridos. Prancha regenerada mostra silhueta inteira em todas. |
| R1-07 | `acc_buoy`, `acc_captain`, `acc_horns`, `acc_shellhelm`, `acc_minerhelm`, `acc_eyepatch` | Personagens 3 (S2) | arte-px-personagens | `src/game/variants.ts` (`makeAccessories`, linhas ~212-276) | Acessórios em pixel 1× (mesma grade do sprite), 3–4 tons, contorno `#161c2e`, luz de cima à esquerda. Mesmo tamanho de exibição. |
| R1-08 | `crab` | Personagens 10 | arte-px-personagens | `src/game/crabart.ts` | Caranguejo em pixel 1× ou 2×, carapaça 3 tons, garras com luz; contorno `#161c2e`. |
| R1-09 | `crate`, `basalt`, `obsidian_plank`, `plank`, `web_plank` | Cenário 3, 6, 13 | arte-px-cenario | `src/game/seaart.ts` | Caixas/basalto com contorno completo nas 4 bordas; ponte de teia nos tons `0x9fc6cc` (lê como teia, não corrente de HUD); tábuas na madeira `0xc8945a/0xa8743f/0x7a4a26`. |
| R1-10 | `mine_brace`, `mine_lamp`, `sanctuary_isle` | Cenário 4, 15; Mundos A8 (parte) | arte-px-cenario | `src/game/backdropart.ts` | Pilar da mina com madeira 3 tons e veio, sem dominar a tela (mais escuro/contido); lampião com vidro âmbar e brilho; ilha do fundo com contorno `0x5a4a7a`, menos contraste. |
| R1-11 | `mushroom`, `cloud_plank` | Cenário 9; Mundos A12 | arte-px-cenario | `src/game/fieldart.ts` | Cogumelo na família do `x_gnome_tower` (não Mario); nuvem pequena com 3 pufes e 3 tons de brasa. |
| R1-12 | ícones do Empório (Reflexo de Osso, Manto de Nuvem) | Interface 1 (S2) | arte-px-interface | `src/game/upgrades.ts`, `src/scenes/ShopScene.ts` (gerar ícones novos aqui; não usar `guard_arc`) | Na captura do Empório e do Loadout os dois cartões têm ícone legível sobre o creme (osso + escudo; nuvem cinza-azulada com contorno). |
| R1-13 | selo ENTER + lagoa do mapa-múndi + retalhos de chão | Interface 2, 3; Mundos A2 | arte-px-interface | `src/ui/hotkey.ts`, `src/scenes/ControlsScene.ts`, `src/scenes/WorldScene.ts` | "ENTER" inteiro na tela Escolha o Controle; lagoa em `Px` (feijão irregular, 3 tons, sem elipse lisa); chão do mapa sem retalhos de cores fortes (tints ≥ `0xe8e8e8` ou sem tint). |
| R1-14 | montanhas da Vila e do menu, passarinho | Mundos A1 (S2); Personagens 8 | arte-px-mundos | `src/ui/props.ts` (`drawMountains`, `prop_bird*`) | Cordilheira em degraus de pixel (S=2), 3 tons por plano, sem curva antisserrilhada; passarinho em `Px` s=2. Menu e Vila capturados sem vetor liso. |
| R1-15 | `lava_body`, `volcano_bg`, `map_volcano`/`map_smoke` | Mundos A3 (S2), A4, A15; Interface 4 | arte-px-mundos | `src/ui/pixelart.ts` (compatível: mesmas chaves e tamanhos) | Lava com base chapada `0xe8502a` e poucas cascas (não compete com personagens/HUD); fundo do vulcão em S=2 com halo sólido; vulcão do mapa em `Px` sem degradê. |

## Divisão por dono

- **arte-px-personagens:** R1-05, R1-06, R1-07, R1-08 · `src/game/variants.ts`, `src/game/crabart.ts`
- **arte-px-cenario:** R1-09, R1-10, R1-11 · `src/game/seaart.ts`, `src/game/backdropart.ts`, `src/game/fieldart.ts`
- **arte-px-efeitos:** R1-01, R1-02, R1-03, R1-04 · `src/scenes/BootScene.ts`, `src/game/secretfx.ts`
- **arte-px-interface:** R1-12, R1-13 · `src/game/upgrades.ts`, `src/scenes/ShopScene.ts`, `src/ui/hotkey.ts`,
  `src/scenes/ControlsScene.ts`, `src/scenes/WorldScene.ts`
- **arte-px-mundos:** R1-14, R1-15 · `src/ui/props.ts`, `src/ui/pixelart.ts`

Ninguém mexe em arquivo de outro dono. Se precisar, anote no fim do PR/relatório e vai para a rodada 2.

## Backlog (rodada 2+)

Bloqueados pela rodada de qualidade (arquivo em uso):
- EFX-02 tiros do voo da cor do céu (`shmup.ts`) · Personagens 2 acessórios fora da animação (`GameScene.ts:3919`,
  carimbar no quadro) · Personagens 6 escala dos chefes (`sharkking.ts`, `shamanboss.ts`, `kings.ts`) ·
  Cenário 2 `ship_sail` com `setDisplaySize` (uso em cena) · tint do `puff` (chamada em `GameScene.ts:4629`).

Demais, por ordem:
1. Cenário 5 blocos/interruptores do puzzle (`pixelart.ts:1317`, dono mundos) · 2. Mundos A7 céu quantizado (`BootScene.makeSky`)
3. Mundos A6 caverna em `Px` · 4. Mundos A9 chão de nuvem · 5. Mundos A5 lua `moon_px` · 6. Cenário 1 pixel 3× sistêmico
7. Personagens 5 elites em fator quebrado (`sheets.ts`) · 8. Personagens 7 nado do tubarão (`sheets.ts`)
9. Personagens 11 Minotauro/Troll encolhidos · 10. Interface 5–9 (vela/farol, emojis, vida no HUD, corações, RESERVA)
11. Interface 10–12 Empório (escala, parede, prateleira) · 12. Cenário 7, 8, 10, 11, 12, 14 · 13. Mundos A10, A11, A13, A14
14. EFX-07, 08, 09, 11, 12, 13, 15 · EFX-14 `boom` morto (remover) · 15. Personagens 9, 13 (INK único), 14 · Interface 13–15.
