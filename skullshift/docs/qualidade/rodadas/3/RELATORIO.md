# Qualidade · Rodada 3 · Relatório

**Resultado: APROVADA com 11 de 12** (2 voltas; R3-11 vai ao backlog por ser ferramenta de medida, não o jogo).
Coleta em 7212a3c (`validacao/qualidade/rodada-3/`), 16 achados em `achados/`, prioridades em `PRIORIDADES.md`,
verificação em `VERIFICACAO.md` (volta 1 em d990d9c, volta 2 em 1e8eb01).

## O que mudou

| Item | Mudança | Dono |
|---|---|---|
| R3-01 (S1) | Coop: botão PASSA no toque (deitado e em pé, sem sobreposição), tecla do passe sob o retrato, aviso de reanimar segue a troca de botões (`actionKey`) | estética |
| R3-02 (S1) | Coop: a forma perdida volta pela fonte do cenário depois de 180 passos sem ela (contadores no hash); itens do diretor vencem por passos | mecânica |
| R3-03 (S1) | Coop: aparar o troll só com toque isolado (≥ 18 passos desde o anterior), no estado e no hash | mecânica |
| R3-04 | CPU fora da escolha de parceiro do coop (só no DEV); dupla salva com CPU volta ao teclado | estética |
| R3-05 | Trilha por fase do coop, trilha de chefe no troll, sons do passe, defesa, pancada, pedra, queda; uma vinheta de vitória | mecânica |
| R3-06 | Avisos do coop sem cobrir a barra do chefe nem os balões; troll com etiqueta própria; "Vidas da dupla" pequeno durante a espera | mecânica |
| R3-07 | HUD do coop dentro da tela e ≥ 4,5:1; faixas grandes entre a barra do chefe e o balão de fala | estética |
| R3-08 | Visão do Xamã (`coop_vision`) no horizonte da `coop_3` junto com a legenda | mecânica, estética, roteiro |
| R3-09 | Recife c0 no h1, pouso maior, coral sobre o pouso, tubarão mais à frente | dinâmica |
| R3-10 | Revelação: Ossian já sabe da ponte (sem "Cadê o Portão da Maré?") | roteiro |
| R3-11 | Robôs: leem a câmera no voo, pulam o coop no varrimento solo, `near` sem sinal, `gapIn`, `hazIn`; cauteloso passa por baixo das aranhas do teto e defende/contra-ataca; coletor captura menu de modos, dupla, mapa do coop e pausa | dinâmica |
| R3-12 | MECANICAS do coop diz a regra real (um golpe derruba) | dinâmica |

## Medidas (antes → depois)

- Recife: cauteloso 7/6/5 → 1/3/3 mortes; explorador no c0 até 5 → 0/0/1 (o resto é no c1).
- Voo: progresso dos robôs 0% → 38–47% (era o robô cego, não a fase).
- Teias (cauteloso): nest 5–23% → 44%; queen 8–23% → 35–44%; princes 12–28% → 15–60%; cocoons 24–28%; cave 3–23% (instável).
- `forgegate` (agressivo): 5 mortes de lava antes de x 1280 → 0.
- Contraste "DE OLHO EM PICO" 1,55:1 → ≥ 4,5:1. Balões do chefe do coop abaixo de y 175 (44 amostras).
- Testes: 919/919; `coopnet` e `sea-det` verdes; e2e do coop online 17/17.

## Backlog para a rodada 4

- R3-11 resto: cauteloso em `cave` e `princes` ainda cai abaixo de 20% em 1–2 de 5 corridas (morre no começo).
- Recife c1 (chão h0 com corais `[1,7]` e `[1,9]` e o lagarto sob a maré); Maré do explorador 25 (meta ≤ 21; oscila).
- Textos que sobem sobre o personagem passam por baixo da etiqueta P1; anel do balão cobre a borda de um balão de fala.
- Coop: degrau só em metade dos pulos (SEN3-01), vão do `coop_2` talvez pulável com pique (FOR3-03), "presa no casulo" com papéis fixos (C1), CPU parceira de verdade, gestos sem passe.
- Solo: Empório acaba cedo (PR3-01), formas sem obstáculo (FOR3-01), 38 de 90 fases repetem cenários (LD3-02), "PLAYER 1" em inglês no HUD (VIS-09), dificuldade solo só muda vidas (DIF3-04), sem hitstop, online sem sinalização configurada (SOC-01).
- Os ~170 achados restantes estão listados com gravidade no fim do `PRIORIDADES.md`.
