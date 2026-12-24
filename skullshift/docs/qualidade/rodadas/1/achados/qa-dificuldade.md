# Rodada 1 — qa-dificuldade (curva de dificuldade)

Lentes: Fluxo (Csikszentmihalyi) e PENS (competência). Fonte: `validacao/qualidade/rodada-1/`
(robôs com 6 s por fase em modo livre, vidas infinitas), capturas das fases e código em `src/`.

Leitura rápida dos robôs (mortes somadas nas 10 fases do mundo, 6 s cada, só o começo da fase):

| Mundo | agressivo | cauteloso | explorador | fases com 2+ mortes do cauteloso |
|---|---|---|---|---|
| Maré (1) | 13 | 11 | 11 | 2 (shore, reef) |
| Pradaria (2) | 13 | 10 | 10 | 2 (road, gnollking) |
| Lagoa | 15 | **13** | 5 | **4** |
| Teias | 11 | 1* | 9 | 0* |
| Forja | 14 | 10 | 6 | **4** |
| Bosque | 11 | 9 | 8 | 2 |
| Minas | 8 | 7 | 6 | 1 |
| Céu de Brasa | 8 | 10 | 7 | 2 |
| Reino das Asas | 4 | 7 | 2 | 1 |

\* Nas Teias o cauteloso fica parado se defendendo embaixo de aranhas penduradas (ver "Limites da evidência").

---

### DIF-01 — Contador de vidas do HUD não desce na primeira morte (e o texto das dificuldades não bate)
- Lente: PENS (competência: retorno claro do risco) / Fluxo   Camada MDA: dinâmica
- Gravidade: S2   Alcance: todas as fases da história com vidas (todas menos a fase 0), as 3 dificuldades   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:679` desenha no começo `left = limit - 1` caveiras; `src/scenes/GameScene.ts:3235`
  depois de cada morte desenha `left = limit - this.deaths`. No Padrão (limit 6): começa com 5, depois da 1ª morte
  continua 5 (e `UIScene.ts:1030` só pulsa se `left < max`, então nem pisca), depois 4, 3, 2, 1 e recomeça na 6ª.
  No Difícil: 2 → 2 → 1 → recomeça. `src/scenes/SlotsScene.ts:24-26` descreve "recomeça a fase após 9 mortes" /
  "após 5 mortes" (recomeça na 10ª e na 6ª, `progress.ts:421`) e "na 3ª morte" para o Difícil: duas formas de contar
  na mesma tela; o GDD §3 fala em "10 / 6 / 3 vidas".
- Por quê: a primeira morte some sem retorno e o jogador nunca sabe quantas sobram de verdade; no Difícil é a
  diferença entre "tenho 2" e "tenho 3". Fere P2 (morrer é culpa do jogador, com informação certa) e o Desafio (GDD §6.1).
- Proposta: em `GameScene.ts:3235` usar `limit - 1 - this.deaths` (mesma conta do início; 0 caveiras = última vida).
  Em `SlotsScene.ts:24-26` usar a mesma forma nas três: "recomeça na 10ª / 6ª / 3ª morte".   Dono sugerido: dinamica

### DIF-02 — Mundos 1–2 já matam o robô cauteloso no primeiro cenário: ameaça dupla antes de ensinar
- Lente: Fluxo / Kishōtenketsu (ensinar sozinho)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: shore, road, lilypads (e o padrão provavelmente se repete)   Custo estimado: P
- Evidência: robôs `robos/rel_cauteloso.json`: shore 2 mortes, reef 2, road 2, gnollking 2 em **6 s** (só ~7–11% da
  fase); o cauteloso morre em média uma vez a cada ~6 s nos mundos 1–2 (21 mortes em 20 fases × 6 s). A meta do
  PLANO §6 (≤ 2 por fase **inteira**) já está estourada no primeiro décimo da fase. Capturas:
  `fases/capturas/shore/c1.jpg` (primeira tela do jogo: buraco de água de 3 blocos e, logo do outro lado, um gnoll
  arremessando osso — dossiê shore cenário 0, chão `[[0,6],[7,2],[12,8]]`); `fases/capturas/road/c1.jpg` (primeira
  tela da Pradaria: gnoll-caçador de bumerangue em cima da borda de pouso depois da água);
  `fases/capturas/lilypads/c1.jpg` (placa "folhas afundam", e o lagarto espera exatamente na borda de pouso).
  Contraexemplo bom: `fases/capturas/hightide/c1.jpg` ensina a maré sem inimigo na tela.
- Por quê: o primeiro contato com o buraco letal e com o inimigo de longe vem junto; o jogador não sabe qual dos dois
  o matou (ansiedade no Fluxo, competência baixa). GDD §7: mundos 1–2 são ensino.
- Proposta: no cenário 0 de shore, road e lilypads, recuar o primeiro inimigo ~4 blocos para longe da borda de pouso
  (ou trocá-lo por um corpo a corpo parado), para que o buraco seja ensinado sozinho e o inimigo logo depois.   Dono sugerido: dinamica

### DIF-03 — Pacto com a abelha: escolha dominada que deixa as 5 fases de voo (2 de rei) muito mais difíceis
- Lente: Fluxo / Interesting choices (Sid Meier)   Camada MDA: mecânica
- Gravidade: S2   Alcance: plane, skyroute, stormflight, duskflight, flight   Custo estimado: M
- Evidência: `src/game/shmup.ts:106-109`: montaria abelha é pior em tudo (velocidade 300 × 390, tiro a cada 260 ms
  × 190, sem leque, sem grito, sem escudo). E `shmup.ts:176-177,191` liga `hard` quando o pacto é abelha:
  `shmup.ts:222-228` +2 inimigos por fila, imp e abelha extra por onda, intervalo ×0,72 entre ondas;
  `shmup.ts:245` +1 de vida em cada inimigo. A escolha é feita na luta dos Príncipes (`src/game/princes.ts:14-18`).
- Por quê: duas penalidades empilhadas (jogador mais fraco **e** inimigos mais fortes/densos) criam um pico de
  dificuldade nas fases de domínio que nasce de uma escolha de história, não de habilidade. A escolha deixa de ser
  interessante (um lado é estritamente pior) e a curva do Reino das Asas vira duas curvas muito diferentes.
- Proposta: escolher só um dos dois eixos: ou a abelha ganha uma vantagem própria (ex.: ferrão que atravessa / tiro mais
  forte) e os inimigos ficam iguais, ou mantém o `hard` mas com +1 inimigo e intervalo ×0,85 em vez de +2 e ×0,72.   Dono sugerido: mecanica

### DIF-04 — Fácil, Padrão e Difícil só mudam o número de vidas
- Lente: Fluxo (ajustar o desafio à habilidade) / PENS   Camada MDA: mecânica
- Gravidade: S3   Alcance: o jogo todo   Custo estimado: M
- Evidência: `grep getDifficulty` em `src/`: só `src/game/progress.ts:417-421` (vidas 10/6/3) e
  `src/game/shamanboss.ts:31` (vida do Xamã final 4/6/8). Golpes de um toque (`GameScene.ts:2018-2043`: sem forma
  com Osso Teimoso, qualquer golpe derruba), janela do contra (170 ms, `sensacao.json`), densidade do voo e chefes são iguais.
- Por quê: no Fácil o jogador que está em ansiedade só ganha mais tentativas do mesmo trecho (o desafio não baixa);
  no Difícil o jogador forte só perde tentativas (o desafio não sobe, só a punição). O Fluxo pede ajustar o desafio.
- Proposta: no Fácil, janela do contra 220 ms e +600 ms de invencibilidade ao renascer; no Difícil, inimigos atacam
  ~15% mais rápido. Tudo lido de `getDifficulty()` num só lugar (ex.: uma tabela em `progress.ts`).   Dono sugerido: mecanica

### DIF-05 — Lagoa e Forja são bem mais duras que os outros mundos de ordem livre
- Lente: Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Lagoa (swamptide, poisonmarsh, mangrove, lizardking) e Forja (forgegate, lavatide, geysers, magma)   Custo estimado: M
- Evidência: tabela acima, de `robos/rel_*.json`: Lagoa tem mais mortes do agressivo (15) e do cauteloso (13) que os
  mundos 1–2; 4 fases com 2 mortes do cauteloso em 6 s; mangrove: agressivo 5% de progresso com 2 mortes, cauteloso 3%
  com 2. Forja: 4 fases com 2 mortes do cauteloso. Minas (7) e Bosque (9) ficam bem abaixo. Os três mundos abrem juntos
  (`dados.json`, `areas[].unlock = after-pradaria`).
- Por quê: GDD §7 "mundos 3–7 em qualquer ordem: cada um sozinho é justo". Quem escolhe a Lagoa logo depois da Pradaria
  encontra um degrau maior que o resto.
- Proposta: na Lagoa, tirar 1 inimigo do cenário 0 de swamptide, poisonmarsh e mangrove; na Forja, o mesmo em
  forgegate e lavatide. Medir de novo com os robôs (meta: ≤ 1 morte do cauteloso em 6 s).   Dono sugerido: dinamica

### DIF-06 — Fim das vidas volta ao cenário 1 mesmo nas fases de 7–8 cenários com portões
- Lente: Fluxo (punição proporcional) / PENS   Camada MDA: dinâmica
- Gravidade: S3   Alcance: wingguard (8 cenários, 16 inimigos), moss (7, 16), cloudcastle (7, 13) e todas as fases de 5+ cenários   Custo estimado: M
- Evidência: `src/scenes/GameScene.ts:3236-3240` (sem vidas → `restartMatch`) e `GameScene.ts:862-864` (reinicia a
  fase do zero; só a luta final guarda a fase). Com morte de um toque (`GameScene.ts:2039`), no Difícil 3 erros em
  qualquer ponto de wingguard devolvem 8 cenários de "limpe todos para abrir o portão". Robôs: wingguard cauteloso 2
  mortes em 6 s, cloudcastle 2, moss 2 (`robos/rel_cauteloso.json`).
- Por quê: a repetição longa do trecho já vencido é tédio, não desafio; a punição cresce com o tamanho da fase e não
  com o erro.
- Proposta: guardar o cenário do meio (cenário ⌊n/2⌋) como ponto de recomeço quando a fase tem 6+ cenários; ou, mais
  simples, no Fácil e no Padrão o recomeço é no cenário em que acabaram as vidas menos 1.   Dono sugerido: dinamica

### DIF-07 — Voo: inimigos nascem a 140 px da borda que o jogador pode ocupar
- Lente: Fluxo / P2 (aviso antes do dano)   Camada MDA: mecânica
- Gravidade: S3   Alcance: as 5 fases de voo   Custo estimado: P
- Evidência: `src/game/shmup.ts:284` deixa a montaria ir até `right - 80`; `shmup.ts:258,261,266-267` criam os inimigos em
  `right + 60`, com velocidade de -200 a -260 px/s mais a rolagem de 150 px/s (`shmup.ts:153,246`): ~0,35 s entre aparecer
  e encostar, quase o tempo de reação. Robôs (que seguram "direita"): cauteloso morreu em plane, skyroute e stormflight;
  agressivo em stormflight e flight — todos logo na primeira onda (entra ~5,5 s após o início, `shmup.ts:215-216`;
  o robô joga de 1,3 s a 7,3 s).
- Por quê: colar na frente vira morte sem aviso; o jogador não aprende o que fez de errado.
- Proposta: limitar a montaria a `right - 260`, ou mostrar uma setinha na borda direita 0,5 s antes de cada fila nascer.   Dono sugerido: mecanica

### DIF-08 — Dois mundos abrem com a fase mais cheia do mundo
- Lente: Fluxo / Kishōtenketsu (ensinar antes de desenvolver)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Céu de Brasa (sky), Caverna das Teias (cave, nest)   Custo estimado: P
- Evidência: `src/game/areas.ts:122` abre o Céu com `sky` (11 inimigos; os 3 robôs com 5% de progresso, os mais baixos do
  mundo; agressivo e explorador com 2 mortes), e a 3ª fase `winds` tem só 4. `areas.ts:76` abre as Teias com `cave` (12)
  e `nest` (10), as duas mais cheias do mundo, antes de `webbridge` (8). Contagens em `dados.json` (`fases[].inimigos`).
  São fases antigas (índices 1, 3 e 12) encaixadas no começo dos mundos.
- Por quê: o mundo começa no pico e depois afrouxa — o contrário da curva desejada (ensinar → desenvolver → torcer).
- Proposta: em `areas.ts:122`, trocar `sky` de lugar com `winds` (ou levar `sky` para depois de `embergun`); em
  `areas.ts:76`, começar por `webbridge` e levar `cave`/`nest` para a 3ª e 6ª posição.   Dono sugerido: dinamica

### DIF-09 — A fase antes do rei pesa mais que a do rei
- Lente: Fluxo ("picos só no rei")   Camada MDA: dinâmica
- Gravidade: S4   Alcance: Lagoa, Bosque, Minas, Reino das Asas, Teias   Custo estimado: P
- Evidência: `dados.json`: lizardvillage 13 inimigos → lizardking 3; gnomevillage 13 (e moss 16 antes) → gnomeking 3;
  treasury 14 com chefe do Mercador (mecanismos `boss, clearToAdvance`) → goblinking 3; wingguard 16 em 8 cenários → flight.
  Nas Teias o chefe dos Príncipes (`princes`, `boss`) está na 8ª de 10 (`areas.ts:76`). No voo, a fase do rei `flight`
  tem densidade 1,0 (padrão, `level.ts:736-746`) contra 1,4 em `duskflight` (`level.ts:3009`), a 7ª do mesmo mundo.
- Por quê: o ponto mais alto do mundo vira a fase-portão, e a do rei parece um respiro antes da luta. Fere a ordem
  "torcer → concluir" e cansa antes do chefe.
- Proposta: tirar 2–3 inimigos das fases de portão (lizardvillage, gnomevillage, treasury, wingguard) e dar `shmupDensity: 1.3`
  a `flight`.   Dono sugerido: dinamica

---

## Limites da evidência (para o coletor da próxima rodada)

- 6 s por fase cobrem só ~5–20% de cada fase: nada aqui mede chefes, os cenários finais nem o recomeço por vidas (o
  modo livre dá vidas infinitas, `progress.ts:418`).
- Fases de voo: 0% de progresso e "parado" vêm da rolagem automática (o x anda com a tela); não é defeito.
- Teias: o cauteloso fica 4–5 turnos parado com 2% em cave, nest, webbridge, cocoons e queen porque o robô mede o inimigo
  mais perto só no eixo x (`scripts/bots/bot.cjs:31`) e se defende embaixo das aranhas penduradas no teto
  (`fases/capturas/queen/c0_entrada.jpg`). É artefato do robô, não trava do jogo.
- Prólogo (`p_*`): 0–5% porque os 6 s são quase todos fala de abertura (`fases/capturas/p_vila/c0_entrada.jpg`).
- O jogo já registra a causa e o lugar de cada morte (`GameScene.ts:40`, `window.__skullshiftDeaths()`); se o coletor
  salvar isso por fase, a próxima rodada separa "caiu na água" de "levou golpe".

## O que está bom

1. **Meta do explorador cumprida**: nenhuma fase o deixa parado ≥ 8 turnos com < 15% fora as 4 de voo (rolagem
   automática, de propósito); 0 erros de página em 384 execuções de robô (`robos/resumo.txt`).
2. **Checkpoints honestos**: um na entrada de cada cenário e outro a cada 320 px de avanço, só em chão que fica seco
   com a maré cheia (`GameScene.ts:1024-1026`, `1089-1096`), e 1 s de imunidade a tudo ao renascer (`GameScene.ts:1992`).
   Não mexer.
3. **Primeira fase sem limite de vidas** (`progress.ts:418`) e a maré ensinada sozinha, sem inimigo na tela
   (`fases/capturas/hightide/c1.jpg`): é o modelo que o DIF-02 pede para shore/road/lilypads.
4. **Vales de ritmo**: cada mundo tem 1–2 fases de chave/quebra-cabeça (key1–5, farm, eggs, anvil, skykey…) em que nenhum
   robô morre — bom respiro entre fases cheias.
5. **Voo com respiro e rampa**: 2 s de invencibilidade e primeira onda só depois da dica (`shmup.ts:207`, `215-216`);
   densidade sobe skyroute 0,9 → stormflight 1,25 → duskflight 1,4 (`level.ts:2918, 2946, 3009`).
