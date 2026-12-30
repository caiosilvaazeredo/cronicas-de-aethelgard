# Achados — qa-voo (rodada 5)

Lentes: Fluxo e Juice. Escopo: o **voo refeito** (`src/game/shmup.ts`, 478 linhas, e `src/game/flight/`: roteiro por fase em
`scripts.ts`, formações em `waves.ts`, montaria em `mount.ts`, chefes em `boss.ts`/`beeboss.ts`), avaliado do zero contra o GDD.
Coleta: `validacao/qualidade/rodada-5/` (commit `13c8d8c`). Não repito SEN5-04 (hitbox invisível), SEN5-05 (diagonal), VIS-23
(gomos dourados), AU5-02/AU5-03 (música e bipe), FOR5-04 (abelha perde em tudo), CH5-02 (robô não chega ao chefe) nem QI5-03/VIS-26.

**Medição própria desta rodada (Playwright contra :5174, relógio falso, história, as 5 fases × 2 montarias).** Robô "parado": fica
onde nasce (`left + 220`, meio da faixa), com tiro automático, sem se mexer e sem usar o grito. A morte foi trocada por um contador
para a fase ir até o fim. "Toques" são os golpes que tirariam uma vida; o escudo do morcego aparece à parte.

| fase (ordem) | morcego: toques (+escudo) | abelha: toques | fim (morcego / abelha) | chefe: vida e tempo (morcego / abelha) | inimigos / máx. na tela / esquadrões (morcego · abelha) |
|---|---|---|---|---|---|
| `plane` (Céu de Brasa 10) | **0** (+0; na 1ª passada +1) | 3 | 60,5 / 50,6 s | Diabrete 240 em 23,8 s / 40 em 13,9 s | 32/4/7 · 37/12/2 |
| `skyroute` (Asas 2) | **0** (+1) | 8 | 37,7 / 42,7 s | — | 40/9/5 · 47/12/1 |
| `stormflight` (Asas 4) | 4 (+2), 2 deles raios | 7 | 34,7 / 34,7 s | — | 40/7/5 · 49/13/1 |
| `duskflight` (Asas 7) | 2 (+1) | **2** | 34,7 / 34,7 s | — | 56/5/10 · 61/9/6 |
| `flight` (Asas 10, rei) | 3 (+4) | 11 | 86,3 / 78,4 s | Rei das Abelhas 300 em 39,7 s / Rei dos Morcegos 60 em 31,8 s | 58/8/9 · 63/14/4 |

Para refazer: o mesmo arranque de `scripts/voo/capturar.cjs:24-45`, `sh.die = () => conta++` e `settings().autoFire = true`. As
capturas citadas como `voo/...` saem de `node scripts/voo/capturar.cjs --base http://localhost:5174 --fases duskflight,flight --pactos bat --so fase,chefe`.

---

### VOO-19 — Na rota do morcego, quem fica parado atirando vence o voo e os dois reis (novo)
- Lente: Fluxo (tédio) / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S2   Alcance: as 5 fases de voo na rota do morcego (a padrão)   Custo estimado: P
- Evidência: na tabela, o parado leva **0 toques** em `plane` (inclui o Diabrete Gigante, 23,8 s de luta) e em `skyroute`. Na fase do rei
  (`flight`), leva 3 toques e o escudo segura outros 4, contra 6 vidas no Padrão. Nunca há mais de 4 a 9 inimigos na tela. A causa é o
  leque: 3 ondas a cada 190 ms, com `vy` ±140 sobre `vx` 900 (`shmup.ts:341-346`, `mount.ts:57`). Na borda direita (~1060 px à frente),
  as faixas de fora estão a ±165 px do centro. Com o raio 16 + 28 do voador, as três cobrem ~260 dos 490 px da faixa de voo, e quem
  ondula (seno 70, `cruza` 180 px, `scripts.ts:183-185`) atravessa alguma delas. A tropa tem 1 de vida no `plane` e 2 nas outras
  (`scripts.ts:138`), então morre na entrada. O atirador da rota do morcego dá um tiro só (`fan: [0]`, `scripts.ts:252`), e só há 1 a
  3 atiradores por fase. O escudo volta a cada 12 s (`shmup.ts:19`, `:405-414`). Em `voo/duskflight_bat_3.jpg`, o leque cobre do
  y 200 ao 500 na metade direita da tela.
- Por quê: P2 e **Desafio** (GDD §6). Um shmup se joga desviando, e aqui não é preciso desviar. O final do Reino das Asas é
  "domínio" (GDD §7) e sai sem mexer o direcional.
- Proposta: (1) fechar o leque para `vy` ±70, para que mirar volte a importar sem tirar o "três ossos de uma vez"; (2) fora do `plane`,
  atirador com leque `[-0,18, 0, 0,18]` também no morcego; (3) `SHIELD_MS` de 12 000 para 20 000 durante o chefe. Teste: com o
  parado, morcego ≥ 3 toques em `skyroute` e ≥ 5 em `flight`.   Dono sugerido: mecanica

### VOO-20 — A curva do Reino das Asas sai invertida: a "mais cheia" (`duskflight`) é a mais branda (novo)
- Lente: Fluxo / Kishōtenketsu (entre fases)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `skyroute` → `stormflight` → `duskflight` → `flight`, nas duas montarias   Custo estimado: P
- Evidência: na abelha, o parado leva 8 → 7 → **2** → 11 toques. No morcego, leva 0 → 4 → 2 → 3. `duskflight` é a que tem mais inimigos
  (56/61) e é chamada de "A Revoada: a mais cheia" (`scripts.ts:93`). Só que o que fere são tiros e mergulhos, e ela tem um par de
  atiradores (`:99-100`) e um capitão de roda com diabretes, que não atiram (`:106`). `skyroute`, a 2ª do reino, tem dois pares de
  atiradores e uma pipa-capitão que fica 12 s com leque de 3 (`:68`, `:73-76`, `gunOf` C em `:250`). Em `skyroute`, 4 dos 8 toques
  da abelha vêm desse capitão, entre 32 e 39 s.
- Por quê: GDD §7. No reino de domínio cada voo tem de pedir um pouco mais. Ficar mais cheia e mais mansa ao mesmo tempo é tédio
  disfarçado.
- Proposta: em `duskflight`, pôr um par de atiradores em `t: 20,5/20,8` (y 160/470) e trocar o capitão final para `host: 'C'` com
  voadores (`who: 'V'`). Em `skyroute`, passar o `stay` da pipa-capitão para 8. Teste: o parado na abelha cresce de fase em fase.   Dono sugerido: dinamica

### VOO-21 — Atirador e voador são o mesmo bicho; o aviso do atirador tem 300 ms, menos que o piso do chefe (novo)
- Lente: P2 (ler e reagir) / Lemarchand   Camada MDA: estética
- Gravidade: S3   Alcance: as 5 fases de voo; pior na rota do morcego, em que tudo é abelha   Custo estimado: P
- Evidência: voador e atirador usam a mesma folha `${enemy}_idle`. O atirador só é 19% maior (escala 0,95 contra 0,8) e tem a cor um pouco
  mais clara (`0xffe0a0`) (`waves.ts:102-107`, `:147`). Em `rodada-5/fases/capturas/stormflight/c4.jpg`, as 4 abelhas da tela não
  mostram quem vai atirar. O único sinal é corar e inchar **300 ms** antes do tiro (`warn: 0.3`, `scripts.ts:252`; `waves.ts:205`,
  `:217-223`), com tiro a 360 px/s. No chefe, o piso de aviso é 450 ms (`beeboss.ts:13`, `MIN_WARN`).
- Por quê: P2 ("toda ameaça tem aviso antes do dano"). O jogador tem de saber de longe quem atira para escolher em quem mirar primeiro.
- Proposta: atirador com silhueta própria e sempre visível, por exemplo o acessório de elite de `variants.ts` (armadura ou elmo) ou a
  folha `_attack` parada no 1º quadro. Subir `warn` de A para 0,45 e o de C para 0,5.   Dono sugerido: estetica (com mecanica no aviso)

### VOO-13 — O grito sônico tira 3 de 240/300 do chefe e só chega nele a menos de 440 px (resto)
- Lente: Juice / Escolhas interessantes   Camada MDA: mecânica
- Gravidade: S3   Alcance: `plane` e `flight` na rota do morcego   Custo estimado: P
- Evidência: `this.boss?.blast(this.x, this.y, R, 3)` (`shmup.ts:385`), com R = 380 e acerto só a menos de `r + 60` = 440 px do
  centro do chefe (`boss.ts:321`). O chefe descansa a 200–240 px da borda direita (`boss.ts:210`) e o cavaleiro nasce e renasce a
  220/200 px da esquerda (`shmup.ts:96`, `:431`): ~840 px de distância. Para o grito acertar, é preciso voar até a metade da tela, e
  ele tira 1,25% da barra. O tiro contínuo tira 240 em 23,8 s (tabela), ~10/s, então 6 s de recarga de grito valem 0,3 s de tiro.
  O retorno (tremor, 3 aros até 372 px, rugido) continua prometendo um golpe grande.
- Por quê: o Juice tem de confirmar o tamanho da ação. Hoje o especial só serve para limpar tiros.
- Proposta: `ceil(max × 0,05)` no chefe (12/15) e acerto a `r + hitR` (o raio de acerto do desenho, 105–150 px, `boss.ts:42-44`), com
  número grande ("−12").   Dono sugerido: mecanica

### VOO-22 — A recompensa de esquadrão quase nunca sai na abelha (novo; complementa FOR5-04)
- Lente: Recompensa (Schell)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: as 5 fases na rota da abelha   Custo estimado: P
- Evidência: o parado fecha 7/5/5/10/9 esquadrões no morcego e **2/1/1/6/4** na abelha (tabela). Um esquadrão só conta com a formação
  inteira derrubada e nenhum fugindo (`waves.ts:249-252`, `:255-271`). A abelha tem tiro único a cada 260 ms (`mount.ts:58`) e
  formações de até 8–12 (`n[1]` em `scripts.ts`), então quase sempre um escapa. O prêmio dela é atirar mais rápido por 3 s
  (`shmup.ts:105-108`, `:242`), e é a única ajuda que ela tem. Quem já é o lado fraco quase nunca recebe.
- Por quê: Recompensa e PENS (competência). O FOR5-04 mede os números da montaria. Isto é o laço de recompensa que deveria compensar.
- Proposta: na abelha, contar o esquadrão com 75% derrubados (`g.down ≥ ceil(0,75 × total)`) e dar 4 s de cadência. No morcego,
  nada muda.   Dono sugerido: mecanica

### VOO-04 — Em pé (retrato), a tropa chega em metade do tempo (resto)
- Lente: Fluxo (ansiedade)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: as 5 fases de voo no celular em pé   Custo estimado: P
- Evidência: o refeito já escala o ponto de parada do atirador e do mergulho (`stopAt`/`diveAt`, `scripts.ts:153-155`), e o bote
  volta sem teleporte (`boss.ts:488-492`). Mas as velocidades de tela da tropa são fixas (`vx - SCROLL`, `scripts.ts:200`: cortejo
  −350, lança −370, debandada −450 px/s). Todos nascem a 60 px da borda (`:193`), e o jogador fica em `left + 220`. Deitado são
  1120 px até ele, ~3,2 s no cortejo. Em pé (meia tela ≈ 337) são 514 px, ~1,5 s. Não há captura de voo em retrato no pacote.
- Por quê: GDD §3 (celular em pé) e P2. Girar o aparelho não pode dobrar a dificuldade.
- Proposta: em `members()`, multiplicar `vx` por `max(0,6, half / 640)`, e nascer em `left + min(220, half × 0,33)` (`shmup.ts:96`, `:431`).   Dono sugerido: dinamica

### VOO-05 — Dá para colar na borda direita, 70 px de onde a tropa fica perigosa (resto)
- Lente: Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: as 5 fases de voo   Custo estimado: P
- Evidência: o cavaleiro vai até `right − 80` (`shmup.ts:235`). A tropa nasce em `right + 60` e passa a encostar em `right − 10`
  (`waves.ts:189`): são 70 px, ~0,2 s a 350 px/s, sem aviso do lado de entrada. Os robôs, que seguram `d`, perdem 1–2 vidas por voo
  (`robos/rel_agressivo.json`, `rel_explorador.json`: `stormflight` "feridas" 2) e o parado à esquerda perde 0 nas mesmas fases.
- Por quê: P2. Morrer para o que não estava na tela é sorte.
- Proposta: limitar a `right − 220` (ou `right − half × 0,35`) e mostrar uma seta de 300 ms na borda antes de cada `call()` (`waves.ts:127`).   Dono sugerido: mecanica

### VOO-18 — O pacote ainda não mostra o voo: 2 das 5 fases, capturas presas nos primeiros ~11 s e nenhum chefe (resto; inclui VOO-16)
- Lente: Playcentric (evidência)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: as 5 fases de voo, todas as lentes   Custo estimado: P
- Evidência: `fases/fases.txt` só tem `plane` e `stormflight`. Em `plane/c5.jpg` os pontos do HUD estão no 3º de 5, e em
  `plane/c3.jpg` ainda aparece a placa de dica, que some aos ~9,5 s (`shmup.ts:454`, `:474`). O coletor teleporta `players[0]`
  (`scripts/validar/capturar.cjs:85-97`) e avança ~1,9 s por cenário, e o voo não usa esse corpo. Nenhum dos dois chefes (Rei das
  Abelhas novo, Diabrete) foi fotografado. O tiro do jogador não aparece em nenhuma captura. A ferramenta certa existe e funciona
  contra :5174: `scripts/voo/capturar.cjs` pula a rolagem e fotografa o chefe (`:76-91`). Nos robôs (VOO-16), o voo ainda acaba em 20 s
  (progresso 38–47%, `terminou: false` nas 15 linhas de voo de `robos/rel_*.json`) e `causas` é `null`, porque `shmup.die()`
  (`shmup.ts:420-442`) não chama `deaths().add`.
- Por quê: PLANO §4. Arte, chefes, narrativa e voo avaliam o voo novo quase sem vê-lo (CH5-02 diz o mesmo do chefe).
- Proposta: no coletor, para cada fase de voo, chamar `scripts/voo/capturar.cjs --so tiro,fase,chefe --pactos bat,bee` em vez das
  c1..c5. No robô, 90 s por voo e `host.deathAt(camX, y)` em `die()`.   Dono sugerido: dinamica

### VOO-07 — O voo sem chefe dura 35–43 s (resto, agora com fecho)
- Lente: Fluxo / Kishōtenketsu   Camada MDA: dinâmica
- Gravidade: S4   Alcance: `skyroute`, `stormflight`, `duskflight`   Custo estimado: M
- Evidência: "CÉU LIMPO!" sai aos 34,7–37,7 s no morcego e 34,7–42,7 s na abelha (tabela). São 5 cenários a 150 px/s (`world.ts:6`).
  O vazio do fim, que era o problema da R4, acabou: cada roteiro fecha com um capitão (`scripts.ts:76`, `:91`, `:106`), e a fase
  espera ele cair ou ir embora (`waves.ts:283`). Sobra a duração, abaixo do "1–3 min" do GDD §3 e mais curta que o trecho antes do
  chefe em `flight` (~43 s).
- Por quê: com ~35 s não cabem ensinar, desenvolver, torcer e concluir. Cada roteiro tem só uma ideia (pipa, raio, revoada).
- Proposta: 7 cenários (≈ 48 s) nas três, com a "torção" no meio: a pipa que vira pipão duas vezes, raios em par (`BOLT_PAIR`) e a
  revoada com atiradores (VOO-20). Mexer junto em `scenery-math.ts` (o `HANDOFF.md` pede isso).   Dono sugerido: dinamica

### VOO-23 — O leque do morcego enche a tela de crescentes claros (novo)
- Lente: Juice (sem esconder a leitura)   Camada MDA: estética
- Gravidade: S4   Alcance: as 5 fases na rota do morcego   Custo estimado: P
- Evidência: 3 crescentes a cada 190 ms a 900 px/s, que crescem até 1,3× (`shmup.ts:342-345`), dão ~18 na tela o tempo todo. Em
  `voo/duskflight_bat_3.jpg` e `voo/flight_bat_chefe6.jpg`, eles cobrem a metade direita, onde a tropa entra. Os tiros inimigos
  quentes (bolas de fogo) ainda se leem. Na tempestade, o crescente azul-claro tem o tom da chuva (`rodada-5/fases/capturas/stormflight/c4.jpg`).
- Por quê: GDD §6 (o juice sustenta "sem atrapalhar a leitura"). O tiro do jogador deve ser o elemento mais calmo da tela.
- Proposta: alpha 0,7 a partir de 300 ms de voo e escala final 1,0. Com o VOO-19 (leque ±70), o volume já cai pela metade.   Dono sugerido: estetica

### VOO-24 — `shmupDensity` e `shmupSeed` não valem mais; a tempestade promete "ondas mais juntas" (novo)
- Lente: Ludonarrativa (texto × jogo)   Camada MDA: mecânica
- Gravidade: S4   Alcance: `skyroute` (0,9), `stormflight` (1,25), `duskflight` (1,4)   Custo estimado: P
- Evidência: com roteiro, `FlightSquad` ignora `density` e `seed` (`waves.ts:70-72`; só `planWaves`, `:76-93`, os usa). As fases ainda os
  declaram (`level.ts:3028-3029` e as vizinhas). A introdução da tempestade diz "As ondas de inimigos vêm mais juntas"
  (`fases/dossie/stormflight.md`), mas ela tem 40 inimigos no morcego, o mesmo que `skyroute`, e a mesma rolagem (tabela).
- Por quê: o texto promete uma regra que o jogo não cumpre, e quem afinar a fase pela densidade não muda nada.
- Proposta: tirar os dois campos das 3 fases (ou fazer `density` multiplicar o `n` do roteiro) e trocar a frase por "raios caem
  onde você está: olhe o céu".   Dono sugerido: dinamica

---

## O que está bom (não estragar)

1. **Um roteiro por fase, com identidade** (`flight/scripts.ts:48-125`): debandada sob a sombra do Diabrete, pipas, olho da tempestade,
   revoada e corte do rei. As ondas casam com a música e o cenário (`waveAt`, `scenery-math.ts`). VOO-08/09 da R4 estão resolvidos.
2. **O raio da tempestade é a regra do mundo jogando**: aviso de 1000 ms com faixa que enche (`scenery-math.ts:19`,
   `scenery.ts:140-147`), mirado no jogador. Na medição, 2 dos 4 toques do parado na tempestade foram raios: é o único voo em que
   ficar parado custa. O raio derruba a tropa também (`scenery.ts:162`).
3. **Chefes justos**: aviso de no mínimo 450 ms, brecha de 700 ms ou mais depois de cada padrão (`boss.ts:423-426`), ficha de geração que
   cancela o padrão na troca de parte e na morte (`:172-175`, `:221-234`, `:376-386`), e trégua total na queda (`:368-372`). O VOO-14
   está resolvido: `bossDefeated()` liga `done` e `hits()` para de ferir (`shmup.ts:193-196`, `:402`).
4. **Falas no voo destravadas** (VOO-17): saem a `4000 + cenário × 8000` ms, ancoradas no cavaleiro e esperando os raios
   (`GameScene.ts:1847`, `:1858`, `:1876-1879`).
5. **Entrada justa e tiro que não se perde**: ninguém é acertado nem fere fora da tela (`waves.ts:189`), há 2 s de respiro no começo
   (`shmup.ts:101`), o toque de tiro fica guardado por 120 ms (`:239-243`) e o mergulho avisa com "!" e pausa de 0,6 s (`waves.ts:229-246`).
