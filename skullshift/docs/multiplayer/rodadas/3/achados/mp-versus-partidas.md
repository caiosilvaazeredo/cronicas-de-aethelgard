# Achados — mp-versus-partidas (rodada 3)

Código: cópia congelada servida em `http://localhost:5182` (coop v1.2 já dentro). Lentes: PENS (competência e relação),
Habilidade vs. Sorte (Schell), cabo de guerra do Nidhogg. Fontes: código atual e `validacao/multiplayer/rodada-3/capturas/telas/`
(36 telas, `erros.txt` com 1 erro: um recurso 404 no console).

**Limite da evidência:** as 36 telas são de novo só de menus (`online_paisagem.jpg`, `loadout_paisagem.jpg`, `pausa_*`, `coop_*`…):
**terceira rodada sem nenhuma partida de Versus gravada ou medida**. Os números abaixo são contas com as constantes do código. Não rodei
e2e (CPU carregada e esta lente só lê código).

## Conferência do backlog da rodada 2 no código de hoje

| Item | Situação | Onde |
|---|---|---|
| MPP-01 PRÓXIMA FASE na mesma sala | **resolvido** (V5) | `match.ts:452-471` (`rematch(next)` → `start(-1, …, { coop: { level: next } })`) |
| MPP-02 convidado salva e vê o final | **resolvido** (V3) | relatório da rodada 2; não repito |
| Aviso de "saiu da tela" | **em parte**: `away`/`back` pelo `ctrl` e faixa própria | `match.ts:26,339-343,377-379`, `online.ts:37`, `UIScene.ts:584` |
| MPP-03 janelas do coop sem desconto de atraso | **pendente** | `coop.ts:253,279,594,772` |
| MPP-04 pausa no online / corte de 30 s | **pendente** (o `away` não muda o corte) | `session.ts:31,191-197`, `UIScene.ts:457` |
| MPP-05 papel fixo pelo assento | **pendente** | `GameScene.ts:4321` |
| MPP-06 golpes no mesmo quadro | **pendente** | `GameScene.ts:1493-1527` |
| MPP-07 ventania derruba quem está parado | **pendente** | `GameScene.ts:2092` |
| MPP-08 Versus online melhor de 1 | **pendente** | `GameScene.ts:432`, `match.ts:470` |
| MPP-09 medição (CPU sem semente, sem log) | **pendente** | `GameScene.ts:1157-1165`, `cpu.ts:37-39` |
| VP-01, VP-05, VP-06, VP-08 | **pendentes** | abaixo |

Como nada do Versus mudou desde a rodada 2, os achados abaixo **repriorizam** o que falta, com o arquivo e a linha de hoje e o critério
de aceite mais curto possível. A ordem é a sugerida para a rodada 3.

---

### MVP3-01 — Medir antes de mexer: CPU × CPU não se repete e não há registro de partida
- Lente: método (PLANO, "Evidência")   Camada MDA: —
- Gravidade: S3 (bloqueia a calibração de tudo abaixo)   Alcance: verificador, mecânica, dinâmica   Custo estimado: P   Custo de desempenho: nenhum (DEV)
- Evidência: o `CpuController` aceita `rand` (`cpu.ts:20,37-39`), mas a cena não passa (`GameScene.ts:1157-1165`), então cai em
  `Math.random`. Nenhum `__versusLog` no código. Três rodadas seguidas só com telas de menu.
- Proposta: `rand: () => rng()` com o gerador da partida (só fora do online); `window.__versusLog` no DEV com, por rodada: duração,
  trocas de vez, mortes por causa (`hit`, `water`, `fall`, osso, ajudante, vento) e forma do matador; `tests/e2e/versus-cpu.cjs`
  com 20 sementes × 3 fases, um por vez. Metas para conferir os achados: lado P1 vence 45–55%; rodada de 45–120 s; ≤ 15% das mortes
  por evento do caos; ≥ 1 troca de vez em ≥ 70% das rodadas.
- Aceite: a mesma semente dá a mesma duração e o mesmo vencedor duas vezes.   Dono sugerido: verificador (coleta) / mecanica (log)

### MVP3-02 — CPU não vai atrás de quem passou e não defende a vez
- Lente: PENS (competência) / Desafio   Camada MDA: dinâmica
- Gravidade: S2   Alcance: todo Versus contra a CPU (o modo mais jogado sozinho)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `cpu.ts:61-65`: só luta se o outro está **no caminho** (`Math.sign(dx) === goal`) ou colado (`dist < reach`); quem passou
  por cima fica livre, e a CPU segue correndo para o próprio objetivo mesmo sem ter a vez. `CpuWorld` não tem `leader`
  (`cpu.ts:11-21`), embora a cena tenha (`GameScene.ts:325,2498`). Não há nível de dificuldade (tela `loadout_paisagem.jpg`: só
  MODO TESTE, VOLTAR, MELHOR DE 3, LUTAR). Contra 0,45 de chance com reação de 120–200 ms (`cpu.ts:70`).
- Proposta: `leader: () => number` no `CpuWorld`; sem a vez, `move = Math.sign(dx)` quando o outro está a < 600 px (persegue para
  matar e retomar a vez); com a vez e o outro atrás a < 160 px, 30% de chance de virar e lutar. Dificuldade FÁCIL/NORMAL/DIFÍCIL na
  tela de poderes (linha com R): chance de contra 0,25/0,45/0,65, reação 0,20–0,30 / 0,12–0,20 / 0,09–0,14 s, `cool` 0,9/0,55/0,4.
- Aceite (com MVP3-01): no NORMAL, jogador-robô simples vence 40–60%; com `leader`, a CPU retoma a vez em ≥ 1 de cada 3 passagens.
  Dono sugerido: mecanica (`cpu.ts`, 1 linha em `GameScene.ts`)

### MVP3-03 — Coop online: passe perfeito e contra no troll não descontam o atraso de comando
- Lente: PENS (competência) / Justiça de tempo   Camada MDA: mecânica
- Gravidade: S2   Alcance: coop online com atraso ≥ 5 quadros, sobretudo `coop_boss` no Difícil   Custo estimado: P–M   Custo de desempenho: por quadro, 2 contadores
- Evidência: igual à rodada 2 (MPP-03), conferido no v1.2: `PERFECT_F = 8` (`coop.ts:253`, olhado no quadro da pegada, `:594`),
  `PARRY = { easy: 14, normal: 10, hard: 8 }` (`:279`, olhado no quadro da pancada, `:772`). Atraso de comando 3–10 quadros
  (`session.ts:137`, `delayFor`). O `PARRY_GAP = 18` novo (`:281,725-731`) agrava um pouco: quem apertou cedo para compensar o atraso
  e aperta de novo no impacto perde a janela.
- Proposta: a mesma da rodada 2: `late = min(delay, 6)` combinado no `start`; RESERVA até `late` quadros depois da pegada conta como
  perfeita; o impacto do troll fica pendente `late` quadros e vira contra se ATACAR entrar. No local `late = 0`. Tudo no `hashCoop`.
- Aceite: `coop.test.ts` com `late = 6` (RESERVA 4 f depois → perfeita; ATACAR 5 f depois → contra); e2e do coop online com atraso
  150 ms: 0 diferenças.   Dono sugerido: coop-programador-jogo (`coop.ts`) + mp-melhoria-versus (passar `delay`)

### MVP3-04 — Golpes no mesmo quadro: vence sempre quem vem primeiro na lista (P1, no online quem criou)
- Lente: Justiça (simetria)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todo Versus, formas de preparo longo   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `resolveMelee` (`GameScene.ts:1493-1527`) percorre `this.fighters` a partir de `players[0]` e mata na hora
  (`:1525`); na volta, `if (!a.alive) continue` (`:1496`) descarta o golpe do P2. O contra não salva a troca quando o preparo passa de
  `PARRY_MS` 170 ms (`Fighter.ts:49,339`).
- Proposta: duas passadas (juntar os acertos do quadro, depois aplicar); acerto mútuo = **CHOQUE**: os dois recuam 320, faíscas,
  ninguém morre, a vez não muda. Ajudantes e tiros como hoje.
- Aceite: teste com dois lutadores atacando no mesmo quadro → os dois vivos; `online-determinism.cjs` 0 diferenças.   Dono sugerido: mecanica

### MVP3-05 — Versus online sem série, sem placar e sem trocar de lado; o local também não troca de lado
- Lente: Ritmo da série / PENS (relação)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo Versus online; séries locais   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `series` só existe sem rede (`GameScene.ts:432`); a revanche online repete a fase do zero (`match.ts:470`). O local já tem
  MELHOR DE 3 (`loadout_paisagem.jpg`; `settings.ts:74`), mas `nextRound()` mantém fase e lados (`GameScene.ts:1195-1197`). O
  anfitrião é sempre o assento 0 e leva a vantagem do MVP3-04 em todas as revanches.
- Proposta: `OnlineMatch.wins[2]` e "Placar 2 – 1" na tela de fim; `bestOf` em {1,3,5} na sala (`room`/`start`, saneado); a cada
  rodada `swap = (wins[0] + wins[1]) % 2` troca os objetivos (não controles nem cores), no online e no local. "PONTO DECISIVO!" na
  faixa quando os dois estão a uma vitória.
- Aceite: e2e com `linkPair`: duas revanches → mesmo placar nos dois e lados trocados na 2ª.   Dono sugerido: mp-melhoria-versus

### MVP3-06 — Chuva de ossos decide a vez sem ninguém ter jogado
- Lente: Habilidade vs. Sorte / Mortes injustas   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo Versus (1 de 5 eventos)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `chance(dt * 3)` por quadro (`GameScene.ts:2100`): ~3 ossos/s por 8 s = **~24 ossos** por evento; aviso de 650 ms
  (`:2112`); mata quem está a < 34 px (`:2116-2118`) e qualquer morte passa a vez (`:2498`). Na tela de ~1280 px, 24 sombras de 68 px
  cobrem mais que a arena inteira em 8 s.
- Proposta: `chance(dt * 1.5)` (~12 ossos), aviso 900 ms, e no Versus o osso **atordoa 600 ms** em vez de matar (ou mata sem trocar a
  vez: `killer === null` → `leader` fica). Aceite (MVP3-01): ≤ 10% das trocas de vez por osso.   Dono sugerido: dinamica

### MVP3-07 — Ventania empurra para o buraco quem está parado no chão
- Lente: Mortes injustas   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo Versus, fases com ilhas   Custo estimado: P   Custo de desempenho: por quadro, só na ventania (1 `groundY` por lutador)
- Evidência: `f.body.x += c.windDir * 70 * dt` sem olhar o chão (`GameScene.ts:2092`); a queda na água passa a vez (`:2498`).
  Numa ilha de 3 tiles, 96 px do centro à borda = 1,4 s parado.
- Proposta: no chão, não empurrar se `level.groundY(f.x + windDir * 24) === null` (freia, não derruba); no ar continua.
- Aceite: lutador parado no centro da ilha por 8 s de ventania → vivo.   Dono sugerido: dinamica

### MVP3-08 — Coop online: a pausa não pausa e "saiu da tela" tem o mesmo corte de 30 s
- Lente: Ritmo / PENS (relação)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: coop online (fases de 2–3 min)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: no online o menu abre sem parar a cena (`UIScene.ts:457`, "a partida não para"); `away` só sai quando a aba some
  (`online.ts:37`), não pelo menu. O corte é 30 s para qualquer espera (`session.ts:31,196`), com ou sem `peerAway`. No coop a cena
  só anda com os comandos dos dois, então quem abre o menu deixa o amigo jogando sozinho até a dupla cair.
- Proposta: no coop online, abrir o menu manda `away(true)` e para de mandar comandos (a simulação congela nos dois); o outro vê
  "BOLOTA PAUSOU · [ESPERAR] [SAIR]"; com `peerAway`, o corte sobe para 180 s. No Versus fica como está (pausa daria vantagem).
- Aceite: teste do `waitStage` com `peerAway` → 'ask' sem 'drop' até 180 s.   Dono sugerido: mp-melhoria-versus

### MVP3-09 — Ajudantes: até 3 criaturas extras por minuto decidem mais que o duelo
- Lente: Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S4   Alcance: todo Versus   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: 25% de cada queda vira orbe de ajudante (`GameScene.ts:2058`, quedas a cada 8–13 s) e o evento AJUDANTES solta mais 2
  (`:2080`); cada um dura 12 s. Média: ~1,4 orbes por minuto só pelas quedas, mais 0,4 pelo evento.
- Proposta: 15% nas quedas e no máximo 1 ajudante vivo por jogador; 9 s de duração. Medir com MVP3-01 (meta: ≤ 15% das mortes por
  ajudante).   Dono sugerido: dinamica

### MVP3-10 — Coop online: quem cria a sala é sempre Pico, quem entra é sempre Bolota
- Lente: PENS (autonomia)   Camada MDA: mecânica
- Gravidade: S4   Alcance: coop online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `GameScene.ts:4321` (`who = me === 0 ? 'pico' : 'bolota'`); `COOP_BASE_CHAR` (`coopscene.ts:111`).
- Proposta: linha "PAPEL: PICO / BOLOTA" na sala de quem cria, `coop.swap?: boolean` no `room`/`start` (saneado como booleano).
  Dono sugerido: mp-melhoria-versus + coop-programador-jogo

---

## O que está bom (não estragar)

- **PRÓXIMA FASE e revanche na mesma sala, medindo a distância de novo** (`match.ts:452-471`): o coop online virou uma sessão.
- **`away`/`back` pelo canal confiável** e a faixa "o amigo saiu da tela do jogo… esperando" (`UIScene.ts:584`): base certa para a
  pausa do MVP3-08, sem custo por quadro.
- **Ventania contra quem tem a vez**, virando junto quando a vez troca (`GameScene.ts:2069,2091`), só com `leader`, que está no resumo.
- **Osso Teimoso uma vez por vida no Versus**, 800 ms, sem dar a vez a quem acerta (`GameScene.ts:2430-2440`).
- **Versus online sem poderes** ("os dois com as mesmas habilidades", `online_paisagem.jpg`; `loadouts: [[], []]`, `match.ts:296,414`):
  mantém fora do online os desequilíbrios de poderes ainda não medidos.
- **Contra do troll só com toque isolado** (`PARRY_GAP`, `coop.ts:281,725-731`): tira o "apertar sem parar" do coop local.
- **Fim justo do Versus online** (W.O., partida anulada, resultado fica na tela) continua intacto.
