# Arte · Rodada 2 · Relatório

**Resultado: APROVADA (15/15, R2-12 na volta 1).** Prioridades em `PRIORIDADES.md`, verificação em `VERIFICACAO.md`.
Pranchas antes/depois: `validacao/arte/rodada-2-depois/antes-depois/` (fora do git). Catálogo novo: `validacao/arte/rodada-2-depois2/` (288 texturas, 0 erros).

## O que mudou

| Item | Mudança | Arquivos |
|---|---|---|
| R2-01 | Pico de túnica azul e Bolota de gorro vermelho dentro das fases (pele do coop ligada em `spawnPlayers`) | `coopscene.ts` |
| R2-02 | Balão de caveira em pixel com laço do dono, estouro animado, elo ao reanimar; um único cronômetro (no HUD) | `coopscene.ts` |
| R2-03 | Osso do passe `coop_formbone` nítido, giro em degraus de 90°, rastro na cor de quem passou | `coopscene.ts` |
| R2-04 | Meia-lua do troll `guard_arc_p1/p2` em escala 1, na cor do alvo, atrás dos jogadores | `coopart.ts`, `coopboss.ts` |
| R2-05 | Avisos do troll em pixel: listras da pancada, setas da investida, sombra da pedra, "!" sobre o alvo | `coopart.ts`, `coopboss.ts` |
| R2-06 | Paletas da Aranha-Rainha, Rei Morcego, Rei Tubarão e Rei da Tocha com volume (tom mais escuro ≥ 25 de luminância acima do contorno) | `sheets.ts`, `sharkart.ts`, `kingsart.ts` |
| R2-07 | Vidas da dupla: `coop_bones` em pixel 3× (4× em pé) | `coophud.ts` |
| R2-08 | Anel de reanimar em gomos de pixel | `coophud.ts` |
| R2-09 | Mapa do coop sem emojis (`icon_lock`, `icon_check`, `sym_skull`); Pico e Bolota em escala inteira igual | `CoopScene.ts` |
| R2-10 | Blocos e interruptores do quebra-cabeça em pedra com gema; desligado sem tracejado | `ui/pixelart.ts` |
| R2-11 | Placa de pressão de pedra e latão; portão com `gate_top` | `ui/pixelart.ts`, `puzzle.ts` |
| R2-12 | Catálogo exporta coop, escadas, fundos sob demanda, reis; 0 erros | `scripts/arte/catalogo.cjs` |
| R2-13 | Cadeado `lock_item` em pixel 3× (igual à chave) | `puzzle.ts` |
| R2-14 | Escada da mina em madeira marrom (`ladder_mine`) | `secrets.ts` |
| R2-15 | Fios da ponte de teia escuros; fio do casulo `web_thread` em pixel | `sea.ts` (só visual; o determinismo do multiplayer intacto) |

## Backlog para a rodada 3

- Pedidos à equipe da GameScene/Fighter/UIScene/level: etiquetas P1/P2 com `coop_mark_p{n}` (`Fighter.ts:1003`), poeira da esquiva em escala 1, tint na teia do teto `web_px` (`GameScene.ts:2782`), capacete do Brutamontes, fonte do "x ∞" (`UIScene.ts:1084`), chão de nuvem vetorial (`level.ts:4715`).
- Folhinhas do enrolado em `makeLadder` na escada da mina; ossos 15×15 se leem como ")(" (redesenhar o X); sombra da pedra com alpha 0,35; bloco desligado parece chão sólido (observar).
- Mundos: fundos de caverna/mina vetoriais (também no coop), céus em degradê, `ember_isle`, lua vetorial, vulcão "pirâmide", 8 peças a 3×.
- Mapa do coop como ilha (caro); `coop_vision` na `coop_3`; Troll em escala 1 (mexe na colisão).
