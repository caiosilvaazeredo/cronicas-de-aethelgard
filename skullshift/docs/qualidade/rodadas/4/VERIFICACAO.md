# Rodada 4 — Verificação (qa-verificador)

## Volta 1

**Veredito: DEVOLVER** (6 de 12 OK; R4-02, R4-04, R4-05, R4-09 e R4-12 falharam no aceite; R4-06 passa no jogo, mas o aceite do robô não pode ser medido).

Base: produção `f55c101`. Código conferido: `f41703c` (com a música nova e o voo em módulos: `score.ts`, `themes/`, `flight/`).
Tudo foi jogado na cópia congelada `http://localhost:5186`. Antes: `validacao/qualidade/rodada-4/` (1 rodada, sem semente).
Depois: `validacao/qualidade/rodada-4-depois/`:
- `robos/mediana.txt`: 3 perfis × 3 rodadas com semente × 38 fases (a lista `REPETE` do coletor), 20 s por fase, 0 erros de página.
- `robos-semente/`: o teste da mesma semente.
- `capturas/r4-*.jpg`.
- Scripts e2e, fora do git: `/tmp/claude-0/s/132445148442/scratchpad/e2e/` (`voo.cjs`, `arena.cjs`, `telas.cjs`, `mem.cjs`, `placa.cjs`).

### Testes e regressões

- `npx tsc --noEmit`: limpo.
- `npx vitest run`: 1068 de 1069 verdes. O único que falhou foi `score.test.ts > tema boss`, que estourou o tempo de 5 s com a CPU carregada pelos robôs. Sozinho, passa (76/76). Esse teste é da sessão da música, não desta rodada.
- `sea-det`, `coophooks`, `coopnet`, `coop.test` e `coopscene.test`: verdes. Nesta rodada, nenhuma expectativa deles mudou. As mudanças de `coopscene.test.ts` e `coopnet.test.ts` são do coop volta 4.
- `check-reach` em `woods`, `mineentry`, `swampedge`, `reef`, `boneyard`, `moss` e `cloudcastle`: 7 OK, 0 falhas.
- Robôs nas fases mexidas, em relação ao antes:
  - cauteloso: `woods` 5→2, `swampedge` 5→1 e `boneyard` 5→2;
  - explorador: `reef` 5→4, e `boneyard` ficou em 4;
  - nenhuma fase piorou de forma clara.
- Os textos novos já estão nos 11 idiomas (`strings.json` e os locales). Por isso o `retext.py` não rodou.

### Itens

| ID | Resultado | Evidência |
|---|---|---|
| R4-01 | **OK** | O grep de `'Player'\|Player ${` não acha nada. `defaultName` dá "Jogador N", em PT, traduzido pelo molde "Jogador {0}" em vez de `trf` (o motivo está anotado em `names.ts`). Textos do HUD solo, maior tamanho: `p_vila` c4, `volcano` c3, `stormflight` c2, `shore` e `crabs` (história, Padrão) chegam a 26 px; em pé, a 30 px. As vidas ficam junto ao disco, embaixo de "OSSIAN" (`r4-01_*.jpg`, `r4-01_pausa_retrato.jpg`). O rótulo RESERVA (y 572–594) está no mesmo lugar de antes e fica sobre a água. |
| R4-02 | **FALHOU** (qa-mecanica) | O código está certo: `hurtPlayer` só existe com `story` e sem Difícil, a causa `hazard` vai para o mapa de mortes e o `sea-hurt.test` está verde. O aceite falha. Cauteloso, mediana de 3: Maré soma **29** (limite ≤ 20; antes 28). `deck` **6**, `masts` **4** e `undersea` **3** (limite ≤ 2 cada). Explorador: Maré **22** > Forja **18**. Motivo: o `hurtByHazard` faz `deaths++`, então cada ferida gasta uma vida, como a morte. No `deck`, as vidas gastas foram 5, 7 e 6, com 1, 0 e 1 mortes de verdade. Mesmo contando só as mortes de verdade, a Maré do cauteloso fica em 20–23, e `masts` e `undersea` ficam em 3. |
| R4-03 | **OK** | Gnomo, goblin-tocha e lagarto estão no tile 18, com o comentário do R2-09. Mortes de água do cauteloso em x < 1280, nas 3 rodadas: `woods` 0, 1 e 0 (mediana 0), `mineentry` 0, 0 e 0, `swampedge` 0, 0 e 0. |
| R4-04 | **FALHOU** (qa-dinamica) | Os dados do `reef` estão como o pedido (coral 7 fora, `[12,3,2]`). Explorador: **4** mortes por rodada (4, 4 e 4; limite ≤ 3; antes 5). Em x 1600–1920 caem 2 por rodada (OK para "nenhum `hot` com n ≥ 3"). As mortes são de água em x ≈ 1640 e ≈ 1760, no vão e na maré do c1. |
| R4-05 | **FALHOU** (qa-dinamica) | Os dados estão como o pedido (o caçador foi para o c1, rocha a 4600 ms, placa). Cauteloso: 2 mortes (OK) e progresso **23%**, abaixo dos 25%. Mortes em x < 1280, todas de rocha: agressivo **3** e explorador **3** (medianas; limite ≤ 2). Explorador: `boneyard` **4**, mais que `gnollking` **2**. A rocha do c0 ainda derruba quem não para para ela. |
| R4-06 | **OK no jogo / aceite do robô não medível** (qa-dinamica, ferramenta) | `arena.cjs`, história real com 2 mortes antes do portão: no Padrão e no Fácil, as mortes vão a 0 nos 5 reis. O `goblinking` teve 1 teleporte falho no Padrão, mas no Fácil passou. No Difícil, as 2 mortes ficam. Os robôs não confirmam isso. Eles jogam no livre, onde `limit === Infinity` desliga a regra, e o cauteloso não chega a nenhuma arena em 20 s. Medido: explorador `gnollking` 5 e 4, `gnomeking` 4. |
| R4-07 | **OK** | O voo novo (`flight/`) ainda mantém `riderPos()` em `shmup.ts:109`. `voo.cjs`, relógio falso, montaria imortal: aos 30 s, `beatsLeft` e `beatQueue` estão em 0 em `skyroute`, `stormflight` e `duskflight`. A lembrança sai aos 20 s, e as fases acabam aos 35 s. O balão segue a montaria (x do balão = x da montaria; y = montaria − 90): `r4-07_stormflight_balao0.jpg`. Texto: as 12 falas das 5 fases de voo têm ≤ 70 letras (a maior, 69). |
| R4-08 | **OK** | `upgrades.test` verde (0 reis: 3 itens; 1 rei: 5; 3 reis: 7; o item trancado devolve `false`). Com 0 reis há 4 cadeados, com "Chega depois de N reis" dentro da carta (encolhe para 0,95 em pé) e o preço apagado (`r4-08_shop_paisagem.jpg`, `r4-08_shop_retrato.jpg`). |
| R4-09 | **FALHOU na lembrança** (qa-mecanica); a placa está OK | Placa: a 100% sai com 14 px, a 150% com 21 px. Ela fica no c1 da `p_vila` e não cobre a partida, que está em x 224 (`r4-09_p_vila_placa_150.jpg`). Lembrança: 25 px a 100% e 31 px a 125% e 150% (≤ 32, OK). Mas **em pé ela não cabe na caixa**. O texto ocupa x 211–1069 com 150% (237–1044 com 100%), e a parte visível em pé vai só de x 301 a 979: as pontas da frase saem da tela (`r4-09_lembranca_retrato_{100,125,150}.jpg`). O corte já existia a 100%, porque o `wordWrap` usa `cam.width` (1280) e não a largura visível (`halfView` × 2 ≈ 678). |
| R4-10 | **OK** | `hitbox.test`: com `tightBack`, o quadro 3 não acerta 40 px atrás e o quadro 2 acerta; desligado, acerta como antes. As formas do jogador não mudam. A regra só liga com `mode === 'story'` (história e livre). Os testes do coop estão verdes. |
| R4-11 | **OK** | `hitbox.test`: com a picareta, ≤ 2 blocos em 3 s, e soltar faz cair; a aranha chega ao topo. Texto do `abilities.ts` trocado. O `check-reach` de `moss` e `cloudcastle` dá OK. Explorador: `moss` 35% e `cloudcastle` 12%, sem passar do paredão. |
| R4-12 | **FALHOU** (qa-dinamica) | Semente, mediana, `causasMed` com `hazard`, `lista` e `vidasNaArena` existem, e o PLANO §6 está atualizado. O aceite "mesma semente, mesmo resultado (mortes iguais em 3 fases)" falha. Cauteloso, rodada 0, duas vezes (`robos-semente/`): `crabs` 1 e 3, `wreck` 2 e 2, `deck` 5 e 7, `undersea` 1 e 3. Só 1 de 4 fases repetiu. O jogo anda em tempo real, como o próprio `bot.cjs` avisa. Além disso, `vidasNaArena` lido no livre não mede o R4-06 (ver acima). |

### O que devolver

1. **R4-02, qa-mecanica.** Maré do cauteloso em 29 (≤ 20). `deck` 6, `masts` 4 e `undersea` 3 (≤ 2). Maré do explorador (22) acima da Forja (18). Cada ferida faz `deaths++` e gasta uma vida. É preciso decidir com o coordenador se ferir custa vida. Se custar, o aceite em "mortes" do robô não tem como baixar.
2. **R4-04, qa-dinamica.** `reef` do explorador com 4 (≤ 3). Mortes de água em x ≈ 1640 e ≈ 1760 no c1.
3. **R4-05, qa-dinamica.** Progresso do cauteloso em 23% (≥ 25%). Mortes de rocha em x < 1280: agressivo 3 e explorador 3 (≤ 2). Explorador `boneyard` com 4, mais que `gnollking` com 2.
4. **R4-09 (lembrança), qa-mecanica.** Em pé, o texto passa da parte visível (x 301–979) já a 100%. O `wordWrap` deve usar a largura visível.
5. **R4-12, qa-dinamica.** A mesma semente repetiu só 1 de 4 fases, e o aceite pede 3. A leitura de `vidasNaArena` no livre também não mede o R4-06: o robô precisa jogar com save de verdade nas fases de rei, ou o coordenador troca o aceite do R4-06 pelo teste direto do `arena.cjs`.

### Observações (não bloqueiam)

- GDD §3: falta um ponto antes de "Fácil e Padrão: …" ("Difícil 3) Fácil e Padrão").
- O `score.test.ts > tema boss` estoura os 5 s com a CPU cheia. É da sessão da música.
- Pode valer pôr um `testTimeout` maior.
- `coopnet.test.ts` ganhou um `vi.mock('phaser')` cujo comentário fala de "names.ts traduz", mas `names.ts` não importa mais o `i18n`. O mock sobrou, e não faz mal.

## Volta 2

**Veredito: DEVOLVER** (R4-04, R4-09 e R4-12 OK, e o aceite do R4-06 pelo robô também; R4-02 e R4-05 ainda falham no número).

Código: árvore de trabalho sobre `f41703c` (correções da volta 2 sem commit). Jogo na cópia congelada `http://localhost:5188`.

- **Robôs.** `validacao/qualidade/rodada-4-depois-v2/robos/mediana.txt`: 3 perfis × 3 rodadas × 25 fases (Maré, Forja, `boneyard` e os reis), 20 s por fase, 0 erros de página. A coleta acabou às 23:16, antes de o servidor ser religado com a troca do `spiderSense`. Ela mexe só na aranha, que não é cobrada em nenhum aceite medido aqui.
- **Medida nova.** `mortes` agora é só morte de verdade (mapa de mortes). As feridas vão na coluna `feridasMed`. Os números de "mortes" da volta 1 contavam também as feridas.
- **Testes.** Depois do religamento: `tsc` limpo, `vitest` 1164 de 1164 verdes e `check-reach` de `reef` e `boneyard` OK (2 de 2).

| ID | Resultado | Evidência |
|---|---|---|
| R4-02 | **FALHOU no número** (qa-mecanica; o aceite fica com o coordenador) | O código está certo: a ferida vai para `wounds` e fica fora de `deaths` e do mapa de mortes. O portão e o recomeço da fase usam mortes + feridas, e o `sea-hurt.test` está verde. Cauteloso, medianas: `deck` 1 morte (5 feridas) e `masts` 2 (3 feridas), os dois OK. Já `undersea` tem **4**, todas de golpe de inimigo, e o aceite pede ≤ 2. A Maré soma **23** (aceite ≤ 20). Explorador: Maré **24**, acima da Forja **20**. Nas fases do mar já não há morte por coral, bala ou água-viva. O que sobra são golpes de inimigo e água (`undersea`, `hightide`, `shore`, `reef`, `sharkking`). Fazer o perigo do mar ferir, como pede o R4-02, não leva esse número até o aceite. |
| R4-04 | **OK** | Explorador `reef`: 3 mortes em cada rodada (3, 3 e 3; aceite ≤ 3). Em x 1600–1920 caem 2, 2 e 1 (mediana 2, abaixo do n ≥ 3 que o aceite proíbe). `check-reach` OK. |
| R4-05 | **FALHOU** (qa-dinamica) | Passou: mortes em x < 1280 (medianas: agressivo 1, cauteloso 1, explorador 2; aceite ≤ 2). Passou: explorador `boneyard` 3, menos que `gnollking` 5. Falhou: o cauteloso tem **4** mortes (aceite ≤ 3; na volta 1 eram 2) e progresso de **22%** (21, 30 e 22; aceite ≥ 25%). As mortes do cauteloso agora são de rocha em x ≈ 1490–1540: é a rocha do c1, `[1,3,3,1,3200]`, que rola para a direita, logo depois do caçador e do bruto. |
| R4-06 | **OK** (robô e teste direto) | O robô agora joga as fases de rei na história, com save novo, no Padrão. O explorador entra na arena com `vidasNaArena` = 6 (o limite) em todas as vezes que chega lá: `sharkking` 6, `gnomeking` 6 e 6, `goblinking` 6 e 6, `lizardking` 6. O cauteloso não chega a nenhuma arena em 20 s, e o explorador não chegou à do `gnollking`. O `arena.cjs` da volta 1 cobre os 5 reis. |
| R4-09 | **OK** | Lembrança em pé, x 351–929 a 100% e 354–927 a 125% e 150%. A parte visível vai de 301 a 979, então cabe (`rodada-4-depois-v2/capturas/r4-09_lembranca_retrato_{100,125,150}.jpg`). Tamanho: 25 px a 100% e 31 px a 125% e 150%. Deitado, a quebra continua em 820 px. |
| R4-12 | **OK** (com a limitação aceita pelo coordenador) | Na coleta (`mediana.txt`), mortes e feridas aparecem em colunas separadas (`feridasMed`) e `vidasNaArena` é lido na história. A volta 1 tinha mostrado que a mesma semente não repete o resultado. O PLANO §6 agora registra isso e diz que vale a mediana. |

### O que devolver (volta 2)

1. **R4-02.** O código está aprovado. O aceite numérico falha: Maré do cauteloso 23 (≤ 20), `undersea` 4 (≤ 2) e Maré do explorador 24, acima da Forja 20. O que sobra são golpes de inimigo e água, fora do alcance do R4-02.
   - **qa-coordenador:** decidir se o aceite muda para "0 mortes por perigo do mar" (que já passa).
   - **qa-dinamica (se o aceite ficar):** mexer em `undersea`, `hightide` e `shore`.
2. **R4-05, qa-dinamica.** `boneyard` do cauteloso com 4 mortes (≤ 3) e progresso de 22% (≥ 25%). As mortes vêm da rocha do c1 (`[1,3,3,1,3200]`), em x ≈ 1490–1540.
