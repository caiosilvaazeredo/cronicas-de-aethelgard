# Rodada 3 — qa-dificuldade (curva de dificuldade)

Lentes: Fluxo (Csikszentmihalyi) e PENS (competência). Fontes: `validacao/qualidade/rodada-3/robos/rel_*.json`
(3 robôs × 132 fases, 20 s por fase, coleta no commit 7212a3c), comparados com `validacao/qualidade/rodada-2/robos/`,
mais `fases/dossie`, `fases/capturas` e o código **atual** (working tree depois de 34ff4c9 e 40ddceb). Não rodei o jogo.
Contas de alcance com `JUMP_V 580`, `GRAVITY 1500` (`dados.json`), corrida 240 px/s, pique 384 px/s e corpo de 30 px:
um pulo andando que pousa 64 px acima cobre **154 px**. Um vão de N tiles pede `N·64 − 30` px.

**Não repito** o que a rodada 2 fechou: R2-09 (primeiras telas de `shore`, `road`, `wreck` e `forgegate`, além do robô
que pula andando), R2-10 (Maré e Forja na água), R2-11 (chefe volta ao começo da parte). DIF2-05 e DIF2-06 estavam no
backlog e **continuam abertos no código**. Por isso voltam aqui com dados novos (DIF3-05 e DIF3-07).

## Leitura rápida: rodada 2 → rodada 3 (mortes / progresso médio por mundo, 10 fases cada)

| Mundo | agressivo | cauteloso | explorador | Fase mais dura (as três) |
|---|---|---|---|---|
| Maré (1) | 50 → **40** / 40% | 38 → 30 | 26 → **23** / 51% | `reef` 7/6/5 |
| Pradaria (2) | 28 → 23 / 64% | 40 → 29 | 18 → 16 / 62% | `boneyard` 5/4/2 |
| Lagoa | 42 → 36 | 33 → 29 | 26 → 20 | `lizardvillage` 4/3/4 |
| Teias | 33 → 26 | 2 → 2* | 30 → **10** / 60% | `cocoons` 4/0/3 |
| Forja | 45 → 40 | 27 → 23 | 20 → 19 | `magma` 5/5/2 |
| Bosque | 38 → 29 | 32 → 29 | 30 → 16 | `acorngun` 4/3/4 |
| Minas | 33 → 23 | 22 → 18 | 28 → 19 | `treasury`, `goblinking` |
| Céu | 18 → 14 | 25 → 18 | 15 → 10 | `cloudcastle` 4/5/2 |
| Reino (pacto) | 14 → 18 | 16 → 16 | 19 → 17 / 30% | `wingcastle` 4/3/5, `wingguard` 4/3/4 |

\* O cauteloso fica parado nas Teias (ver DIF3-02).

- 0 erros de página nas 396 execuções. `erros.txt` traz só um 404 de recurso.
- Meta do PLANO §6 para o explorador (parado ≥ 8 turnos com < 15%): só as 5 fases de voo (`plane`, `skyroute`,
  `stormflight`, `duskflight`, `flight`). É de propósito, porque a rolagem não muda o x. Meta cumprida.
- Meta "cauteloso ≤ 2 mortes por fase nos mundos 1–2": falha em **12 de 20** fases. 51 das 59 mortes são "golpe". Pelo
  DIF3-02, parte disso é o robô. Com o explorador como medida, passam de 2 mortes `reef` 5, `sharkking` 4, `gun1` 5
  (ele não segura o tiro), `wreck`, `undersea`, `masts` e `gnollking` 3.
- A curva continua invertida: a Maré segue sendo o mundo que mais mata o explorador (23, contra 10–20 dos outros) e
  empata com a Forja no agressivo (40). O que sobra do excesso está quase todo no `reef` (DIF3-01).

---

### DIF3-01 — Recife (`reef`) c0: pouso com dois corais que matam na hora, maré que cobre o chão e salto que pede pique
- Lente: Fluxo (ensino nos mundos 1–2) / PENS (competência)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `reef` (9ª da Maré) e a curva do mundo 1   Custo estimado: P (dados)
- Evidência:
  - Robôs: é a **única fase do jogo em que os três morrem 5 vezes ou mais**: agressivo 7 (`hot` 640: 4), cauteloso 6
    (640: 5), explorador 5. Na rodada 2 eram 7/5/4, então R2-09 e R2-10 não mexeram nela. É o pior número da Maré nos três
    perfis, e a fase seguinte é o rei.
  - `src/game/level.ts:1374-1418`: o c0 tem chão `[[0,5,0],[5,3,1],[10,4,0],[16,4,1]]` e corais `[0,11,0]` e `[0,13,0]`.
    Os dois ficam **na plataforma de pouso** de 4 tiles (x 640–896, centros 736 e 864).
  - `src/game/sea.ts:435-445`: coral é `killPlayer` (morte na hora, sem dano parcial) com `|dx| < 26`. Para não pisar no
    coral do tile 13, o jogador tem de decolar com x ≤ 838. O pouso no h1 do tile 16 pede x ≥ 1009, ou seja, **171 px
    subindo 64**. Andando, o pulo cobre 154 px: só passa com pique ou pulo duplo, na 1ª tela.
  - Maré `{ high: 70, hold: 5000, move: 2000 }` (`level.ts:1380`) e `level.ts:3617` (`deathY = DEATH_Y − tide`): na maré
    cheia a água fica em 438. O chão h0 (472) fica 34 px debaixo d'água durante ~7 s de cada ciclo de 14 s. O pouso entre
    os corais é h0, então **some** metade do tempo.
  - Três regras juntas na 1ª tela, sem tela de ensino: maré que cobre o chão, coral que mata e salto com pique. Na
    Maré, o coral só tinha aparecido no `undersea` (outra regra, nadando).
- Por quê: GDD §7 (mundos 1–2 ensinam; cauteloso ≤ 2) e P2 (morrer é culpa do jogador). Aqui o jogador morre sem saber
  qual das três regras o matou. O pico do mundo 1 cai na fase anterior ao rei, e não no rei.
- Proposta (`level.ts`, só o c0 do `reef`):
  - Tirar o coral `[0, 13, 0]` (o `[0, 11, 0]` fica para ensinar). Com o pouso livre, a decolagem vai até 896, e o salto
    de 98 px para o h1 sobra com folga (154 px).
  - Opcional: passar o coral tirado para o c1, sobre o h0 `[6,5,0]`, por exemplo `[1, 9, 0]`, que hoje já tem um coral
    perto: assim o mundo ainda "torce" o coral depois de ensinar.
  - Aceite: `reef` com explorador ≤ 3 mortes e cauteloso ≤ 3. Maré no explorador ≤ 21 (fecha o aceite de R2-09, que pedia
    ≤ 22 e deu 23).
  Dono sugerido: dinamica

### DIF3-02 — O robô cauteloso não mede o jogo: distância com sinal e aranhas penduradas o deixam parado ou cego
- Lente: Playcentric / PENS (a meta precisa medir o jogo)   Camada MDA: dinâmica (ferramenta)
- Gravidade: S2   Alcance: a meta "cauteloso ≤ 2 nos mundos 1–2" do PLANO §6 e o aceite das mudanças de curva   Custo estimado: P
- Evidência:
  - `scripts/bots/bot.cjs:34`: `near = Math.min(near, Math.abs(dx) * Math.sign(dx))`. Isso é o `dx` **com sinal**, e o
    `min` pega o inimigo **mais para trás**. Com qualquer inimigo vivo atrás, `near` fica negativo e grande, e
    `Math.abs(st.near) < 170` (`:51`) **ignora o inimigo da frente**: o robô entra no golpe sem defender.
  - O teste usa só a distância horizontal. As aranhas penduradas (`hangers`) contam como inimigos
    (`src/scenes/GameScene.ts:1243`). O robô para a ~128 px de uma aranha que está no teto, defende e golpeia o ar para
    sempre. Por isso fica parado 14–17 turnos com **2%** em `cave` (`level.ts:349`, `hangers: [6]`), `nest` (`:642`,
    `[4,11,16]`), `cocoons` (`:1764`, `[4,16]`), `queen` (`:661`, `[6,12,17]`) e `princes` (`:930`, `[8,14]`). Nessas
    mesmas fases o explorador faz 55–72%.
  - Resultado: Teias aparece com "2 mortes" no cauteloso (é o robô parado) e os mundos 1–2 com 51 de 59 mortes por golpe.
    A meta §6 não separa a fase do robô.
- Por quê: sem uma medida confiável, a rodada mexe em fases sem defeito ou aprova mudanças sem prova (Playcentric).
- Proposta (`scripts/bots/bot.cjs`, `state()` e `cauteloso`):
  - `near` = menor `dx` **positivo** (inimigo à frente), ignorando inimigos com `|e.f.feet − pl.feet| > 120` e os que
    estão pendurados (`s.hangers.some(h => h.f === e.f && h.state !== 'free')`).
  - Se ficar 6 turnos seguidos defendendo sem o `near` mudar, dar um passo à frente.
  - Aceite: cauteloso com progresso ≥ 20% em `cave`, `nest`, `cocoons`, `queen` e `princes`.
  Dono sugerido: dinamica (ferramenta do coletor)

### DIF3-03 — Agressivo: a leitura do vão chega tarde no pique; o aceite do `forgegate` mede o robô
- Lente: Playcentric   Camada MDA: dinâmica (ferramenta)
- Gravidade: S3   Alcance: as mortes de "água" do agressivo em todos os mundos (Maré 27, Lagoa 26, Forja 29)   Custo estimado: P
- Evidência:
  - `forgegate` c0 já está como o R2-09 pediu (`level.ts`, `[[0,7,0],[9,5,1],[16,4,0]]`, sem inimigos): vão de 2 tiles
    subindo 64, que pede 98 px de 154 possíveis. Cauteloso e explorador **não morrem mais no c0**. As mortes deles agora
    estão em x ≥ 1280. Mesmo assim o agressivo morre **5 vezes na lava em x 320–640**, e o aceite de R2-09 ("≤ 3") não
    fecha.
  - `bot.cjs:42-48`: o agressivo corre com Shift (384 px/s) e lê o estado uma vez por turno (~350–530 ms: 120 + 150 ms e
    30% de 260 ms). Entre duas leituras ele anda 135–200 px. `gap` olha só `x + 70` (`:36`), uma janela de 0,18 s. Em
    ~55% das vezes, a leitura cai antes ou depois da janela, e o robô entra no vão.
- Por quê: o mesmo erro da rodada 2 (DIF2-01), agora só no agressivo. Ele infla a "água" e esconde os vãos que são mesmo
  difíceis.
- Proposta: em `state()`, devolver `gapIn` = distância até o primeiro `!isGround` entre `x + 32` e `x + 224` (passo de
  16). No agressivo, pular quando `gapIn < 150`. Aceite: agressivo no `forgegate` ≤ 2 mortes de lava em x < 1280.
  Dono sugerido: dinamica (ferramenta do coletor)

### DIF3-04 — Solo: Fácil, Padrão e Difícil só mudam vidas; o coop já muda a janela do contra
- Lente: Fluxo (desafio ajustável) / PENS (competência)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todo o modo história (130+ fases)   Custo estimado: P
- Evidência:
  - `src/game/progress.ts:456-461`: `deathLimit` devolve 10/6/3. O resto da campanha não lê `getDifficulty()`. As únicas
    outras diferenças são `boss.ts:93-95` (`refillHp`: no Difícil o rei volta com a vida cheia) e `shamanboss.ts:31`.
  - `src/game/Fighter.ts:47`: `PARRY_MS = 170` igual nas três.
  - No coop, a dificuldade já mexe na habilidade: `src/game/coop.ts:220-224` (`BAL`: balão 600/480/360 f) e `:267`
    (`PARRY` 14/10/8 f = 233/167/133 ms).
  - As mortes são de leitura e tempo (golpe, coral, água), e não de vidas. Em `reef`, `magma` ou `wingguard`, 10 vidas no
    Fácil só adiam o "A FASE RECOMEÇA".
- Por quê: no Fácil, o jogador que ainda não domina o contra (P2) não recebe ajuda, só mais tentativas. Isso é ansiedade
  com mais vidas, não um desafio do tamanho da habilidade. A rodada 2 deixou isso no backlog (DIF-04, A11Y-02 restante).
- Proposta (mínima, dentro da meta §6 de 150–200 ms): `PARRY_MS` por dificuldade, **200 / 170 / 150** (Fácil / Padrão
  / Difícil), lido de `getDifficulty()` em `Fighter.ts:337`, como o coop faz. O versus e a Oficina ficam em 170. O texto
  do botão em `SlotsScene.ts:24-26` diz "10 vidas · contra mais fácil". Aceite: teste de unidade com a janela por
  dificuldade; `sensacao.json` `contra_janela_ms` = 170 no Padrão.
  Dono sugerido: mecanica

### DIF3-05 — Sem vidas, a fase volta ao cenário 1, inclusive com o rei a uma parte do fim (DIF2-05 continua aberto)
- Lente: Fluxo (punição do tamanho do erro)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 10 fases com rei, 7 fases-portão de 5–8 cenários e o coop (4 fases)   Custo estimado: M
- Evidência:
  - `src/scenes/GameScene.ts:3644-3651`: na última vida, "A FASE RECOMEÇA" e depois `restartMatch()`. `:1176-1183`:
    `restartMatch` só guarda `finalePhase`. O `resume` que DIF2-05 propôs não existe.
  - As fases mais longas são justamente as mais duras: `wingguard` (8 cenários, `level.ts:3035`) e `cloudcastle` (7,
    `:2819`), com explorador em 11–12% e 2–4 mortes nos primeiros 2 cenários. No Difícil (3 vidas), perder no c6 devolve
    ao c0 com todos os portões fechados de novo (`clearToAdvance`).
  - O coop faz o mesmo: `src/game/coopscene.ts:779-781` ("De novo, do começo da fase") e `:370-373` (`host.restart()`).
    Na arena do Troll, o chefe volta com a vida cheia, embora o próprio coop guarde a parte numa queda simples
    (`coopboss.ts:408-411`).
- Por quê: repetir cenários já vencidos para tentar de novo o trecho difícil dá tédio, não desafio.
- Proposta: a do DIF2-05 (`restartMatch(resume?)`, com `resume = screenCount − 1` quando o rei já começou, fora do
  Difícil). Para fases de 6 ou mais cenários, recomeçar na metade se `this.screen ≥ n/2`. No coop, no `gameOver` da
  arena (`coop_boss`), recomeçar com `onWipe` (guarda a parte) no Fácil e no Padrão. Aceite: teste com `restartMatch(last)`
  começando na arena, com vidas cheias.
  Dono sugerido: dinamica

### DIF3-06 — Coop: o Fácil do Troll do Vau perde na 1ª tentativa em 83% das duplas
- Lente: Fluxo / PENS (competência da dupla) / pilar C3 do coop   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `coop_boss` (fim da campanha coop), Fácil e Padrão   Custo estimado: P
- Evidência:
  - `docs/coop/MECANICAS.md:463-464` (`attemptsToWin`, 100 duplas): Fácil leva **2,4 tentativas** em média e vence na 1ª em
    **17%** dos casos. Padrão leva 3,8 e vence na 1ª em 3%. Cada tentativa é um `gameOver` (`coopbalance.ts:310`), ou seja,
    as **12 vidas** do Fácil gastas.
  - `coopbalance.test.ts:10-13` trava essa faixa (Fácil 1,7–3,2), então ninguém consegue deixar o Fácil mais fácil sem
    quebrar o teste.
  - Robôs da rodada (`rel_cauteloso.json`, `coop_boss`): 4 mortes por golpe e 29% de progresso. Mas eles jogam a fase
    sozinhos, ver DIF3-08.
- Por quê: o Fácil do coop é a porta de entrada de quem joga com uma criança ou um iniciante (GDD §3: 10+ anos; C3 "errar
  custa, mas não expulsa"). Perder 12 vidas e voltar com o chefe cheio na 1ª vez quebra a sensação de competência da
  dupla.
- Proposta: com DIF3-05 (gameOver da arena guarda a parte no Fácil e no Padrão), rodar de novo `attemptsToWin` e
  atualizar a tabela. Meta no Fácil: vence na 1ª tentativa em ≥ 40% e média ≤ 2,0. Se não chegar, `BOSS_HP.easy`
  28 → 24 (`coop.ts:268`). A faixa do teste muda junto.
  Dono sugerido: dinamica

### DIF3-07 — Fases-portão: 7 com o mesmo molde, todas no fundo da curva, e duas fora do lugar
- Lente: Fluxo ("pico só no rei") / Koster (padrão repetido)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `lizardvillage`, `gnomevillage`, `treasury`, `magma`, `cloudcastle`, `wingcastle` e `wingguard`   Custo estimado: P
- Evidência:
  - Explorador nas sete: progresso **11–18%** e 2–5 mortes. São as piores marcas de cada mundo fora o voo. Agressivo, o
    mesmo: 11–18%.
  - `level.ts:2673-2677`, `:2824-2827`, `:2934-2938` e `:3040-3043`: os cenários c0–c3 têm **o mesmo chão** em todas
    (`[[0,20,0]]` + `[6,3,3]`, `[[0,6,0],[8,4,1],[14,6,0]]`, `[[0,20,0]]`, `[[0,5,0],[7,6,1],[15,5,0]]`). Só a lista de
    inimigos muda: a dificuldade vem apenas de quantos inimigos o portão prende.
  - **Fora do lugar** no Reino das Asas: `wingcastle` é a 3ª fase (`areas.ts:135`) e a que mais mata no mundo (explorador
    5 / 17%). Logo depois vêm `wingkey` (0 / 95%), `wingwinds` (0 / 70%) e `winggun` (1 / 57%). O mesmo molde volta na 9ª
    (`wingguard`, 4 / 11%). No Céu, `cloudcastle` é a 7ª e a mais dura (explorador 2 / 12%, cauteloso 5 mortes em x
    0–320); depois dela vem `skykey` (0 / 95%).
  - DIF2-06 (tirar 1 inimigo comum do c3 e 1 do c4 nas quatro primeiras) continua sem aplicação (`level.ts:2676-2677`
    ainda tem `[12,'lizard']` e `[16,'lizard']`).
- Por quê: o pico cai antes do rei (fases 9) ou no começo do mundo (`wingcastle`). O jogador aprende que "castelo" =
  "parede de inimigos", e não uma regra nova do mundo.
- Proposta:
  - Aplicar DIF2-06 como está.
  - `wingcastle` (3ª): c1 `[10,'wing_fast']` → `[10,'wing']` e c4 sem `[13,'wing_fast']`. Ela passa a ensinar o portão,
    e `wingguard` fica como o pico.
  - Aceite: explorador com progresso ≥ 25% e ≤ 3 mortes nas sete, e `wingcastle` com menos mortes que `wingguard`.
  Dono sugerido: dinamica

### DIF3-08 — Metade do Reino das Asas e todo o coop ficam sem medida de dificuldade
- Lente: Playcentric   Camada MDA: dinâmica (ferramenta)
- Gravidade: S3   Alcance: 5 fases de voo (`plane`, `skyroute`, `stormflight`, `duskflight`, `flight`) e `coop_1..3`/`coop_boss`   Custo estimado: P
- Evidência:
  - Voo: progresso 0% nos três robôs, com 1–2 mortes em 20 s, porque `bot.cjs:37` mede `pl.x` e a rolagem é a câmera do
    `ShmupSystem` (`src/game/shmup.ts:196`, `camX`). O "domínio" do GDD §7 (voo) não tem nenhum número. O Reino aparece
    com 30% de progresso médio só porque 5 das 10 fases dão 0.
  - Coop: `bot.cjs:97` abre `coop_*` com `mode: 'story'` e um jogador. As fases pedem passe e degrau (`coopLevels.ts:41-60`,
    paredão h5 "só a aranha sobe"). `coop_1` com cauteloso parado 13 turnos em 9% e `coop_boss` com 4 mortes medem um
    jogo que não existe. Os robôs de dupla (`scripts/coop/`, `docs/coop/TESTES-v1.md`) não entram no pacote.
- Por quê: sem números, a rodada não vê picos no voo nem no coop, que são os modos mais novos.
- Proposta:
  - Em `state()`, quando `s.shmup` existe, devolver `x = s.shmup.camX`, e no relatório guardar também `tempoVivo`.
  - Tirar `coop_*` do `bot.cjs` e juntar ao pacote o resumo dos robôs de dupla de `scripts/coop/`.
  - No PLANO §6, escrever a lista "de propósito" da meta do explorador (as 5 de voo, até o item 1 entrar).
  Dono sugerido: dinamica (ferramenta do coletor)

---

## O que está bom (não estragar)

1. **R2-09 funcionou para quem pula direito**: o `shore` foi de 7/5/2 para 4/2/1 mortes, sem morte em x < 1280 no
   cauteloso e no explorador. O c0 do `forgegate` agora é limpo para cauteloso e explorador, e o `crabs` deu 0 mortes e 95% no
   explorador. As primeiras telas ensinam uma coisa por vez.
2. **A queda geral de mortes sem achatar a curva**: o explorador foi de 212 para 150 mortes nos 9 mundos, e as fases de
   descanso (`key*`, `farm`, `eggs`, `anvil`, `skykey`, `wingkey`) continuam em ~95% com 0 mortes, entre as fases mais
   pesadas. Esse ritmo de tensão e alívio é bom.
3. **Checkpoint por avanço** (`GameScene.ts:1440-1447`, a cada 320 px de chão, e nunca em chão que a maré cobre) e
   `safeSpawnX` (`:2576-2597`): nenhuma fase mostra morte em série no mesmo ponto de volta fora dos portões.
4. **O primeiro cenário do jogo não tira vidas** (`progress.ts:457`, `level === 0`): bom para quem nunca jogou.
5. **O coop já tem dificuldade de verdade** (janela do contra, tempo do balão e raio de reanimar por nível, em
   `coop.ts:218-268`) e calibra o chefe com uma dupla simulada que aprende (`coopbalance.ts`). Esse é o modelo para o DIF3-04.
