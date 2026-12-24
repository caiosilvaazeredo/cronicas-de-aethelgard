# Rodada 1 de qualidade — relatório

**Processo**: coletor (dados, game feel, 26 telas, 21 fases, 3 robôs × 128 fases) → 15 testadores em paralelo
(~165 achados, 0 S1) → coordenador (12 mudanças) → mecânica, estética e dinâmica em paralelo → tradução →
verificador: **APROVADO** (`VERIFICACAO.md`).

## O que mudou

| ID | Mudança | Medida antes → depois |
|---|---|---|
| R1-01 | Pulo variável (soltar corta a subida), coyote 100 ms, buffer 120 ms (só jogadores) | pulo curto 107 → 34 px; pulo segurado 107 → 107 px; alcance de 117 fases: 0 falhas |
| R1-02 | Golpe inimigo com som grave e brilho de 60 ms (aviso, pilar P2) | — (antes: só a pose) |
| R1-03 | Capangas dos chefes somem em fumaça quando o jogador cai (antes ficavam invisíveis e vivos) | Rainha Aranha: 2 → 0 capangas vivos e invisíveis após a morte |
| R1-04 | Contador de vidas do HUD desce desde a 1ª morte | Padrão: 5→5→4 → 5→4→3 |
| R1-05 | Emissores de partícula da lava e do vento reaproveitados | 20 s na lava: crescia sem parar → fixo em 9 |
| R1-06 | Voo: sem a 2ª caveira a pé ao morrer | confirmado com duas mortes reais |
| R1-07 | Bolota do gnomo vira item (usava osso/arpão) | — |
| R1-08 | Chefes de voo: bote com 450 ms de aviso; vida pela montaria (morcego 240/300) | luta de ~4–6 s → ~15–19 s |
| R1-09 | Vinhetas (vitória, nível, memória) fora do abafamento da trilha | ~10% do volume → volume cheio |
| R1-10 | Faixa "MARÉ BAIXA" do Rei Tubarão abaixo das marcas I/II/III | sobreposição → nenhuma |
| R1-11 | "TROCAR BOTÕES" visível em pé; "Como jogar" sem controles não quebra; emissores da Vila/Empório/Menu reaproveitados | 2 erros de página → 0 |
| R1-12 | Lore sem "segundo/quinto/último fragmento" nas áreas de ordem livre; tela de save diz "10/6/3 vidas" (11 idiomas) | teste `lore-ordem.test.ts` |

Testes: `tsc` limpo, `vitest` 689/689 (novos: `mecanica-r1`, `estetica-r1`, `lore-ordem`, `music`).

## Ferramentas melhoradas nesta rodada
- Coletor: "Como jogar" com controles, menu com espera maior, robôs com 20 s por fase (antes 6 s).
- Robô: segura o pulo (com o pulo variável, toque rápido = pulinho) e grava a causa e o lugar das mortes.
- `check-reach.cjs` aceita `BASE` (outra porta).

## Backlog para a rodada 2 (ver PRIORIDADES.md §4)
Fases repetidas e regra própria por mundo (LD-01/02/03), utilidade de cada forma (FOR-01/04/05), tamanho de texto
(A11Y-01), assistências (A11Y-02), economia depois do 2º mundo (PR-02…), nível sugerido pela ordem real (PR-01),
abelha com poder próprio (DIF-03), primeiro cenário dos mundos 1–2 com ameaça dupla (DIF-02), chefes que voltam
com vida cheia (CH-02), língua do Rei Lagarto (CH-03), Online visível sem estar ligado (SOC-01), Versus com
controle trocado (SOC-02), atlas de 5120 px (TEC-02), conquistas relendo o save (TEC-03).
