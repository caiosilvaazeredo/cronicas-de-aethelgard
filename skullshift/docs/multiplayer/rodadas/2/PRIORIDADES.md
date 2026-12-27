# Prioridades — multiplayer, rodada 2 (mp-coordenador)

Fontes: os 9 arquivos de `rodadas/2/achados/`. Código conferido no commit **34ff4c9** (coop online já comitado), não
no `7212a3c` nem na árvore de trabalho que os testadores leram. Linhas abaixo são as de hoje.

**Conferido no código (S1/S2):**
- `sea.ts:119` cria o caixote com `phase: Math.random() * 6`. `sea.ts:295` usa `Math.round(Math.sin(time / 500 + c.phase) * 2)`
  e `moveLedge(c.zone, …)`: é o chão em que se pisa, então é regra. No online o `time` que chega a `sea.update` já é o
  `simT` do passo fixo (`session.ts:150-170`, `orig(simT, STEP_MS)`), então o defeito real é o `Math.random` (e o
  `Math.sin` entre motores, MR2-09). `coopLevels.ts:128-135` tem os caixotes do `coop_2`.
- Outras peças de regra em `sea.ts`: as águas-vivas matam por uma posição com `Math.sin(j.t * 0.9)` (`sea.ts:389-392`,
  `coop_3` tem `jellies`, `coopLevels.ts:230`); a maré usa `Phaser.Math.Easing.Sine.InOut` (`Math.cos`) para `lvl.tide`
  (`sea.ts:246,252`). As tábuas usam `time - pl.at` (determinístico); o balanço delas e o tremor dos canhões são só visuais.
- `GameScene.ts:3735`: o voador (combinação "asas") nasce com `phase: Math.random() * 2`, e `GameScene.ts:3771` usa a fase
  na velocidade (regra). Hoje só aparece na Oficina/história, não no online; corrigir junto custa uma linha.
- `field.ts:228,278` e `GameScene.ts:1553,1561,1623,1982,3627-3632`, `level.ts:4050`: `Math.random` só em efeito visual. OK.
- `puzzle.ts`: regras pelo `time` do passo; `Math.sin` só em rótulo/chave (`:359,:666-689`); o `delayedCall(800)` da vitória
  (`:771`) anda no relógio da cena, que no online é o do passo. OK. `combo.ts:24` (`hoverFeet`) tem `Math.sin` sem arredondar,
  fora do online por enquanto (backlog).
- `sane.ts:41` (`tup`) e `:47` (`spot`) conferem só os 3 primeiros números; `:112` aceita até 60 itens. `puzzle.ts:181-187` faz
  `for (k < height)` no portão: `[0,10,0,1e9,"g"]` trava a aba (MPOA2-01). `sane.ts:21` (`int`) recusa meias alturas: `coop_1..3`
  saem `null` (OR2-03). `sane.ts:55` aceita qualquer `ms`.
- Coop online: `online.ts:59` (`save: m.seat === 0`), `GameScene.ts:863` (mesma regra), `GameScene.ts:998-999` (`justDone` só
  no assento 0 e `window.setTimeout(…, 2600)` → `leaveOnline`, que fecha a ligação), `match.ts:310-312` (`maybeRematch` repete
  `lastLevel/lastDelay/lastMode`), `match.ts:44-50` (`saneMode`: coop desconhecido vira `{}` = Versus → `online.ts:51` sai
  calado), `GameScene.ts:4163-4179` (`onClose`/`onDesync`).
- `tools.ts:229` usa `deflate-raw` sem soma (OR2-01); `MakerScene.ts` não tem `readText`/COLAR.

**Regras desta rodada**
- **Desempenho primeiro.** Nenhuma mudança abaixo põe trabalho por quadro além de trocar `Math.sin` por uma conta
  com `+`/`*` (mais barata) e de somar ~8 inteiros ao resumo a cada 30 quadros. Tudo o mais é no import, na sala ou no fim.
- `online-determinism.cjs` (Versus) continua com **0 diferenças**; o Versus não usa `sea`/`puzzle`, então não pode mudar.
- **Arquivos proibidos** (equipe de arte, ao mesmo tempo): `src/game/coopscene.ts`, `coopboss.ts`, `coopart.ts`,
  `src/ui/coophud.ts`, `src/scenes/CoopScene.ts` e os de arte (`variants.ts`, `sheets.ts`, `kingsart.ts`, `sharkart.ts`,
  `crabart.ts`, `propart.ts`, `ui/props.ts`, `houses.ts`, `fieldart.ts`, `seaart.ts`, `fx.ts`, `secretfx.ts`, `BootScene.ts`,
  `shmup.ts`, `ui/shopart.ts`, `game/Hud.ts`, `ui/pixelart.ts`, `backdropart.ts`, `bake.ts`, `WorldScene.ts`, `MapScene.ts`,
  `ShopScene.ts`). `UIScene.ts` e `MenuScene.ts` também ficam de fora (não estão liberados). O que precisar deles está em
  "Pedidos a outras equipes".
- A equipe de qualidade vem depois nestes arquivos: deixar cada mudança com teste e sem código morto.

## Donos e arquivos (um arquivo, um dono)

| Dono | Arquivos |
|---|---|
| `mp-melhoria-versus` | `src/game/sea.ts`, `src/game/puzzle.ts`, `src/net/detmath.ts` (novo) e `detmath.test.ts` (novo), `src/net/match.ts`, `src/net/online.ts`, `src/net/session.ts`, `src/net/lockstep.ts`, `src/net/match.test.ts`, `src/net/coopnet.test.ts`, `src/net/session.test.ts`, `src/test/sea-det.test.ts` (novo), `src/scenes/GameScene.ts` (só: `setupCombo`, `netState`, `coopWin`, `startNet`, `restartMatch`), `src/scenes/OnlineScene.ts` |
| `mp-melhoria-oficina` | `src/editor/sane.ts`, `src/test/sane.test.ts`, `src/test/sane-abuse.test.ts` (novo), `src/editor/goals.ts`, `src/editor/tools.ts`, `src/editor/tools.test.ts`, `src/maker/store.ts`, `src/maker/endless.ts`, `src/maker/endless.test.ts`, `src/scenes/MakerScene.ts` |

`src/game/coopsave.ts` e `src/game/coopslot.ts` não precisam mudar nesta rodada (só são importados). Se o V3 precisar de
`withFriend`, `coopsave.ts` fica com o `mp-melhoria-versus`.

## Versus e coop online (mp-melhoria-versus)

| ID | Origem | Grav. | Mudança | Arquivos | Aceite |
|---|---|---|---|---|---|
| V1 | MR2-01, MR2-09 (parte `sea`), MPOA2 (voador) | **S1** | Regra do mar sem `Math.random` e sem trigonometria do motor. (a) Caixote: `phase = k` (índice do caixote na lista, inteiro) e balanço por quadro, não por ms: `f = Math.round(time / STEP_MS)`, `bob = triBob(f + 23 * k)` com onda triangular inteira de −2 a 2 e período ~188 quadros (o mesmo ritmo de hoje). (b) `src/net/detmath.ts`: `dsin(x)`/`dcos(x)` só com `+` e `*` (redução de faixa + polinômio de grau 7; o mesmo resultado em V8 e JavaScriptCore), usados nas águas-vivas (`sea.ts:389-391`) e numa `easeInOut(v)` própria para a maré (`sea.ts:246,252`) no lugar de `Phaser.Math.Easing.Sine.InOut`. (c) `GameScene.setupCombo`: fase do voador pelo índice do inimigo (`(i * 0.73) % 2`), não `Math.random`. Visual (facho do farol, tremor do canhão, balanço das tábuas) continua como está. | `sea.ts`, `detmath.ts`, `detmath.test.ts`, `src/test/sea-det.test.ts`, `GameScene.ts` (`setupCombo`) | `grep -n "Math.random\|Math.sin\|Math.cos\|Easing" src/game/sea.ts` só acha linhas de efeito visual (comentar cada uma com "só visual"); teste: `dsin/dcos` batem com um vetor de 64 valores guardado no repositório (igualdade exata) e erram < 1e-6 contra `Math.sin`; teste: duas `SeaSystem` (stub de Phaser de `src/test/phaser-stub.ts`) com o mesmo `coop_2` dão o mesmo `top` de todo caixote em 600 quadros; `online-determinism.cjs` (Versus) com 0 diferenças; custo por quadro igual ou menor (sem `Math.sin`) |
| V2 | MR2-08 | S3 | O resumo cobre o quebra-cabeça e a maré: `puzzle.netValues()` (bits de portão aberto, alavancas, x do bloco arredondado, quem carrega a chave, estado dos caranguejos) e `sea.netValues()` (`tidePhase` como número, `round(lvl.tide)`, bits das tábuas, nº de balas). Somados ao `misc` de `netState` só quando o sistema existe. | `puzzle.ts`, `sea.ts`, `GameScene.ts` (`netState`) | Teste: mudar o estado de um portão muda o `hash`; Versus sem `puzzle/sea` dá o mesmo `hash` de antes (`online-determinism.cjs` 0 diferenças); custo só a cada 30 quadros |
| V3 | MPP-02, MOJ2-07, MOP2-02, BM2-02, MPJ2-01(3) | S2 | O convidado também guarda o coop no **próprio** save: `online.ts` passa `save: true` aos dois assentos e `coopWin` dá `justDone` aos dois (o assento 1 vê o final depois do `coop_boss`, porque o `CoopScene` já mostra o final com `justDone === 'coop_boss'`). A dificuldade continua sendo a de quem criou a sala. A gravação é local, depois do fim, fora do lockstep e do `hash`. | `online.ts`, `GameScene.ts` (`coopWin`, linha do `save` em `:863`), `coopnet.test.ts` | Teste em `coopnet.test.ts`: depois de vencer `coop_1` pelo `linkPair`, os dois `coopsave` têm `coop_1` em `done`; `justDone` chega aos dois |
| V4 | MR2-10, MPAC2-03 | S2 | Fim de fase com confirmação dos dois, sem relógio real: no `coopWin` online, mandar `{t:'done', f: lock.frame}` pelo `ctrl` e só seguir (para V5 ou para o mapa) quando chegar o `done` do outro, ou depois de 15 s. No `onClose`, se esta cena já venceu (`ended` pelo `coopWin`) ou se o lockstep já tem os comandos do outro até o quadro do fim, não mostrar "O AMIGO SAIU": terminar a fase e salvar. Tirar o `window.setTimeout(…, 2600)`. | `match.ts` (`done`, `onPeerDone`), `match.test.ts`, `GameScene.ts` (`coopWin`, `startNet`) | Teste em `match.test.ts`: `done` chega pelo `ctrl` mesmo com o canal `game` perdendo tudo; teste em `coopnet.test.ts`: um lado 3 s atrasado ainda chega ao `markCoopDone` e não vê "O AMIGO SAIU" |
| V5 | MR2-03, MPJ2-01, MPP-01, MOP2-01, BM2-01, MR2-05 | S2 | PRÓXIMA FASE sem desfazer a sala. Depois do `done` dos dois (V4), a cena mostra, desenhado no próprio `GameScene` (sem `UIScene`/`coophud`): "PRÓXIMA FASE ▶ (A/Enter/toque)" e "MAPA (B/Esc)". PRÓXIMA chama `rematch(next)`; `maybeRematch` aceita o modo novo de quem criou: `next = COOP_LEVEL_IDS[i + 1]`, mesma `diff`. Antes do `start`, quem criou mede de novo (`measure(5)` + `delayFor`, MR2-05). O convidado vê "esperando {nome}…"; o `start` dele já é aceito (`wantRematch && peerWantsRematch`). Depois do `coop_boss` não há PRÓXIMA: os dois vão ao mapa com `justDone: 'coop_boss'` (final). MAPA sai como hoje (`leaveOnline` → `coop`). | `match.ts` (`rematch(next?)`, `maybeRematch`), `match.test.ts`, `coopnet.test.ts`, `GameScene.ts` (`coopWin`) | Teste com `linkPair`: vencer `coop_1` → os dois pedem → `onStart` com `coop.level === 'coop_2'` na **mesma** `OnlineMatch` (sem nova sala); o atraso é medido de novo; uma revanche do Versus continua repetindo a mesma fase |
| V6 | MPOA2-02, OR2-02, MPAC2-01, OR2-04, OR2-07 | S2 | Fase igual nos dois antes de começar, e mensagem de versão em vez de "o amigo saiu". (a) `start` e `room` ganham `sig?: number` = `hashValues([JSON.stringify(LEVELS[level])])`, calculado uma vez por `start` (no coop, sobre `LEVELS[coopIndex(id)]`). Quem entra compara antes de `begin`; diferente → os dois veem "A fase está diferente nos dois aparelhos (foi mexida no editor ou o jogo não atualizou). Escolham outra fase." e a sala continua aberta. Na sala, o aviso já aparece com o `room`, antes do COMEÇAR. (b) `saneMode` separa "pediu coop com fase desconhecida" → `{ mode: 'unknown' }`; o convidado manda `{t:'bye', why:'version'}` e os dois mostram "Vocês estão com versões diferentes do jogo. Atualizem os dois." (texto que já existe no `OnlineScene`). (c) No coop o `start` leva `level: -1` (vale o id). Peer antigo ignora os campos novos. | `match.ts`, `match.test.ts`, `online.ts`, `coopnet.test.ts`, `OnlineScene.ts`, `GameScene.ts` (`startNet`, texto do `why`) | Teste: `sig` diferente não chama `onStart` e dispara o aviso; `start` coop com `level:'coop_9'` → `why:'version'` nos dois lados (troca a expectativa "vira Versus" de `coopnet.test.ts`); peer sem `sig` começa como hoje; custo: um hash por partida |
| V7 | MR2-07, MR2-11 | S3 | Rastro do desync e lockstep enxuto. No `onDesync`, guardar a última divergência em `localStorage['skullshift.desync']` (`{build, mode, level, frame, detail}`) e mandar o próprio `detail` ao outro uma vez pelo `ctrl` (`{t:'desync', f, d}`, < 2 KB), guardando os dois lados. Em `lockstep.compare`, apagar de `reported/mySums/peerSums` o que estiver 600 quadros atrás; corrigir o comentário de `delayFor` ("+1, 3 a 10"). | `session.ts`, `session.test.ts`, `lockstep.ts`, `match.ts`, `GameScene.ts` (`startNet`) | Teste: depois de um desync forçado, `skullshift.desync` tem os dois `detail`; numa sessão de 36 000 quadros `reported.size` fica ≤ 21; nada por quadro |

## Oficina (mp-melhoria-oficina)

| ID | Origem | Grav. | Mudança | Arquivos | Aceite |
|---|---|---|---|---|---|
| O1 | MPOA2-01, OR2-03, MPOA2-07, MPOA2-11 | **S1** | Saneamento da 2ª camada e meias alturas. (a) Esquema por lista no `puzzle()` em vez do `spot` genérico: `gates` `[s,t,h, altura 1–9, id ID_RE]`, `ladders` `[s,t,h, toH −2–9]`, `trees` `[s,t,h, len 1–8]`, `crabs` `[s,t,h, range 1–20]`, `blocks` `[s,t,h, 'red'\|'blue']`, `plates` `[s,t,h, id ID_RE]`; nas outras listas, todo número depois do 3º inteiro de −2 a 40; item fora do esquema sai. (b) `ms` (alavanca/vela) inteiro de 500 a 30 000; fundo com `s` 0,2–4, `v` −200–200, `x` 0–51 200, `y` −2 000–2 000; `doors[].to` com `ID_RE`; no `puzzle`/`haunt` só as chaves primitivas conhecidas (`keyOnCrab`…). (c) **Alturas** (`h` de `seg`, `spot`, `at`, `toH`) finitas, múltiplas de 0,25, de −2 a 9 (`Number.isInteger(h * 4)`); tile, comprimento e altura do portão continuam inteiros. (d) A varredura do `sane.test.ts` faz `await import('../game/coopslot')` antes de montar as fases. | `sane.ts`, `src/test/sane.test.ts`, `src/test/sane-abuse.test.ts` (novo) | `sane-abuse.test.ts`: `[0,10,0,1e9,"g"]`, `trees[3]=1e7`, `crabs[3]=1e9`, `blocks[3]='x'`, `ms:-1e15`, fundo `s:1e9/x:1e300`, `foo:1e9` saem, cada caso em < 50 ms; **130 de 130 fases do jogo (com as 4 do coop) passam por `editableOf` → `saneEditable` sem perder nenhuma folha** (comparação profunda) |
| O2 | MPOA2-06 | S3 | Texto limpo: `cleanLine(s, n)` em `goals.ts` (tira `\p{Cc}` e os bidi U+200E/F, U+202A–202E, U+2066–2069; junta espaços; corta por letra) usada em `name`, `intro`, `winText`, placa e gatilho de placa em `sane.ts`, e no lugar do `slice(0,40)` de `store.ts`. | `goals.ts`, `sane.ts`, `store.ts`, `src/test/sane.test.ts` | Teste: `'\u202eabc\n\nx'` → `'abc x'`; nome com emoji na letra 40 não fica partido |
| O3 | OR2-01, OR2-09, OR2-08 | S2 | Selo no código: `SKS1-<corpo>.<fnv32 do corpo em base36>` (FNV-1a de `store.ts`). O jogo antigo para no `.` e lê como hoje; o novo confere: sem selo aceita, selo errado → `why:'typo'` ("Uma letra do código mudou no caminho. Peça para copiar de novo."). A baixada guarda o selo; ao repassar, mantém `share` só se o `ed` reproduz o selo. `id` em `COOP_LEVEL_IDS` → "Este é um código de fase do coop: abra pelo editor". | `tools.ts`, `tools.test.ts`, `store.ts`, `MakerScene.ts` (mensagens) | Teste: 600 trocas de uma letra no código de `caravan` → 0 fases diferentes aceitas; código antigo sem selo continua abrindo; orçamento de tamanho (OR2-05a): fases do jogo ≤ 1 200 letras; custo só ao gerar/colar |
| O4 | benchmark (COLAR), MOJ2-02, MOJ2-04, MOJ2-09 | S2 | Colar e mandar mais fácil. Botão **📋 COLAR** no "Jogar código" com `navigator.clipboard.readText()` só no clique e só se existir; recusa → foca o campo e diz "aperte Ctrl+V". COPIAR leva a frase "Joga minha fase "{nome}" no Skullshift! Abra a Oficina › Jogar código e cole: SKS1-…" (`trf`), com "copiar só o código" ao lado. O fundo do diálogo não fecha com texto digitado; `.mk-modal,.mk-modal *{box-sizing:border-box}` e a fonte do jogo no `.mk-modal`. Baixada sem prova: aviso no diálogo de compartilhar. | `MakerScene.ts` | Teste: o texto copiado passa por `decodeLevelWhy` e dá `ok`; e2e/medida a 390 px: tocar fora com texto colado não fecha, a caixa não passa da borda; textos novos nos 11 idiomas (`retext.py`) |
| O5 | MOJ2-03, MOP2-06 | S2 | O Desafio sem fim explica o sorteio: `endlessPool` devolve também `{ semProva, filtradas }`; o diálogo mostra "3 baixadas · 1 ⚠ sem prova não entra · 2 no sorteio" e "Falta 1 fase com prova" (ou "Tire o filtro" + "Usar todas as baixadas"); o botão da aba mostra "(2/3)" abaixo do mínimo. | `endless.ts`, `endless.test.ts`, `MakerScene.ts` | Teste: 3 baixadas com 1 sem prova → `{ pool: 2, semProva: 1 }`; com filtro → `filtradas` certo; textos nos 11 idiomas |

**Ordem de trabalho:** V1 e O1 primeiro (S1). Depois V3 → V4 → V5 (cada um usa o anterior), V6, V2, V7; e O3, O4, O5, O2.

## Pedidos a outras equipes

- **Arte / coop (`src/ui/coophud.ts`):** se quiserem a tela de fim do coop online no estilo do HUD, desenhar dois botões
  "PRÓXIMA FASE ▶" e "MAPA" que chamem `scene.events.emit('coop-next')` / `'coop-map'`. O V5 escuta esses dois eventos e já
  funciona sem eles (texto simples no `GameScene`).
- **Arte / coop (`src/scenes/CoopScene.ts`):** nada obrigatório. Opcional, depois do V3: selo "🤝 com amigo" no mapa para fases
  vencidas online (o V3 pode gravar `withFriend: true` no `coopsave` se pedirem; avisar o `mp-melhoria-versus`).
- **Coop (`src/game/coopscene.ts`):** nada. O V3 só muda a flag `save` que chega ao diretor; o `finish()` (`:575`) continua igual.
  Se o V4 precisar do quadro exato do fim, ler `this.coop` pelo `GameScene` em vez de mexer no diretor.
- **Dono do `UIScene.ts` (qualidade):** no Desafio sem fim, "PASSAR FASE" grátis numa fase com `clears === 0` (MPOA2-04a) precisa
  trocar o rótulo `UIScene.ts:464`; fica para quando o arquivo estiver livre.
- **Dono do `MenuScene.ts`:** o link `#fase=SKS1-…` (MOJ2-01) lê o `#` no boot, como o `?sala=`; precisa de 3 linhas lá.

## Para o mp-verificador (depois)

MR2-02 e MPAC2-05: `startLocalMatch({ mode: 'coop' })`, `online-determinism.cjs` rodando `coop_1..3` e `coop_boss` 45 s cada
(meta 0), um recomeço com `hold()` no meio, e `?lag=150&jit=40&loss=0.02` no transporte de teste. É o teste que teria achado o
V1 sozinho. MPJ2-11: `tests/e2e/online-coop.cjs` (sala → coop → vencer `coop_1` → PRÓXIMA FASE). OR2-05: orçamentos de tamanho.

## Backlog (uma frase cada)

- **Janelas do coop com atraso** (MPP-03, S2): `late = min(delay, 6)` em `coop.ts` para passe perfeito e contra no troll; mexe na
  regra, então só depois de medir `perfectCatches` online com atraso 6 (MPP-09).
- **Reconexão do coop pelo checkpoint** (MR2-04, BM2 rejoin) e **desync do coop recomeça a fase** (MOP2-04): `start` com
  `from {screen, lives}` / `{t:'redo', frame}`; depois do V7 dizer quanto acontece.
- **CONTINUAR SOZINHO** na queda definitiva (BM2-03): trocar o controle do assento perdido pelo robô de dupla.
- **Pausa online honesta** (MPJ2-02, MPP-04): bit `menu` no `NetIntent` e corte de 180 s com `peerAway`; precisa do `UIScene`.
- **Escolha Pico/Bolota** (MPP-05, MOP2-03): `coop.swap` no `start`; precisa do `spawnPlayers` do coop (arte/coop trabalhando agora).
- **Fases liberadas pelos dois na sala** (MPJ2-07): o convidado manda as suas no `hello`; fica fácil depois do V3.
- **Sala mais clara** (MPJ2-04 aviso de revanche, MPJ2-05 "você é BOLOTA", MPJ2-06 foco em `level`, MPJ2-08 entrar na 5ª letra,
  MPJ2-10 nome, MOJ2-06 convite com modo e fase, MPAC2-04 faixa do `start`): todos no `OnlineScene`, rodada 3.
- **Versus** (MPP-06 choque no mesmo quadro, MPP-07 vento e borda, MPP-08 melhor de 3 com placar, MPP-09 log e CPU com semente,
  MPJ2-03 destino de saída, MPJ2-09 Versus local): depois de medir partidas.
- **Ping na partida** (MR2-06): `● 48 ms` com 1 `ping` a cada 2 s; precisa do `UIScene`.
- **Hash de regras no `hello`** (MPAC2-02) e **resumo do lutador completo** (MPAC2-06): o V6 cobre o caso mais comum (fase); o resto
  na rodada 3.
- **`combo.ts` `hoverFeet` com `dsin`** (MR2-09 parte 2): quando o voador entrar no online.
- **Oficina** (MPOA2-04 PASSAR grátis, MPOA2-05 GUARDAR COMO OUTRA, MPOA2-10 `isFoeId`, OR2-06 orçamento de espaço,
  MOJ2-01 ENVIAR ↗ e `#fase=`, MOJ2-05 filtros no celular, MOP2-07 a MOP2-12): rodada 3; MOP2-10 (4 fases da casa) e MOP2-11
  (autor e tempo no código) são os de maior valor.
- **Oficina no online** (MPOA2-03, MOJ2-08, MOP2-05): só desenho na ARQUITETURA §6 ("fica fora do coop online v1"); depois do V6.
- **Steam Remote Play Together** (benchmark): marcar na loja e testar com 2 controles; não é código.
- **Rollback e TURN** (rodada 1): continuam grandes.
