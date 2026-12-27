# Achados — mp-versus-partidas (rodada 2)

Código: commit `7212a3c` (congelado). Lentes: PENS (competência e relação), Habilidade vs. Sorte (Schell), cabo de guerra do Nidhogg.
Fontes: código, `docs/coop/*.md` e as capturas de `validacao/multiplayer/rodada-2/capturas/telas/`. As 28 telas são de menus
(`online_paisagem.jpg`, `loadout_paisagem.jpg`…): **continua sem nenhuma captura nem medida de partida jogada** (Versus ou coop).
Os números abaixo são contas feitas com as constantes, como na rodada 1.

Já resolvido na rodada 1 e **não repetido**: V7 (Osso Teimoso uma vez por vida no Versus, `GameScene.ts:2303-2313`, `Fighter.ts:91,972`;
VENTANIA contra quem tem a vez a 70 px/s, `GameScene.ts:1934,1956-1981`), V4 (fim justo, W.O., partida anulada), V5 (espera com saída).

Sobre o coop online: o desenho de `docs/coop/ARQUITETURA.md` §6 **já está em boa parte no código congelado** (`match.ts:28-70`
`mode`/`coop`/`room`, `OnlineScene.ts:36-48,280-400` seletor VERSUS/COOP, `GameScene.ts:985-1000` fim, `:1092-1098` recomeço com a
mesma sessão, `:4185-4210` falas de "sumiu/voltou"). Por isso os achados MPP-01 a MPP-05 apontam o arquivo e a linha de hoje.

## Pendentes da rodada 1 (conferidos no `7212a3c`, continuam valendo, sem repetir o texto)

| ID | Situação no código de hoje | Prioridade nesta lente |
|---|---|---|
| VP-01 CPU não persegue quem passou | igual: `cpu.ts:59-65`; `CpuWorld` sem `leader` (`GameScene.ts:1046-1053`) | 1ª do Versus local |
| VP-05 Chuva de ossos | igual: `chance(dt * 3)`, aviso 650 ms, mata e troca a vez (`GameScene.ts:1989`, `:2013-2016`) | 2ª |
| VP-06 Lados e item do meio | igual: `nextRound()` (`GameScene.ts:1084-1085`) mantém os lados; ilha de 3 tiles do P2 (`level.ts:311`) | 3ª (liga com MPP-08) |
| VP-08 Ajudante | igual: `chance(0.25)` (`:1947`), 8 criaturas com 3 de tiro (`:1901`), 12 s (`:1922`) | 4ª |
| VP-03 Martelo, VP-09 Capa, VP-10 poderes, VP-07 tiro | iguais (`:3574-3583`, `:2600`). Só no Versus local: o online não tem poderes (`match.ts:275`, `loadouts: [[], []]`) | depois de medir |
| VP-11 Ponto decisivo / morte súbita, VP-12 medição | não existem (`series.ts` sem tempo; nenhum `__versusLog`) | ver MPP-09 |

---

### MPP-01 — Coop online: a sessão acaba a cada fase vencida; "jogar de novo" repete a mesma fase
- Lente: Ritmo da sessão / PENS (relação)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: todo coop online (campanha de 4 fases)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `GameScene.ts:993-1000`: vencida a fase, cada aparelho chama `leaveOnline(this, { key: 'coop', … })` em 2,6 s, e
  `online.ts:75-81` fecha a partida (`active?.leave()`). Para a fase seguinte, um cria sala de novo, manda o código, o outro entra
  (meta do PLANO: ≤ 4 / ≤ 3 cliques **por fase**). E mesmo que o fluxo ficasse na cena, `maybeRematch()` (`match.ts:310-312`) repete
  `lastLevel`/`lastMode`, ou seja, a **mesma** fase. As fases duram 47–97 s com os robôs e 120–160 s de referência
  (`docs/coop/TESTES-v1.md:32-34,210-212`): na campanha de ~8 min a dupla passa mais tempo refazendo sala que jogando o
  "Ten" e o "Ketsu". Depois da queda da dupla, ao contrário, a sessão continua (`restartMatch`, `:1092-1098`): isso está certo.
- Por quê: a relação (PENS) do coop online é a sequência "mais uma fase"; cortar a dupla em cada vitória faz o meio da campanha
  parecer o começo de novo.
- Proposta: no coop online, a vitória não sai da cena: mostra "PASSARAM OS DOIS!" e o botão **PRÓXIMA FASE** (os dois apertam →
  `rematch()`; o anfitrião manda `start(coopIndex(next), lastDelay, { mode: 'coop', coop: { level: next, diff } })`, com
  `next = COOP_LEVEL_IDS[i + 1]`). O convidado já aceita esse `start` (`match.ts:210`: os dois pediram revanche), e o `saneMode`
  já valida a fase. Depois do `coop_boss`: os dois vão para o final e o mapa. Mesmo mecanismo, um extra: depois da 2ª queda da dupla
  na mesma fase, oferecer **CONTINUAR NO FÁCIL** (os dois confirmam; `start` com `diff: 'easy'`). Aceite: e2e com `linkPair` vence
  `coop_1` e entra em `coop_2` sem nova sala, 0 diferenças de estado.   Dono sugerido: mp-melhoria-versus (`match.ts`, `GameScene.ts` só o ramo online do `coopWin`)

### MPP-02 — Coop online: o convidado não ganha nada — nem fase marcada, nem o final da campanha
- Lente: PENS (competência e recompensa) / Justiça entre os dois   Camada MDA: estética (recompensa)
- Gravidade: S2   Alcance: todo coop online, assento 1   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `GameScene.ts:863` (`save: !this.net || this.net.seat === 0`) e `coopscene.ts:550` (só marca com `this.save`); o comentário
  de `GameScene.ts:995-996` confirma: "Só o assento 0 salvou… o assento 1 só volta ao mapa dele". `justDone` só vai para o assento 0
  (`:998`), e o final da campanha só aparece com `justDone === 'coop_boss'` (`CoopScene.ts:178`): **quem entrou na sala derrota o Troll
  e não vê o final**. Além disso, a sala só oferece as fases liberadas no save de quem criou (`OnlineScene.ts:40-44`), então o
  convidado nunca avança para poder criar a sala depois.
- Por quê: os dois fizeram o mesmo esforço; a vitória é um evento determinístico que os dois aparelhos viram no mesmo quadro.
  Tirar a recompensa de um deles quebra o pilar de "dupla" e cria o incentivo errado ("sempre crio eu").
- Proposta: os dois salvam a fase vencida no **próprio** `coopsave` (`save: true` nos dois; a dificuldade continua sendo escolha de
  quem criou) e os dois recebem `justDone` — o assento 1 vê o final depois do troll. O tempo do recorde é o mesmo nos dois (quadros
  da simulação). Aceite: e2e com `linkPair`: depois de vencer `coop_1`, o `coopsave` do convidado tem `done: ['coop_1']`.
  Dono sugerido: mp-melhoria-versus (só a linha do `save` e do `data` em `GameScene.ts:863,998`)

### MPP-03 — Coop online: as janelas curtas não descontam o atraso de comando (passe perfeito 8 f, contra no troll 8–10 f)
- Lente: PENS (competência) / Justiça de tempo   Camada MDA: mecânica
- Gravidade: S2   Alcance: coop online com atraso ≥ 5 quadros (ida e volta ≥ ~110 ms), sobretudo no Difícil   Custo estimado: P–M   Custo de desempenho: por quadro, 2 contadores
- Evidência: atraso de comando de 3 a 10 quadros (`match.ts:92-99`, `delayFor`): o botão apertado no quadro N só entra na simulação em
  N + atraso. Passe perfeito exige `reservePressedAgo <= PERFECT_F` (8 f) **no quadro da pegada** (`coop.ts:241,573`); contra no troll
  exige `attackAgo <= PARRY[diff]` (Fácil 14, Padrão 10, Difícil 8 f) **no quadro da pancada** (`coop.ts:267,728`). As duas janelas
  só olham para trás: quem aperta quando vê o osso chegar ou a clava descer chega `atraso` quadros tarde. Com atraso 6 no Difícil, o
  contra só sai apertando 6 a 14 quadros **antes** do que a tela mostra; com atraso 8 sobram 0 quadros de folga se o jogador aperta
  no impacto. No local o atraso é 0 e tudo bate com a calibração (`MECANICAS.md` §6.1).
- Por quê: a dupla treinada no local "esquece" de pegar perfeito e de contra-golpear no online, e a culpa parece dela; no chefe
  (contra = abertura de 120 f, `STUN`) isso vira uma luta bem mais longa e mais quedas da dupla.
- Proposta: no coop online, uma tolerância `late = min(delay, 6)` quadros, combinada pelo `start` (os dois já têm o mesmo `delay`):
  (a) passe: se a pegada não foi perfeita mas RESERVA entra até `late` quadros depois, conta como perfeita (sobe a proteção de 30 para
  60 f e soma `perfectCatches`); (b) troll: o impacto fica pendente `late` quadros (`pendingHit[p]`) e vira contra se ATACAR entrar
  nesse intervalo; senão aplica o dano. No local `late = 0` (nada muda). Determinismo: só usa `delay` do `start` e contadores do
  `CoopState` (entram no `hashCoop`). Aceite: teste em `coop.test.ts` com `late = 6`: RESERVA 4 quadros depois da pegada → perfeita;
  ATACAR 5 quadros depois da pancada → `bossParry`. Obs.: o contra do Versus (`PARRY_MS` 170 ms, `Fighter.ts:47,337`) sofre o mesmo,
  mas igual para os dois lados; medir a taxa de contras online antes de mexer.   Dono sugerido: coop-programador-jogo (`coop.ts`) + mp-melhoria-versus (passar `delay`)

### MPP-04 — Coop online: sem pausa e com o mesmo corte de 30 s do Versus; a fase inteira se perde
- Lente: Ritmo / PENS (relação)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: coop online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: ARQUITETURA §6 item 4 decide "não pausar" no online. Sem comandos do amigo o passo fixo para nos dois; a fala de "sumiu"
  sai aos 2,5 s (`GameScene.ts:149,4196-4203`) e a regra do Versus encerra a partida aos 30 s (`session.ts:31`, `WAIT_DROP_MS`); o
  fim de partida do coop volta os dois ao menu (`GameScene.ts:4166-4167`). No Versus 30 s é justo (rodada de ~1 min); no coop são
  2–3 min de fase e, no chefe, a vida do troll.
- Por quê: atender a porta numa fase de 3 min não deveria desfazer a dupla. E como o lockstep já congela os dois, a "pausa" existe de
  fato — só falta dizer que é pausa e não queda.
- Proposta: no coop online, o menu de pausa manda `{ t: 'away' }` pelo `ctrl` (que já existe, `match.ts:22-23,226-230`) e para de
  mandar comandos: o outro vê "BOLOTA PAUSOU · [ESPERAR] [SAIR]" no lugar de "não responde"; enquanto `peerAway` for verdadeiro, o
  corte sobe de 30 s para 180 s. Queda real (sem `away`) continua com 30 s. Aceite: teste de unidade do `waitStage` com
  `peerAway` → 'ask' sem 'drop' até 180 s.   Dono sugerido: mp-melhoria-versus (`session.ts`, `UIScene.ts` faixa)

### MPP-05 — Coop online: quem cria a sala é sempre Pico (lança, perto) e quem entra é sempre Bolota (tiro em arco)
- Lente: Escolhas Interessantes / PENS (autonomia)   Camada MDA: mecânica
- Gravidade: S4   Alcance: coop online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: personagem pelo assento (ARQUITETURA §3.2: Pico = assento 0, Bolota = assento 1; `GameScene.ts:4194`,
  `who = me === 0 ? 'pico' : 'bolota'`). Os papéis são bem diferentes (`MECANICAS.md` §7: alcance ~70 px contra bolota em arco a cada 30 f).
- Por quê: o jogador mais fraco costuma preferir Bolota (atira de longe); hoje ele só consegue isso pedindo para o outro criar a sala.
- Proposta: linha "PAPEL: PICO / BOLOTA" na sala de quem cria (ao lado da dificuldade, `OnlineScene.ts:353`), mandada no `room` e no
  `start` como `coop.swap?: boolean`; o `spawnPlayers` troca só o personagem do assento (controles e rede não mudam). `saneMode`
  aceita só booleano.   Dono sugerido: mp-melhoria-versus (`match.ts`, `OnlineScene.ts`) + coop-programador-jogo (`spawnPlayers`)

### MPP-06 — Versus: golpes que acertam no mesmo quadro sempre dão a vitória ao P1 (no online, a quem criou a sala)
- Lente: Justiça (simetria) / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3 (frequência a medir)   Alcance: todo Versus, formas com preparo longo   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `resolveMelee` (`GameScene.ts:1382-1414`) percorre `this.fighters`, que começa por `players[0]` (`:1058-1060`); o golpe de A
  mata B na hora (`killFighter` → `Fighter.kill` zera `alive`, `Fighter.ts:905-907`) e, na volta de B, `if (!a.alive) continue` pula
  o golpe dele. O contra não salva a troca quando o preparo passa de `PARRY_MS` 170 ms (`Fighter.ts:47`): formas com `melee.from` 4–6 a
  ~18 quadros/s (`characters.ts:197,239,274,289,329`) têm 220–330 ms de preparo. Num espelho dessas formas, quem aperta no mesmo
  quadro perde sempre se for o P2. No online o assento 0 é o anfitrião.
- Por quê: num jogo de golpe único, uma troca decidida pela ordem da lista é uma vantagem estrutural, igual à do VP-06.
- Proposta: resolver em duas passadas: juntar os acertos `[a, b]` do quadro e só depois aplicar; se A acerta B **e** B acerta A no
  mesmo quadro, **CHOQUE**: os dois recuam (`knockback` 320), faíscas no meio, ninguém morre, a vez não muda (o "clank" do Nidhogg e
  do Smash). Ajudantes e projéteis continuam como hoje. Determinismo: mesma ordem nos dois aparelhos. Aceite: teste com dois
  lutadores atacando no mesmo quadro → os dois vivos; `online-determinism.cjs` com 0 diferenças.   Dono sugerido: mecanica

### MPP-07 — Versus: a VENTANIA empurra para o buraco quem está parado, e a morte na água troca a vez
- Lente: Mortes injustas   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo Versus (1 em 5 eventos), fases com ilhas   Custo estimado: P   Custo de desempenho: por quadro, só durante a ventania (1 `groundY` por lutador)
- Evidência: o vento soma posição direto no corpo, sem olhar o chão (`GameScene.ts:1981`, `f.body.x += windDir * 70 * dt`); a queda na água
  passa por `killFighter` e troca a vez (`:2387`). Fase 1, cenário do meio: o P2 nasce na ilha de 3 tiles (`level.ts:311`, tiles 15–17):
  do centro à borda são 96 px → **1,4 s** de defesa parada e ele cai. Agora que o vento sopra **contra quem tem a vez**, ele empurra o
  líder para trás, onde costuma estar o buraco que ele acabou de pular.
- Por quê: o vento ficou justo como freio (V7), mas a morte por ele não tem o que fazer além de "não ficar parado", e decide a vez.
- Proposta: o vento não empurra quem está no chão a menos de 24 px da borda (`onGround && level.groundY(f.x + windDir * 24) === null`):
  ele freia, não derruba. No ar continua empurrando (o pulo contra o vento é a graça do evento). Aceite: medida com lutador parado no
  centro da ilha por 8 s de ventania → vivo.   Dono sugerido: dinamica

### MPP-08 — Versus online: sempre melhor de 1, sem placar entre revanches e sem trocar de lado
- Lente: Ritmo da série / PENS (relação)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo Versus online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `GameScene.ts:426` (`series` só sem `net`); a revanche começa outra partida do zero (`match.ts:310-312`). O pré-requisito
  do backlog (V4, fim justo) já está pronto. O anfitrião é sempre o P1 da esquerda (assento 0) e leva a vantagem do VP-06 e do MPP-06 em
  todas as revanches.
- Proposta: `OnlineMatch` guarda `wins[2]` (os dois veem o mesmo vencedor, que é determinístico) e a tela de fim mostra "Placar 2 – 1";
  quem cria escolhe "melhor de 1/3" na sala (campo `bestOf` no `room`/`start`, saneado em {1,3,5}); a cada revanche o `start` manda
  `swap: wins total % 2` e os lados (objetivo/time) trocam, sem trocar controles nem cores. "PONTO DECISIVO!" na faixa quando os dois
  estão a uma vitória (VP-11). Aceite: e2e com `linkPair`: duas revanches → placar igual nos dois e lados trocados na 2ª.
  Dono sugerido: mp-melhoria-versus

### MPP-09 — Medição: a CPU usa `Math.random`, então CPU × CPU não se repete, e nenhuma partida foi gravada ainda
- Lente: método (PLANO, "Evidência")   Camada MDA: —
- Gravidade: S4   Alcance: verificador / quem for medir VP-04…VP-10 e MPP-06/07   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `GameScene.ts:1046-1053` não passa `rand` ao `CpuController`, que cai em `Math.random` (`cpu.ts:42-44`). As capturas da
  rodada 2 são só de menus (lista de `capturas/telas/`). O coop já tem métricas (`CoopState.stats`, `MECANICAS.md` §8); o Versus não.
- Proposta: passar `rand: () => rng()` (o `SeededRng` da partida; só local, fora do online) para que uma semente reproduza a partida;
  `window.__versusLog` no DEV com, por rodada, duração, trocas de vez, mortes por causa (golpe, choque, tiro, osso, ajudante, água,
  vento) e forma do matador; e o `tests/e2e/versus-cpu.cjs` do VP-12 (20 sementes por fase, meta 45–55% por lado). Para o coop
  online, gravar `stats` de uma partida pelo `linkPair` com atraso 6 para conferir MPP-03 (`perfectCatches`, contras no troll).
  Dono sugerido: verificador (coleta) / mecanica (log)

---

## O que está bom (não estragar)

- **VENTANIA contra quem tem a vez** (`GameScene.ts:1956-1981`) virou um freio de recuperação legível ("o vento sopra contra quem tem a
  vez") e vira junto quando a vez troca no meio do evento, usando só `leader`, que já está no resumo.
- **Osso Teimoso no Versus** uma vez por vida, 800 ms, e quem acerta assim não ganha a vez (`:2303-2313`): o poder deixou de ser morto
  sem dobrar a vida.
- **Versus online sem poderes** (`loadouts: [[], []]`, `match.ts:275`; "os dois com as mesmas habilidades", `online_paisagem.jpg`):
  deixa de fora do online os desequilíbrios VP-03/09/10 enquanto não são medidos.
- **Coop online bem desenhado na base**: `start` aditivo com `mode`/`coop` saneados (`match.ts:43-70`); a sala mostra ao convidado fase,
  dificuldade e vidas antes de começar (`OnlineScene.ts:398-400`); a queda da dupla recomeça a fase **na mesma sessão** (`:1092-1098`);
  o kit de habilidades é o mesmo nos dois aparelhos (`:865-869`); o coop não tem o caos do Versus (`:1223`, `mode === 'versus'`).
- **As regras do coop já protegem quem fica para trás** (balão de 8 s, reanimar de pé em ~1 s, puxão em 4 s, `MECANICAS.md` §3 e §5):
  com MPP-03 elas valem igual no online.
- **Fim justo do Versus online** (W.O., partida anulada, resultado fica na tela se o amigo sai depois, `GameScene.ts:4155-4180`).
