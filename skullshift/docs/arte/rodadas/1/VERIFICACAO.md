# Arte · Rodada 1 · Verificação (arte-verificador)

Commit db56788, jogo em http://localhost:5174 (cópia congelada). `tsc` OK; `vitest` 828/829 (a falha é
`src/net/match.test.ts` "canal de controle confiável", intermitente: 2 falhas numa execução, 1 na seguinte; é rede, não arte).
Catálogo novo: `validacao/arte/rodada-1-depois/` (204 texturas de código, 0 erros; antes eram 389 porque o catálogo antigo
também exportava os originais carregados). Fases: `rodada-1-depois/fases/capturas/{deck,mineentry,volcano,webbridge,mushrooms}`.
Telas e variantes: `rodada-1-depois/telas/` (menu, world, village, shop, loadout, controls, variantes/*.png).
Mesmo tamanho em todas as texturas, exceto as que estão anotadas abaixo.

| ID | Resultado | Evidência / nota |
|----|-----------|------------------|
| R1-01 | OK | `texturas/efeitos/puff.png`: pufe em pixel, 3 tons neutros, sem degradê, 64×64 |
| R1-02 | OK | `guard_arc.png` 72×140 em degraus de pixel com contorno; a cor azul vem do tint (Fighter/GameScene). No `coopboss.ts` fica sem tint (branco): rodada 2 |
| R1-03 | OK | `spark.png` cruz de pixel com miolo claro; `star.png` estrela de 16 px com contorno e 2 tons |
| R1-04 | OK | `aura.png` e `secret_orb.png` em anéis sólidos; `bubble.png` é um anel de pixel com brilho |
| R1-05 | OK | `telas/variantes/goblin_captain.png`: capacete em 3 tons de ardósia, olhos e dentes à mostra; tom mais escuro (0x3a364e, L≈58) fica ~30 acima do contorno (L≈28) |
| R1-06 | OK | `telas/variantes/*.png` (32 variantes): todas com a silhueta inteira; martelo e nadadeiras do shark_hammer recoloridos |
| R1-07 | OK | `texturas/personagens/acc_*.png`: pixel 1×, contorno escuro, 3–4 tons, mesmo tamanho |
| R1-08 | OK | `crab.png` em 2× com 4 quadros de 78×48 (o quadro tem o mesmo tamanho; a folha ficou com 312 px) |
| R1-09 | OK | `crate`, `basalt`, `obsidian_plank`, `plank` com contorno nas 4 bordas; `web_plank` lê como teia (`capturas/webbridge`) |
| R1-10 | OK | `mine_brace` mais contido, `mine_lamp` com vidro âmbar, `sanctuary_isle` mais suave (`capturas/mineentry`, `telas/world.png`) |
| R1-11 | OK | `mushroom` na família do gnomo (`capturas/mushrooms`); `cloud_plank` com 3 pufes (64×20; antes 63×21, cada tábua é colocada como imagem solta, sem efeito) |
| R1-12 | OK | `telas/shop.png`: Reflexo de Osso (osso + escudo azul) e Manto de Nuvem (nuvem cinza-azulada) legíveis no creme |
| R1-13 | OK | `telas/controls.png` mostra o selo ENTER inteiro; em `telas/world.png` a lagoa está em pixel e o chão não tem retalhos |
| R1-14 | OK | `telas/menu.png` e `telas/village.png`: cordilheira em degraus de pixel; `prop_bird*` em pixel |
| R1-15 | OK | `lava_body` chapada com poucas cascas (`capturas/volcano`); `map_volcano` e `map_smoke` em pixel |

Não achei regressão nas texturas vizinhas: nada faltando, nada cortado e nenhum erro na página.
