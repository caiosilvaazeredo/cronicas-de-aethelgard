# Skullshift — Modo Coop "O Elo Partido": ARQUITETURA (v1)

Documento do `coop-arquiteto` (dezembro de 2026). É o **contrato técnico** do modo coop: como o modo entra no
jogo, onde fica cada regra, o que muda na `GameScene`, no menu e no save, como o online entra, e **quem é dono de
cada arquivo** na fase de produção. Segue `GDD-COOP.md` (escopo, pilares) e `MECANICAS.md` (números). Para a
divisão de arquivos, este documento prevalece sobre a tabela do GDD §11.

Estado nesta etapa:

| Pronto | Arquivo |
|---|---|
| Visão e escopo | `docs/coop/GDD-COOP.md` |
| História e falas | `docs/coop/HISTORIA.md`, `src/data/coop.ts` |
| Regras com números | `docs/coop/MECANICAS.md` |
| **Regras puras + testes (este agente)** | `src/game/coop.ts`, `src/game/coop.test.ts` (38 testes, determinismo incluso) |
| Fases (em andamento, level designer) | `docs/coop/FASES.md`, `src/game/coopLevels.ts` |

---

## 1. Princípio: o coop vive em arquivos próprios, a cena só ganha ganchos

Outras equipes (qualidade, arte, multiplayer) mexem ao mesmo tempo em `GameScene.ts` (4,7 mil linhas), `UIScene.ts`,
`boss.ts`, `MenuScene.ts`, `progress.ts` e nos arquivos de arte. Para o coop não brigar com elas:

1. **Toda a lógica do coop na cena** fica numa classe nova, `CoopDirector` (`src/game/coopscene.ts`), que recebe um
   `CoopHost` (interface pequena que a `GameScene` implementa com o que já tem). A `GameScene` só ganha **ganchos de
   uma ou duas linhas** (`this.coop?.algo(...)`) nos pontos da seção 3.
2. **Regras** em `src/game/coop.ts` (puro, sem Phaser, já pronto e testado).
3. **HUD do coop** em `src/ui/coophud.ts` (novo); `UIScene.ts` só cria o objeto quando `game.mode === 'coop'`.
4. **Save do coop** em `src/game/coopsave.ts` (novo, chave própria); `progress.ts` **não muda**.
5. **Fases do coop** entram em `LEVELS` por um "slot", como `dungeon.ts` e `maker/slot.ts` já fazem
   (`src/game/coopslot.ts`). Assim os ~50 usos de `LEVELS[this.levelIndex]` funcionam sem mudança.
6. **Menu**: uma linha em `OPTIONS` e um ramo em `MenuScene.ts`; o resto em `src/scenes/CoopScene.ts` (nova).
7. **Chefe do coop** em `src/game/coopboss.ts` (novo) por cima de `boss.ts`, sem editar `boss.ts`.

Regra de ouro: **com `mode !== 'coop'` nenhum gancho muda comportamento** (todos são `this.coop?.` com `this.coop`
indefinido fora do coop, ou ramos `if (this.mode === 'coop')`). Isso é o que o revisor confere com os testes e a
varredura de fases existentes verdes.

---

## 2. Fluxo de um quadro no coop

```
PlayerController/CpuController/NetSession ──► intents[2] (lidos SEMPRE, mesmo do jogador caído: ele guia o balão)
        │
GameScene.update(): fighters.update(delta) → física Arcade → telas (updateCoopScreens) ──► coop.tick()
        │                                                                                 │
        │                     CoopDirector.tick(): monta CoopPlayerView[2] + CoopLevelView │
        │                                          coopStep(state, views, lvl) ──► CoopEvent[]
        │                                          apply(events): transform, revive, setVelocityY, banner, sfx
        ▼
resolveMelee / projéteis / itens / puzzle / sea …  (iguais à história)
```

- `coopStep` roda **uma vez por passo de simulação** (no online, o passo fixo de 1/60 s do `NetSession`; no local,
  uma vez por `update`. O jogo local não usa passo fixo hoje: os timers do coop contam *quadros de update*, o que dá
  ~16,7 ms a 60 Hz e é aceitável; num monitor de 120 Hz tudo do coop correria 2× — o `CoopDirector` acumula
  `delta` e chama `coopStep` a cada `STEP_MS` (no máximo 4 por update), igual ao `FixedStepper`).
- As **mortes** não chamam `coopStep` fora de hora: `killFighter` só anota `died[pi] = ponto do balão`; o próximo
  `tick` entrega isso em `CoopLevelView.died`.
- Os eventos voltam **na ordem em que aconteceram**; o `CoopDirector` aplica nessa ordem.

### 2.1 Contrato de `src/game/coop.ts` (pronto)

| Exporta | Para quê |
|---|---|
| `Pi`, `CoopDifficulty`, `CoopBase`, `CoopInput`, `CoopPlayerView`, `CoopLevelView`, `CoopState`, `Pass`, `Balloon`, `BossCoopState`, `BossView`, `CoopEvent`, `CoopStats`, `RespawnAt` | Tipos do contrato (não criei `coop.types.ts`: um arquivo só é mais simples para importar). |
| `createCoopState(diff, { boss?, left? })`, `createBossCoop(diff)` | Estado novo por fase. Vidas **zeram por fase** na v1. |
| `coopStep(s, views, lvl): CoopEvent[]` | Única entrada por quadro. Ordem interna: RESERVA recente → voltas → balões → mortes → passe → degrau → câmera → chefe → métricas. |
| `coopDeath(s, p, at, mateAlive, ev)` | Morte direta (testes; a cena usa `lvl.died`). |
| `aimPass(from, to, T?)`, `center(view)` | Mira do passe (a cena usa para desenhar a prévia do arco, se quiser). |
| `suppressAttack(s, p)` | Verdadeiro enquanto o parceiro de `p` está sendo reanimado com progresso > 0: a cena zera `intent.attack` de `p` (o golpe não "vaza"). |
| `stepBossCoop`, `bossImpact`, `bossExpose`, `bossDamage`, `bossHit`, `bossStage` | Regras do Troll do Vau para `coopboss.ts`. |
| `hashCoop(s)`, `coopValues(s)`, `cloneCoop(s)` | Resumo para o online e cópia (testes/rollback). |
| Constantes (`LIVES`, `BAL`, `G`, `R_CATCH`, `PASS_COOLDOWN`, `STEP_VY`, `PULL_F`, `TURN_LOCK`, `PARRY`, `BOSS_HP`, …) | Números do MECANICAS.md num lugar só. HUD e testes leem daqui. |

Decisões do arquiteto que diferem do pseudo-código do MECANICAS.md (todas documentadas no cabeçalho de `coop.ts`):

1. **Arco do passe exato no passo discreto**: `vy0 = dy/T − G·(T+1)/2` (a fórmula contínua erra ~9 px em `T = 54`;
   o teste pede 0,5 px).
2. **Mortes processadas depois dos balões**: o balão nasce no quadro N e estoura em N + `left` exatos.
3. **`camWait`** sai ao começar a espera e a cada segundo cheio; o banner lê `state.cam.pull` direto.
4. **Degrau** com velocidades inteiras `−638`/`−493` px/s; o evento `step` traz `pushVy` (0 ou 120) para a base.
5. **Passe recebido por quem já está em forma**: `passCatch.dropPrev` traz a forma antiga, que a cena solta como
   item (MECANICAS §2 "ninguém perde forma sem querer").
6. **Volta depois de estouro/queda**: o estado guarda `respawn[p]` (72 f) e `respawnAt[p]` e emite
   `{ k: 'respawn', p, at: 'mate' | 'checkpoint' }`; a cena só posiciona.
7. **Chefe**: (a) `BossView.busy` — no meio de um padrão o troll não vira sozinho; (b) `bossExpose(b, f)` para o
   fim da investida (60 f de costas abertas); (c) **re-encarar**: se o alvo atual fica `REFACE_F = 30` f seguidos
   nas costas, o troll vira para ele (sem isso o robô sozinho só ficaria atrás e o pilar C1 cairia). Valor a
   calibrar pelo `coop-mecanicas` com os robôs do `coop-testador`.
8. **Métricas extras**: `stats.outF`/`maxOutF` (quadros seguidos fora do jogo) para a meta "≤ 600 f sem jogar".

---

## 3. Integração na `GameScene` (pontos exatos)

Números de linha são do arquivo de hoje (4706 linhas) e **vão mudar** com as outras equipes: localize pelo nome do
método / trecho citado. Todos os ganchos abaixo são do `coop-programador-jogo`.

### 3.1 Tipo e estado

| Onde | Mudança |
|---|---|
| `type Mode = 'story' \| 'versus'` (l.122) | `type Mode = 'story' \| 'versus' \| 'coop'`. |
| campos da classe (perto de `mode: Mode`, l.178) | `coop?: CoopDirector;` |
| `init(data)` (l.339) | `data.coop?: { level: CoopLevelId; diff: CoopDifficulty }`. Com `mode === 'coop'`: `levelIndex = coopIndex(data.coop.level)` (de `coopslot.ts`), `devices` padrão `['kb-left', 'kb-right']`, `this.coopArgs = data.coop`. `makerUid`, `trailOn`, `replay`, `series` já ficam desligados (são `story`/`versus`). |
| `create()`, logo após `this.level = new Level(...)` (l.~478) | `this.reserveOn = this.mode !== 'coop' && …` (no coop RESERVA = passe; sem caixa). |

### 3.2 Jogadores e inimigos — `create()`, bloco `if (this.mode === 'story') { … }` (l.489–~690)

- O bloco cria **o jogador** e **os inimigos/itens da história**. No coop:
  - Jogadores: `this.coop = new CoopDirector(this.coopHost(), this.coopArgs)` e `this.coop.spawnPlayers()` cria
    dois `Fighter` via `addPlayer` (já aceita N jogadores e devices): Pico = char `goblin`, Bolota = char `gnome`
    (v1 **sem CharId novo**: recolor/acessório do `coopart.ts` por cima, cor `PLAYER_TINT`, marcador P1/P2). Nascem
    em `def.storyStart` com 96 px entre eles.
  - Inimigos, itens de história, puzzle, field, sea: **o mesmo código da história**. Trocar a condição do bloco
    para `if (this.mode === 'story' || this.mode === 'coop')` e, dentro, **só** a criação do jogador e o que é
    exclusivo da história (prólogo, finale, prova, `p_vila`, perks/empréstimos, `setupSecret`) fica atrás de
    `this.mode === 'story'`. Inimigos miram `() => this.nearestPlayer(f)` quando `mode === 'coop'` (hoje
    `() => this.players[0]`, l.509, l.3438, l.3454).
  - `PuzzleSystem`/`FieldSystem`/`SeaSystem` (l.557, 577, 589) recebem `player: () => this.players[0]`. Placas e
    portões do coop precisam dos **dois**: adicionar ao host um campo **opcional** `players?: () => Fighter[]`
    (`puzzle.ts`, `field.ts`, `sea.ts`: onde hoje usam `host.player()` para pisar placa / pegar chave / maré,
    usar `(host.players?.() ?? [host.player()])`). Mudança aditiva; história passa sem o campo. Dono: programador-jogo.
- `this.ui?.banner(...)` / `steamPresence` (l.704–706): ramo coop com o título de `COOP_CHAPTERS[id].title`.
- `playMusic('versus')` com `mode !== 'story'` (l.474): no coop, a música da área (`areaOfLevel` do tema) — trocar
  para `this.mode === 'versus'`.

### 3.3 `update()` (l.878)

| Trecho | Mudança |
|---|---|
| `p.intent = p.alive ? this.controllers[i].read() : emptyIntent()` (l.~917) | No coop ler sempre: `const raw = this.controllers[i].read(); this.coop?.noteInput(i, raw); p.intent = p.alive ? raw : emptyIntent();` e, se `this.coop?.suppress(i)`, `p.intent = { ...p.intent, attack: false }`. `reserve` do intent fica com o coop (não chega ao `updateReserve`). |
| `awake = this.mode !== 'story' \|\| …` (l.928) | `this.mode === 'versus' \|\| …` (coop espera 2 s como a história). |
| `if (this.mode === 'story') this.updateStoryScreens(); else this.updateVersusScreens();` (l.951) | `… else if (this.mode === 'coop') this.coop!.updateScreens(); else …` (paredes invisíveis na borda de entrada e de saída do cenário; só passa quando o coop mandar `camAdvance`). |
| logo depois de `this.applyCamera()` (l.~954) | `this.coop?.tick(delta);` — monta views, `coopStep`, aplica eventos. |
| `updateReserve(time)` (l.~974) | `if (this.mode !== 'coop') this.updateReserve(time);` (o `reserveOn` falso já bloqueia `dropReserve`, mas evita ler a tecla duas vezes). |
| `if (this.mode !== 'story' && !this.ended) this.updateChaos(time)` (l.977) | `this.mode === 'versus'` (o coop não tem caos). |
| `updateBossArena(time, dt)` (l.~979; retorna cedo fora da história, l.3617) | `this.coop?.boss?.update(time, dt)` logo depois (o `CoopBoss` de `coopboss.ts`). |
| `setGo(...)` (l.1006) | o ramo `else` já serve ao coop (seta "siga" quando o cenário está limpo). |

### 3.4 Câmera e cenários

| Onde | Mudança |
|---|---|
| `goScreen(n)` (l.1017) | o ramo `if (this.mode === 'story')` (marca checkpoint na entrada) vale também para o coop: `if (this.mode !== 'versus')`. |
| `cameraTarget()` (l.794) | em pé: `if (this.mode === 'coop') x = média dos vivos` (no coop deitado já mostra o cenário inteiro; em pé o zoom do online). |
| `updateCheckpoint()` (l.1096, sai se `!== 'story'`, usa `players[0]`) | `if (this.mode === 'versus') return;` e no coop usa o jogador vivo e no chão **mais atrás** (o marco nunca deixa o atrasado sem chão). |
| `split` (tela dividida, l.735) | só `versus`: já está. Nada a fazer. |

O `CoopDirector.updateScreens()` faz: `edgeReached[p]` = jogador vivo com `x ≥ (screen+1)·W − 48`; parede
invisível em `screen·W + 22` e `(screen+1)·W − 22` enquanto o coop não liberar; ao receber `camAdvance` chama
`goScreen(screen + 1)` e teletransporta o puxado (`camPull`) para 32 px atrás do parceiro.

### 3.5 Morte, volta, forma

| Onde | Mudança |
|---|---|
| `killFighter()` (l.2009): fim, bloco `if (this.mode === 'story') { countStoryDeath … revive } else { versus }` (l.2106) | Novo ramo antes: `if (this.mode === 'coop') { this.coop!.died(pi, cause); return; }`. O diretor calcula o ponto do balão (na água/queda: último chão firme do jogador, guardado a cada quadro em que `onGround`, 48 px acima). O "Osso Teimoso" e ouro/kills (l.2035–2046) já são só `story`. |
| `revive(pi, spawnX)` (l.2241) | Reusar para `respawn` (`at: 'mate'` → `spawnX = parceiro.x − 32·facing`; `'checkpoint'` → `checkpointX`). Para `revive` (balão reanimado) o diretor chama um caminho curto: `p.respawnAt(x, y)` + `protect(REVIVE_INVULN·STEP_MS)` sem a nuvem do Xamã (o Xamã não aparece para a dupla — cânone). Se `revive()` não servir sem a nuvem, criar `coopRevive()` **dentro de `coopscene.ts`** usando métodos públicos do `Fighter`. |
| `transform(pi, char)` (l.3093) | Chamado pelo diretor: `passThrow` → `transform(from, baseChar)` sem fumaça demorada; `passCatch` → `transform(to, form)` e, se `dropPrev`, `spawnItem(x, CHAR_TO_ITEM[dropPrev], false, 9000)`. `transform` é `private`: trocar para público (sem mudar o corpo) ou expor no `CoopHost`. |
| `updateItems()` (l.2849) | Sem mudança: qualquer jogador pega item encostando (já é assim). `passDrop` vira `spawnItem(x, kind, false, 9000)` (na água o item boia 300 f e some: `ttl` 5000). |
| `checkGoal()` (l.4192) | ramo `mode === 'coop'`: os **dois** vivos (ou um vivo + outro em balão) na borda final do último cenário → `this.coop!.win()`; no `coop_boss`, vence ao derrotar o troll (`CoopBoss`). |
| `storyWin()` / `victory()` | o diretor tem o seu `win()`: marca `coopsave`, mostra as falas de fim e volta para a `CoopScene` (mapa). |
| `nextLevel()`, `restartMatch()` (l.849, 873) | ramo coop: `restart` com `{ mode: 'coop', devices, coop: this.coopArgs }`. `gameOver` = `restartMatch()` (volta ao começo da fase). |

### 3.6 Falas

- `beatsLeft = this.mode === 'story' ? BEATS[...] : []` (l.461): no coop, `COOP_BEATS[id]` de `src/data/coop.ts`.
  O formato `[cenário, tipo, texto]` é o mesmo; `updateBeats()` (l.1439) precisa mapear `'p'`→ jogador Pico, `'b'`→
  Bolota, `'d'`→ balão entre os dois, `'v'`→ legenda no alto. Fazer no diretor: `this.coop.updateBeats()` no lugar
  de `updateBeats` quando `mode === 'coop'` (reusa `speech.ts`). Sorteios de falas curtas (`COOP_REVIVE`,
  `COOP_PASS`) pelo `rng` do jogo (`randState`/`SeededRng`), nunca `Math.random` (online).

### 3.7 Online (resumo e lockstep)

- `netState()` (l.3856): acrescentar `this.coop ? hashCoop(this.coop.state) : 0` ao `misc`.
- O resto já serve: `NetSession` simula as **duas** entradas por quadro em passo fixo; `startNet()` (l.3836) troca os
  controles pelos da rede. Ver seção 6.

---

## 4. Fases no `LEVELS`: `src/game/coopslot.ts`

```ts
import { LEVELS } from './level';
import { COOP_LEVELS } from './coopLevels';          // do level designer: Record<CoopLevelId, LevelDef>
import { COOP_LEVEL_IDS, type CoopLevelId } from '../data/coop';

const START = LEVELS.length;
for (const id of COOP_LEVEL_IDS) LEVELS.push({ ...COOP_LEVELS[id], id, secret: true });
export const coopIndex = (id: CoopLevelId): number => START + COOP_LEVEL_IDS.indexOf(id);
export const isCoopIndex = (i: number): boolean => i >= START && i < START + COOP_LEVEL_IDS.length;
```

- Contrato com o level designer: `coopLevels.ts` exporta `COOP_LEVELS: Record<CoopLevelId, LevelDef>` (pode ter
  mais exports, como os metadados de presente). `secret: true` tira as fases do mapa, do versus (`versusLevels`), da
  contagem de `TOTAL_LEVELS` e do `completeLevel` da história (que nem é chamado no coop).
- O índice é estável numa mesma carga (como `DUNGEON_SLOT`/`MAKER_SLOT`), **não** vai para o save (o save usa o id).
- `coopslot.ts` é importado pela `GameScene` (e `CoopScene`) para os pushes acontecerem antes do `init`.
- Online: o `start` da sala manda `level` como índice; como os dois aparelhos rodam o mesmo build (`GAME_BUILD`
  já é conferido), o índice bate.

---

## 5. Save do coop: `src/game/coopsave.ts` (novo; `progress.ts` não muda)

```ts
export interface CoopSave { v: 1; done: CoopLevelId[]; diff: CoopDifficulty; seenIntro: boolean; best?: Partial<Record<CoopLevelId, number>> }
const KEY = 'skullshift.coop.v1';
export function loadCoop(): CoopSave; export function saveCoop(s: CoopSave): void;
export function markCoopDone(id: CoopLevelId): void; export function coopUnlocked(id: CoopLevelId): boolean;
```

- Chave própria, **fora** dos 3 slots da história; leitura tolerante (JSON ruim → padrão), memória de reserva se o
  `localStorage` falhar (mesmo padrão de `progress.ts`, reescrito em ~40 linhas para não depender das funções
  privadas de lá). Teste `coopsave.test.ts` (sem `window`: memória).
- Liberação: `coop_1` sempre; cada fase libera a seguinte; `coop_boss` depois de `coop_3`.
- Online: o save é de quem **criou a sala** (só ele marca). Quem entrou vê o selo "jogado com amigo" (opcional).

---

## 6. Online coop pelo lockstep (decisão: **entra na v1 como "amigável", atrás da mesma sala**)

O que já existe e serve sem mudar o versus:

- `NetSession` (`src/net/session.ts`): 2 entradas por quadro, passo fixo, resumo a cada 30 quadros, `seat` 0/1.
- `NetIntent` (`src/net/input.ts`) já tem `reserve` e `attack`: o passe e o reanimar viajam sem mudar o pacote.
- `coop.ts` é determinístico (teste de 600 quadros + `hashCoop`).

O que falta (dono: `coop-programador-jogo`, arquivos `src/net/*` **só aditivos**):

1. `OnlineMatch.start(level, delay)` / mensagem `{ t: 'start', level, seed, delay }` (`match.ts`): campo opcional
   `mode?: 'versus' | 'coop'` e `coop?: { level: CoopLevelId; diff }`; `saneStart` aceita e valida (desconhecido →
   versus). Peer antigo ignora o campo → cai no versus (sem quebrar versões mistas; `GAME_BUILD` já barra).
2. `OnlineScene` (dono atual: equipe multiplayer) ganha um seletor "VERSUS / COOP" na sala — **pedido ao dono via
   orquestrador**, não edição direta.
3. Riscos de determinismo que o coop herda da cena e precisam de resposta antes de ligar o online:
   - `boss.ts` usa `Math.random` e `this.player` (MECANICAS §6): `coopboss.ts` não chama esses padrões; usa os seus
     com o `rng` da partida.
   - Timers de cena (`this.time.delayedCall`) no caminho da morte/volta: no coop **todo** tempo de regra vem do
     `CoopState` (`respawn`, balão); `delayedCall` só para efeito visual.
   - Sorteio de falas e de posições de pedra (P3 do troll): `SeededRng` da partida.
4. Pausa online: só com os dois confirmando (MECANICAS §7); v1 pode simplesmente **não pausar** no online coop
   (como o versus online hoje).

Se algum desses itens não fechar a tempo, o online coop fica para a v1.1 e o menu esconde a opção — o código já
nasce determinístico, então ligar depois é só a sala.

### 6.1 v1.1: coop online ligado (dono desta seção: `coop-programador-jogo`)

**Contrato da sala** (`OnlineScene`, dono `coop-programador-ui`):

- Antes de começar, o anfitrião mostra a escolha ao convidado: `match.sendRoom(choice: StartMode & { level?: number })`
  (canal de controle, reenviada sozinha quando o convidado se apresenta; só o assento 0). O convidado ouve com
  `match.onRoom(cb: (c: RoomChoice) => void)`, `RoomChoice = { mode: 'versus' | 'coop'; coop?: { level: CoopLevelId; diff }; level?: number }`,
  já validada (`saneRoom`: coop estragado vira Versus). Só vale na sala (`phase === 'lobby'`); quem registra depois
  recebe a última na hora. É só aviso: quem decide é o `start`.
- Começar o coop: `match.start(coopIndex(id), delay, { mode: 'coop', coop: { level: id, diff } })`. O `level`
  numérico é só para o `saneStart` (inteiro ≥ 0) e para a revanche; o jogo **ignora** ele no coop e usa
  `coopIndex(coop.level)` desta carga (`bindOnline`). Versus continua `match.start(level, delay)`.

**`bindOnline`** (`src/net/online.ts`): `m.mode === 'coop'` → fase validada em `COOP_LEVEL_IDS` (desconhecida →
`leaveOnline`), GameScene com `{ mode: 'coop', level: coopIndex(id), coop: { level, diff, seed: m.seed, save: seat === 0 }, net, devices, names }`.
Pico é o assento 0 (quem criou a sala), Bolota o 1.

**GameScene no coop online**: os dois `Fighter` leem `net.inputs` (como no Versus); `netState()` soma
`coop.hash()` (estado da dupla, troll, `rng` do diretor, quadro); o diretor usa a semente da sala. Sem pausa (o menu
só tem SAIR DA PARTIDA, como no Versus). Só o assento 0 salva.

**Recomeço da fase ("A dupla caiu")**: no online a cena recomeça com a **mesma** `NetSession`. `restartMatch` chama
`net.hold()` (aditivo em `session.ts`): o passo fixo para no quadro em que a regra pediu o recomeço (o mesmo nos dois,
é regra), e a cena nova volta a simular do quadro seguinte depois do `attach`. Sem o `hold`, o laço do passo fixo
rodaria 0–2 quadros a mais na cena velha, diferente em cada aparelho (teste em `src/net/coopnet.test.ts`).

**Fim da fase (decisão)**: os dois vão para o **mapa do coop do próprio aparelho**, com o online encerrado de forma
limpa (`leaveOnline(scene, { key: 'coop', data: { stage: 'map', diff, justDone? } })`), 2,6 s depois da faixa, em
relógio real (quem sai primeiro para de mandar comandos; o relógio da cena do outro pararia). O assento 0 leva
`justDone` (é o save dele que marcou a fase; depois do troll vê o final); o assento 1 volta ao mapa dele sem
`justDone` (o progresso do convidado não muda). Não volta à sala: revanche/nova fase é abrir a sala de novo (mais
simples e sem estado de sala preso a uma partida acabada).

**Queda do amigo**: mesma política do Versus. Passageira (sem comandos por pouco tempo, conexão instável) não encerra:
a faixa de espera da UIScene e, depois de 2,5 s, o personagem deste aparelho comenta (`COOP_ONLINE_LINES.drop`) e,
quando o amigo volta, `COOP_ONLINE_LINES.back` (só efeito visual, fora da regra e do resumo). Definitiva (30 s,
ENCERRAR, ou a conexão fechou) → faixa "O AMIGO SAIU" e volta ao menu, sem vencedor. Divergência → "PARTIDA
ANULADA". No começo da fase online a dupla fala `COOP_ONLINE_LINES.start`.

---

## 7. Menu, telas e HUD

| Peça | Onde | O quê |
|---|---|---|
| Item do menu | `MenuScene.ts` `OPTIONS` (l.20) | `{ label: 'COOP  ·  2 jogadores', mode: 'coop' }` logo abaixo de VERSUS; no `choose()` (l.~619): `if (mode === 'coop') return this.scene.start('coop');`. Duas linhas. Pedido ao dono do `MenuScene` (equipe de qualidade/UI) se ele estiver mexendo; senão o `coop-programador-ui` faz. |
| Tela da dupla + mapa | `src/scenes/CoopScene.ts` (nova, registrar em `main.ts`/config da lista de cenas) | Quem é Pico/Bolota, dispositivos (`ui/devices.ts`), dificuldade, mapa em faixa das 4 fases (`coopsave`), capítulos (`COOP_CHAPTERS`, `COOP_INTRO`, `COOP_ENDING`) → `scene.start('loading', { next: 'game', data: { mode: 'coop', devices, coop: { level, diff } } })`. |
| HUD da dupla | `src/ui/coophud.ts` (novo) | Vidas da dupla (dois ossos entrelaçados), anel de reanimar (`balloon.revive / BAL[diff][1]`), banner de espera ("Esperando Bolota… 3"), "não" do passe negado. Lê `game.coop.state` a cada quadro — sem eventos próprios. |
| Gancho no UI | `UIScene.ts` `create()` | `if (game.mode === 'coop') this.coopHud = new CoopHud(this, game)` e `this.coopHud?.update()` no `update`. Duas linhas (pedido ao dono do `UIScene`). O `Hud` existente continua mostrando corações por jogador (já suporta 2). |
| Arte | `src/game/coopart.ts` (novo) | Texturas: acessórios/recolor de Pico e Bolota, marcador P1/P2, osso de forma em voo (com rastro), osso-balão (recolor de `skull` + fio), indicador de alvo do troll. Gera por código como as `*art.ts` existentes; só estilo Tiny Swords. |

---

## 8. Divisão de arquivos por agente (fase de produção)

**Um arquivo, um dono.** Arquivo compartilhado com outra equipe = só os ganchos listados acima, pedidos ao
orquestrador, que decide a ordem para não haver duas mãos no mesmo arquivo ao mesmo tempo.

| Agente | Arquivos exclusivos (novos salvo indicação) | Ganchos em arquivos de outros (via orquestrador) |
|---|---|---|
| `coop-arquiteto` | `docs/coop/ARQUITETURA.md` | — |
| `coop-programador-jogo` | `src/game/coop.ts` e `coop.test.ts` (herda de mim; mudanças de regra conversadas com `coop-mecanicas`), `src/game/coopscene.ts` (`CoopDirector`, `CoopHost`), `src/game/coopslot.ts`, `src/game/coopboss.ts`, `src/game/coopsave.ts` + `coopsave.test.ts`, `src/game/coopscene.test.ts` (se testar o diretor com host falso) | `GameScene.ts`: ganchos da seção 3 (só `mode === 'coop'` / `this.coop?.`); `puzzle.ts`, `field.ts`, `sea.ts`: campo opcional `players?`; `src/net/match.ts`: campos opcionais de `start` (seção 6). |
| `coop-programador-ui` | `src/scenes/CoopScene.ts`, `src/ui/coophud.ts` | `MenuScene.ts` (item + ramo), `UIScene.ts` (2 linhas), registro da cena nova em `src/main.ts`, textos novos no i18n (`src/i18n/*`, só chaves novas). |
| `coop-artista` | `src/game/coopart.ts` | — (o diretor e o HUD importam as texturas por nome). |
| `coop-level-designer` | `src/game/coopLevels.ts`, `docs/coop/FASES.md` | — (contrato: `COOP_LEVELS: Record<CoopLevelId, LevelDef>`, peças só de `puzzle.ts`/`sea.ts`/`field.ts` como estão). |
| `coop-roteirista` | `src/data/coop.ts`, `docs/coop/HISTORIA.md` | — |
| `coop-mecanicas` | `docs/coop/MECANICAS.md` | números mudam em `coop.ts` pelo programador-jogo. |
| `coop-testador` | `scripts/coop/*`, `validacao/coop/`, `docs/coop/TESTES.md`, testes de integração em `src/test/coop*.ts` | — |
| `coop-revisor` | `docs/coop/REVISAO.md` | — |
| `coop-diretor` | `docs/coop/GDD-COOP.md` | decide conflitos. |

### 8.1 Ordem de produção (para não bloquear)

1. **Agora (paralelo, só arquivos novos)**: programador-jogo → `coopslot.ts`, `coopsave.ts`, `coopscene.ts` com
   `CoopHost` (pode ser testado com host falso), `coopboss.ts`; ui → `CoopScene.ts`, `coophud.ts`; artista →
   `coopart.ts`; level designer termina `coopLevels.ts`.
2. **Depois que as outras equipes liberarem `GameScene.ts`/`UIScene.ts`/`MenuScene.ts`**: uma passada só de
   ganchos por arquivo (programador-jogo na `GameScene`, ui no `UIScene` e `MenuScene`). Cada passada termina com
   `npx tsc --noEmit && npx vitest run` e a varredura de fases da história verde.
3. **Online** por último (seção 6).
4. Testador: robôs em dupla (`CpuController` com `foe` = parceiro e regra de seguir; o diretor expõe `state.stats`).

### 8.2 `CoopHost` (o que a `GameScene` entrega ao diretor)

```ts
export interface CoopHost {
  scene: Phaser.Scene; level: Level; players: () => Fighter[]; devices: DeviceId[];
  screen: () => number; screenCount: () => number; goScreen(n: number): void;
  checkpointX: () => number; transform(pi: number, char: CharId): void;
  revive(pi: number, spawnX: () => number): void; spawnItem(x: number, kind: ItemId, ttl: number, floorY?: number): void;
  popText(x: number, y: number, text: string, color: string): void; banner(text: string, ms: number, sub?: string): void;
  restart(): void; win(): void;
}
```

O diretor guarda: `state: CoopState`, `inputs[2]` / `prevInputs[2]` (de `noteInput`), `died[2]`, `lastGround[2]`,
`hurtAt[2]` (de `Fighter.onHurt`, em quadros do coop), `acc` (acumulador de `STEP_MS`). Converte `Fighter` →
`CoopPlayerView`: `x = f.x`, `feet = f.feet`, `vy = f.body.velocity.y`, `grounded = f.onGround`, `alive = f.alive`,
`base = pi === 0 ? 'pico' : 'bolota'` (definido na tela da dupla), `form = f.def.id === baseChar ? base : f.def.id`,
`bodyW/H = f.body.width/height`, `input` de `Intent` (`reserve`, `attack`, `jump`, `crouch`→`down`,
`dirX = sign(move)`).

---

## 9. Riscos técnicos e respostas

| Risco | Resposta |
|---|---|
| ~60 usos de `this.players[0]` na `GameScene` | Não trocar em massa. Só os caminhos que o coop atravessa (alvo dos inimigos, sistemas de fase, checkpoint, falas) ganham ramo coop; o resto é código de história que no coop não roda (prólogo, finale, prova, casas, Empório, perks). O testador varre as fases do coop com dois robôs procurando erro de console. |
| Conflito de edição com as outras equipes | Seções 1 e 8: lógica em arquivos novos; ganchos de 1–2 linhas aplicados numa passada só, depois que os donos liberarem. |
| `boss.ts` não determinístico e de um alvo | `coopboss.ts` próprio: reusa sprite/animações do troll (`troll_swamp`) e a meia-lua `guard_arc`, mas os padrões são dele, com `rng` da partida e alvo de `state.boss.target`. |
| Tempo local por `delta` variável | Acumulador `STEP_MS` no diretor (seção 2). |
| Regressão em história/versus | Todos os ganchos atrás de `mode === 'coop'`/`this.coop?.`; `npx vitest run` inteiro + varredura existente; o revisor confere o diff da `GameScene` linha a linha. |
| Fase do coop aparecendo no mapa/versus/editor | `secret: true` no slot (seção 4). O editor percorre `LEVELS` por índice e vai enxergar as fases do coop (útil para o level designer testar). |

## 10. Como verificar

```
cd skullshift && npx tsc --noEmit && npx vitest run src/game/coop.test.ts
```

`coop.test.ts` cobre MECANICAS §9: (1) duas simulações de 600 quadros sorteados pelo `SeededRng` com o mesmo hash
em todo quadro, fitas diferentes divergem, `cloneCoop` segue igual, o retrato não é alterado; (2) passe — arco
exato, pegada no raio, perfeita com `dropPrev`, guiado leve, `passDrop` por chão e por tempo, recarga 45 f, recusas,
P1 ganha empate; (3) balão — reanima em `need` quadros, soltar tira 2, estoura em `left` e gasta 1, volta em 72 f,
sobe 96 px e anda ±160 px, queda da dupla gasta 1 (também com as duas mortes no mesmo quadro), `gameOver` repõe;
(4) degrau — −638, −493 agachado, trava 20 f, 1 aéreo por pouso com empurrão de 120; (5) câmera — avança com os
dois, puxa em 240 f, carência de 60 f uma vez, espera zera, balão puxado junto, último cenário não avança;
(6) chefe — frente 0, costas/cima base, atordoado ×2, teto 3, aparar na janela (maior no Fácil), troca de alvo no
`TURN_LOCK` com virada de 18 f, não vira `busy` nem atordoado, 3 partes da barra.
