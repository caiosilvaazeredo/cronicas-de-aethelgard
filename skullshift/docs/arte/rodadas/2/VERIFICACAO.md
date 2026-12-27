# Arte · Rodada 2 · Verificação (arte-verificador)

Jogo congelado em `http://localhost:5177`. `tsc` sem erros; `vitest` 893/894. A falha está em `src/net/match.test.ts`
(PRÓXIMA FASE depois do chefe), que é da equipe de multiplayer e não toca na arte.
Catálogo novo em `validacao/arte/rodada-2-depois/`: 253 texturas, 3 erros, 7 pranchas.
Capturas do coop em `.../coop/`, as das fases solo (goldvein, key1, webbridge, darkmine, queen, sharkking, goblinking)
em `.../fases/` e as pranchas antes/depois em `.../antes-depois/`. Nenhuma página deu erro nas fases do coop.

| ID | Resultado | Evidência (`validacao/arte/rodada-2-depois/`) e observação |
|----|-----------|-------------------------------------------------------------|
| R2-01 | OK | `antes-depois/R2-01-R2-09-dupla.png`, `R2-01-R2-02-R2-08-balao.png`: Pico de túnica azul e Bolota de gorro vermelho nas fases e nas telas (antes: túnica vermelha e Bolota com textura faltando). Some na forma de aranha (`coop/14-passe-pego.png`) e volta depois da reanimação (`coop/fx-reanimar-fim.png`). |
| R2-02 | OK | `R2-01-R2-02-R2-08-balao.png`: balão de caveira de pixel com laço vermelho, um anel só, nenhum esqueleto tingido. Estouro e `coop_link` conferidos só no código (a reanimação foi rápida demais para a captura). |
| R2-03 | OK | `antes-depois/R2-03-passe.png` (`coop/fx-passe-0.png`): osso nítido girado em 90°, losango azul de P1 atrás. A poeira está em escala 1 no código. |
| R2-04 | OK | `antes-depois/R2-04-meia-lua.png`: meia-lua de pixel em 3 tons de azul, na cor do alvo, atrás de Pico e na frente do troll. |
| R2-05 | OK | `R2-05-pancada.png` mostra as listras de pixel com contorno em cima. `R2-05-avisos.png` (`coop/fx-boss-chargeWarn-1.png`) mostra as setas `»` laranja. `coop_target` "!" aparece sobre o alvo. Não há mais retângulo translúcido. A sombra das pedras não foi capturada; no código ela tem degraus, mas usa alpha 0,35. |
| R2-06 | OK | `antes-depois/R2-06-reis.png` (original, antes e depois): aranha, morcego, tubarão e tocha agora com volumes legíveis, sem massa preta. Pelas contas, o tom mais escuro fica ≥ 25 de luminância acima de `0x161c2e`. O `0x0a0608` foi removido. |
| R2-07 | OK | `antes-depois/R2-07-hud.png`: ossos de pixel com nó azul e vermelho e a plaqueta com borda cheia, sem a mancha cinza. Observação: em 15×15 o X se lê um pouco como ")(". |
| R2-08 | OK | O anel virou 24 quadradinhos com contorno e o apagado é cinza-azul. O disco sólido `0x10223a` não foi feito (só tiraram o `strokeCircle`). Aceito, porque o critério "um único anel em degraus" foi cumprido. O anel amarelo de reanimar não foi capturado. |
| R2-09 | OK | `antes-depois/R2-09-mapa.png`, `R2-01-R2-09-dupla.png`: cadeado, visto e caveira de pixel, sem emoji. Pico e Bolota em 2× nos cartões e 1× no mapa. |
| R2-10 | OK | `antes-depois/R2-10-R2-14-blocos-escada.png`, `R2-10-blocos-ceu.png`: o bloco desligado é uma pedra inteira escurecida com a gema apagada, e o tracejado sumiu. Risco a acompanhar: parece sólido. |
| R2-11 | OK | `antes-depois/R2-11-R2-13-placa-portao-cadeado.png`: a placa é de pedra com botão de latão e o portão tem `gate_top` de pontas. Sobra 1 travessa por bloco de 64 px, que é o máximo pedido. |
| R2-12 | FALHOU | O `catalogo.json` tem 3 erros: faltam `bolota_idle/run/attack`, porque a folha `gnome` (preguiçosa) não está carregada quando o catálogo roda. Também ficam de fora `lock_item`, `coop_bones(_p)`, `icon_lock/check` e as folhas dos reis (`boss_spider`, `king_bat`, `king_shark_*`, `king_torchgob_*`). As outras chaves pedidas (`coop_*`, `ladder_*`, fundos lazy, `combo_wing`, `chest_*`) aparecem e estão nas famílias certas. |
| R2-13 | OK | `antes-depois/R2-11-R2-13-placa-portao-cadeado.png` e `fases/capturas/goldvein/c3.jpg`: cadeado de pixel com alça prata e corpo dourado, da família da `key_item`. |
| R2-14 | OK | `R2-10-R2-14-blocos-escada.png` e `fases/capturas/goldvein/c1.jpg`: escada de madeira marrom com corda creme, que combina com as vigas. |
| R2-15 | OK | `antes-depois/R2-15-webbridge.png`: 2 fios por ponte, mais escuros, que já não são o elemento mais claro. A teia do teto continua branca, mas esse ajuste foi pedido à outra equipe (GameScene). |

Regressões: nenhuma textura faltando nem cortada nas capturas. O Troll continua em `setScale(1.25)` e a fumaça branca
grande continua (ambos no backlog).

**Veredito: DEVOLVER.** Só falta R2-12, dono arte-px-mundos, em `scripts/arte/catalogo.cjs`: antes de `makeCoopArt`,
carregar o `gnome` (lazy) para zerar os erros e forçar `lock_item`, `coop_bones`, `icon_*` e as folhas dos reis.
Os outros 14 itens estão aprovados.

## Volta 1 (orquestrador)

- **R2-12 → APROVADO.** `scripts/arte/catalogo.cjs` agora visita uma fase e o mapa do coop, baixa as folhas sob demanda (gnomo, aranha, morcego, troll) antes do `makeCoopArt` e força `makeCoopBones` e os reis. Catálogo em `validacao/arte/rodada-2-depois2/`: 288 texturas, `erros: []` (conferido no `catalogo.json`).
- Falha de `src/net/match.test.ts` ("PRÓXIMA FASE depois do chefe"): passa 3/3 rodando sozinho; falha só com a máquina carregada (teste com relógio real). Fica como teste instável no backlog do multiplayer.

**Rodada 2 de arte: APROVADA (15/15).**
