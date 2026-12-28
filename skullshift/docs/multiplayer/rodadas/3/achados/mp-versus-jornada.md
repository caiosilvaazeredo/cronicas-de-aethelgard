# Achados — mp-versus-jornada (multiplayer, rodada 3)

Lentes: **Nielsen** (H1 estado visível, H3 controle e liberdade, H4 consistência, H5 prevenção de erro, H9 recuperação) e
**PLAY/PENS** (o jogo ensina a si mesmo; relação e competência). Escopo: Versus local e online e o coop online pela mesma
sala, do menu à revanche / PRÓXIMA FASE.

Fontes: código da cópia servida em `:5182` (`scratchpad/frozen9`; `OnlineScene.ts`, `online.ts`, `match.ts`, `UIScene.ts`,
`invite.ts`, `input.ts`, `LoadoutScene.ts`, `ControlsScene.ts` são iguais à árvore de trabalho; `GameScene.ts` e
`CoopScene.ts` diferem só em arte/retrato, não nas linhas citadas). Capturas `validacao/multiplayer/rodada-3/capturas/telas/`
(`online_*`, `menu_modos_*`, `coop_mapa_*`; não há sala nem fim online). Para ver a sala rodei **um** e2e:
`URL=http://localhost:5182/ SHOT_DIR=… node tests/e2e/online-lobby.cjs` → **OK nos dois modos** (Versus e Coop; 0
divergências; 3 min 4 s com a CPU carregada; capturas `lobby-{versus,coop}-{host,join,ready,game}.png` no scratchpad,
não comitadas).

**Conferido como resolvido no coop v1.2 / rodada 2 (não repito):** PRÓXIMA FASE na mesma sala e `done` dos dois
(`GameScene.ts:1043-1095`, `coopNetEnd`), o convidado salva e vê o final (`coopSeatArgs` `save: true`, `coopMapData`
com `justDone` para os dois, `match.ts:80-87`), título do convidado ligado ("Ligado à sala do amigo", `OnlineScene.ts:442-449`),
"Jogador N" na sala (`peerLabel`, `:46-50`), setas da sala longe da borda em pé (`:270-283`), `online-lobby.cjs` testando o
Versus de novo (B8, ArrowDown antes do ArrowRight) e `startLocalMatch({ mode: 'coop' })` (B4). Observação: o parâmetro
`_seat` **continua** sem uso em `coopSeatArgs`/`coopMapData` (`match.ts:80,85`) — inofensivo, só limpeza (B10).

## Mapa da jornada (cliques, rodada 3)

| Caminho | Telas e cliques | Meta |
|---|---|---|
| Online Versus, quem cria | JOGAR → ONLINE → CRIAR SALA → COMEÇAR = **4** | ≤ 4 ✔ |
| Online Coop, quem cria (menu) | JOGAR → ONLINE → CRIAR SALA → COOP → COMEÇAR = **5** | ≤ 4 ✘ (igual à rodada 2) |
| Online Coop, pelo mapa do coop | JOGAR ONLINE → CRIAR SALA → COMEÇAR = **3** a partir do mapa | ✔ |
| Quem entra pelo link | **0** | ✔ |
| Quem entra pelo código | JOGAR → ONLINE → ENTRAR → 5 letras → OK/Enter = **4 + digitar** | ≤ 3 ✘ |
| Campanha coop online (4 fases) | **1 sala**: PRÓXIMA FASE nos dois a cada fase (era 4 salas) | ✔ melhorou muito |
| Revanche Versus / PRÓXIMA FASE | os dois pedem; quem não pediu **não sabe** que o outro pediu | — |
| Qualquer queda/saída no meio | **menu de modos**, também no coop (o e2e coop confirma: "quem ficou … voltou ao menu") | — |

---

### MPJ3-01 — Três nomes para a mesma pessoa: "Jogador 2" na sala, "PLAYER 2" na partida, "Player 2" nas falas do coop
- Lente: Nielsen H4 / PENS (relação, identidade)   Camada MDA: estética
- Gravidade: S3   Alcance: toda partida online sem nome escolhido (o caso padrão)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: a sala agora diz "JOGADOR 2 ENTROU · PING 150 MS" (`peerLabel`, `OnlineScene.ts:46-50`; captura
  `lobby-coop-ready.png`), mas `bindOnline` passa `seatNames` (`online.ts:69`), que devolve `Player ${s + 1}` sem tradução
  (`invite.ts:31`). Na partida Versus o HUD mostra "PLAYER 1 / PLAYER 2" em inglês (`lobby-versus-game.png`). No coop o HUD
  mostra PICO/BOLOTA (`lobby-coop-game.png`), mas as falas de fim usam `nameOf` → "esperando Player 2…", "Player 2 saiu da
  partida coop" (`GameScene.ts:1049,1059,1070,4297-4299`). O conserto B5 ficou só na sala.
- Por quê: o nome do amigo é o laço da partida amigável; trocar de nome (e de idioma) entre telas parece outro jogador.
- Proposta: mover a regra de `peerLabel` para `seatNames` (`trf('Jogador {0}', s + 1)` para nome padrão) e apagar `peerLabel`;
  no coop, com nome padrão, usar o nome do personagem (`Pico`/`Bolota`) em `names`, como o HUD já faz. Teste em
  `invite.test.ts`. Dono sugerido: melhoria-versus.

### MPJ3-02 — "PAUSA" online não pausa: no coop custa vidas da dupla, e SAIR DA PARTIDA não pede confirmação
- Lente: Nielsen H2/H5   Camada MDA: dinâmica
- Gravidade: S2 (coop) / S3 (Versus)   Alcance: toda partida online   Custo estimado: P–M   Custo de desempenho: 1 bit por quadro
- Evidência: igual à rodada 2 (MPJ2-02, ficou no backlog "Pausa online honesta"): `UIScene.ts:457` não pausa no online e o
  título é sempre 'PAUSA' (`:506`); a entrada local vira vazia com o menu aberto (`quiet`, `GameScene.ts:4262`); "SAIR DA
  PARTIDA" chama `leaveOnline(g)` direto (`:480`). Agora que a campanha coop inteira é jogada numa sala só (PRÓXIMA FASE),
  a chance de alguém abrir o menu no meio de uma fase cresceu; o amigo não recebe aviso nenhum.
- Por quê: abrir o menu para mexer no volume afoga o personagem e gasta vidas **do outro**; é a quebra de confiança mais fácil.
- Proposta: a mesma, em dois passos baratos: (1) já nesta rodada, título "MENU — A PARTIDA CONTINUA" no online e SAIR pedindo
  SIM/NÃO (NÃO em foco) — só `UIScene`; (2) bit `menu` no `NetIntent` (bit 15 livre, `input.ts:29-33`) para o outro ver
  "{nome} abriu o menu" e o diretor do coop congelar câmera/balão/chefe enquanto ele estiver ligado (determinístico).
  Dono sugerido: melhoria-versus (UIScene/input) + coop-programador-jogo (diretor).

### MPJ3-03 — Toda queda ou saída no meio ainda cai no menu de modos, também quem veio do mapa do coop
- Lente: Nielsen H9 / H3   Camada MDA: dinâmica
- Gravidade: S2   Alcance: saídas, quedas, versões diferentes e anulação (Versus e Coop)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `leaveOnline` tem destino padrão `menu/modes` (`online.ts:87`) e é chamado sem destino por `end()` em
  `GameScene.ts:4278` (O AMIGO SAIU / CAIU / W.O. / anulada), pela pausa (`UIScene.ts:480`), por ENCERRAR (`:603`) e por SAIR
  no fim do Versus (`:1250`). Só a vitória do coop usa `coopMapData` (`GameScene.ts:1046`). O próprio e2e confirma no coop:
  a aba que ficou espera `isActive('menu')` (`online-lobby.cjs`, fim do `run`) e passou.
- Por quê: depois de um problema o caminho de volta é refazer tudo; no coop ainda tira o jogador do mapa e do capítulo.
- Proposta: `leaveOnline(scene)` escolhe pelo modo: coop → `{ key: 'coop', data: { stage: 'map' } }`; Versus → `{ key: 'online' }`
  com o status "a sala acabou — CRIAR SALA de novo". Ajustar a espera do e2e coop para `isActive('coop')`. Dono sugerido: melhoria-versus.

### MPJ3-04 — Revanche e PRÓXIMA FASE mudas: quem ainda não apertou não sabe que o amigo já pediu
- Lente: Nielsen H1 / PENS (relação)   Camada MDA: estética
- Gravidade: S3   Alcance: fim de toda partida online (Versus e cada fase do coop)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `case 'again'` só liga `peerWantsRematch` e chama `maybeRematch()` (`match.ts:335-338`), sem callback. No Versus
  só o botão de quem pediu muda ("ESPERANDO O AMIGO…", `UIScene.ts:1248`). No coop, quem pediu vê "esperando {nome}…" e o outro
  continua vendo "PRÓXIMA FASE ▶ (A/Enter/toque)" igual (`GameScene.ts:1062-1072`). Com a campanha numa sala só, esse momento se
  repete 3 vezes por sessão.
- Proposta: `onPeerRematch(cb)` no `case 'again'`; Versus: botão "REVANCHE ✔ {nome} quer!" pulsando + `sfx('select')`; coop:
  `main` vira "{nome} quer a próxima! ▶ (A/Enter)". Dono sugerido: melhoria-versus.

### MPJ3-05 — Na partida online ninguém diz "você é este"; no coop o convidado não sabe que é Bolota
- Lente: PLAY (o jogo ensina) / Nielsen H1   Camada MDA: dinâmica
- Gravidade: S3   Alcance: primeiro segundo de toda partida online (sobretudo quem entra pelo link)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: nenhuma ocorrência de "VOCÊ"/"você é" em `GameScene.ts`, `UIScene.ts`, `coophud.ts`, `src/net/`. No Versus os dois
  são esqueletos iguais, azul e vermelho (`lobby-versus-game.png`): o convidado é sempre o vermelho/P2, e só descobre mexendo.
  Na sala do convidado só há modo/fase/dificuldade (`onRoom`, `OnlineScene.ts:395-402`); a abertura e as dicas da dupla ficam
  no `CoopScene`, que o convidado pelo link nunca vê (MPJ2-05 continua aberto).
- Por quê: em luta, perder o primeiro segundo procurando o próprio boneco é perder a troca; no coop, é a dupla presa na 1ª placa.
- Proposta: (1) na sala dos dois, uma linha "VOCÊ: PICO (azul)" / "VOCÊ: BOLOTA (vermelho)" no coop e "VOCÊ: P2 (vermelho)" no
  Versus, cor de `PLAYER_HEX`; (2) nos 2 s iniciais da partida, uma seta "VOCÊ" sobre o próprio lutador (`net.seat`), só
  visual, fora da simulação; (3) no coop, as três dicas da dupla (`TEAM_HINT`, já exportável) na sala do convidado.
  Dono sugerido: melhoria-versus (OnlineScene/UIScene), textos do coop-roteirista.

### MPJ3-06 — Sala: Coop custa 5 cliques pelo menu, ◀ ▶ abre na linha do modo e a troca de modo passa calada para o convidado
- Lente: Nielsen H4 / H1   Camada MDA: estética
- Gravidade: S3   Alcance: sala de quem cria e de quem entra   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: o foco começa em `'mode'` (`OnlineScene.ts:121`) e ◀ ▶ nessa linha alterna Versus↔Coop (`shift`); o próprio e2e
  precisou de ArrowDown para trocar a fase do Versus. No convidado o texto da sala só é trocado (`noTr(this.roomText).setText`,
  `:402`), sem pulso nem som, e pode mudar um instante antes do COMEÇAR. Ponto forte: a captura `lobby-coop-ready.png` mostra
  as três linhas claras, com seta da linha em foco amarela e as outras cinza.
- Proposta: lembrar o último modo online em `settings` (corta o 5º clique) e abrir o foco em `'level'` quando o modo já veio
  certo; no convidado, pulso de 300 ms + `sfx('select')` quando modo ou fase mudam. Dono sugerido: melhoria-versus.

### MPJ3-07 — JOGAR ONLINE do mapa do coop ignora a fase escolhida no mapa
- Lente: Nielsen H4 (consistência) / H5   Camada MDA: dinâmica
- Gravidade: S3   Alcance: atalho do mapa do coop   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: o botão manda só `{ mode: 'coop' }` (`CoopScene.ts:503`); `OnlineScene.init` escolhe a 1ª fase liberada ainda não
  vencida (`OnlineScene.ts:119`). Quem quer **rejogar** a FASE 2 com um amigo seleciona a FASE 2 no mapa, aperta JOGAR ONLINE e
  a sala abre na FASE 3 (ou no chefe). A dificuldade vem do save, não do que o mapa mostra.
- Proposta: `{ mode: 'coop', coop: { level: COOP_LEVEL_IDS[this.sel], diff: this.diff } }` e o `init` aceitar esse par se a fase
  estiver em `coopOpen()`. Duas linhas. Dono sugerido: melhoria-versus.

### MPJ3-08 — Coop online: só valem as fases que o anfitrião liberou, sem explicação
- Lente: PENS (competência) / Nielsen H1   Camada MDA: dinâmica
- Gravidade: S4   Alcance: sala coop   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: igual a MPJ2-07: `coopOpen()` lê só o save local (`OnlineScene.ts:53-56`); um anfitrião novo tem só `coop_1` e as
  setas da linha da fase ficam amarelas mas não fazem nada. Efeito novo do V3: o convidado que vence `coop_3` com um amigo grava
  `coop_3` sem `coop_1`/`coop_2`, e o mapa dele fica com buracos (`coopUnlocked`, `coopsave.ts:114-117`: `coop_2` trancada,
  `coop_boss` aberta).
- Proposta: o convidado manda as fases vencidas no `hello` (saneadas por `COOP_LEVEL_IDS`); a sala oferece a união com
  "liberada por {nome}"; com uma só, setas cinza e "joguem a FASE 1 para liberar a próxima". Dono sugerido: melhoria-versus.

### MPJ3-09 — Entrar pelo código: Enter incompleto digita letra escondida, X do controle não apaga, não entra na 5ª letra
- Lente: Nielsen H5 / H7   Camada MDA: estética
- Gravidade: S3   Alcance: quem entra pelo código (teclado, controle, toque)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: Enter com menos de 5 letras chama `press(KEYS[this.gridSel])` (`OnlineScene.ts:580`), e a grade começa no "2";
  o comentário promete "X apaga" (`:603`) e `update()` não lê o X; com 5 letras `press` só move o foco ao OK
  (`:460-470`; `lobby-coop-join.png` mostra o OK destacado esperando mais um toque). É o que separa quem entra da meta ≤ 3.
- Proposta: `press()` chama `tryJoin()` ao completar a 5ª letra; Enter incompleto só pisca o campo; `hit('x')` → `press('⌫')`
  (com `x: b(2)` em `st`). Dono sugerido: melhoria-versus.

### MPJ3-10 — Sem ping nem sinal da conexão durante a partida
- Lente: Nielsen H1   Camada MDA: estética
- Gravidade: S4   Alcance: toda partida online   Custo estimado: P   Custo de desempenho: nenhum (lê um número a cada 30 quadros)
- Evidência: o ping aparece só na sala do anfitrião ("ping 150 ms", `OnlineScene.ts:246`); o convidado nunca vê o número
  (`:490`, "conectado com…"). Na partida só existe a faixa de espera, que aparece quando já travou (`netWaitTick`, `UIScene.ts:562-590`);
  na captura `lobby-versus-game.png` (CPU carregada) o convidado vê "ESPERANDO O AMIGO…" logo no começo sem saber se é a rede dele
  ou a do outro. Já estava no backlog aceito ("ping na partida"); continua sem dono.
- Proposta: um ícone de 3 barras no canto do HUD (cor por `delay`/`jitter` já medidos), com o número em ms ao segurar/olhar a pausa;
  mostrar o ping também ao convidado na sala. Dono sugerido: melhoria-versus.

### MPJ3-11 — Versus local: "Como jogar" toda vez e VOLTAR dos poderes leva ao menu
- Lente: Nielsen H7 / H3   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo Versus local   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: igual às rodadas 1 e 2 (MPJ-08, MPJ2-09): `ControlsScene.ts:365` sempre vai a `howto`; `LoadoutScene.ts:75,95,212`
  (VOLTAR, ESC, B) vão a `menu`. Continuam 5 telas do menu à luta, e trocar de controle obriga a refazer controles → como jogar.
- Proposta: a mesma (guardar `howtoSeen.versus` e pular na 2ª vez, com "COMO JOGAR" no loadout; VOLTAR do loadout → `controls`
  com `devices`/`level`). Dono sugerido: melhoria-versus.

### MPJ3-12 — Faltam capturas e e2e da jornada online inteira (sala do convidado ligado, fim, PRÓXIMA FASE, queda)
- Lente: método (PLANO: "mensagem clara em toda falha")   Camada MDA: —
- Gravidade: S4   Alcance: verificador   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `validacao/multiplayer/rodada-3/capturas/telas/` só tem `online_*` (tela inicial); o `online-lobby.cjs` fotografa
  a sala do anfitrião e a grade do convidado **antes** de ligar, nunca o convidado ligado; o `e2e-coop-online.cjs` cobre a
  PRÓXIMA FASE sem `SHOT_DIR`. Não há imagem do fim online (Versus nem coop), da pausa online nem da faixa ESPERAR/ENCERRAR.
- Proposta: no `online-lobby.cjs`, uma foto `lobby-${MODE}-guest-ready.png` depois do `onRoom`; no `e2e-coop-online.cjs`, fotos do
  fim com PRÓXIMA FASE nas duas abas e do fim do chefe; no coletor da rodada, entrar na sala com `?online=local` e fotografar
  os dois lados. Dono sugerido: verificador.

## O que está bom (não estragar)

- **A campanha coop online é uma sessão só**: PRÓXIMA FASE na mesma sala, com o atraso medido de novo e o `done` dos dois
  (`coopNetEnd`, `GameScene.ts:1043-1095`); depois do chefe os dois vão ao mapa com `justDone: 'coop_boss'` e veem o final. O maior
  atrito da rodada 2 (4 salas, 4 códigos) sumiu.
- **O convidado guarda o próprio progresso** (`save: true` nos dois assentos) — a relação do coop vale para os dois.
- **Sala legível**: modo, fase e dificuldade em três linhas com a linha em foco destacada; o convidado vê "COOP · FASE 1 · A Toca
  da Fronteira / PADRÃO · 8 vidas da dupla" (saída do e2e) e o título "Ligado à sala do amigo".
- **Atalho JOGAR ONLINE no mapa do coop** e VOLTAR que devolve ao mapa: 3 cliques do mapa à partida.
- **Fins honestos e explicados** (W.O., "O AMIGO CAIU · partida sem resultado", VERSÕES DIFERENTES, fase diferente mantendo a sala),
  faixa ESPERAR/ENCERRAR e cancelar que cancela de verdade (e2e: "cancelar: ok" nos dois modos).
- **Convite por link com 0 cliques** e Versus em 4 cliques; e2e da sala verde em Versus e Coop, 0 divergências, mesmo com a CPU carregada.
