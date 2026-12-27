# Achados — mp-versus-jornada (multiplayer, rodada 2)

Lentes: **Nielsen** (H1 estado visível, H3 controle e liberdade, H5 prevenção de erro, H9 recuperação) e **PLAY/PENS**
(o jogo ensina a si mesmo; relação e competência). Escopo: Versus local e online, do menu à revanche, e o **desenho do coop
online pela mesma sala** (`docs/coop/ARQUITETURA.md` §6).

Fontes: Versus no código congelado (`git show 7212a3c:…`); o coop online é lido **como plano** na árvore de trabalho ainda
não comitada (`src/scenes/OnlineScene.ts`, `src/net/online.ts`, `src/scenes/GameScene.ts`, `src/net/session.ts`) — as
linhas citadas dessas quatro são da árvore de trabalho, que mudou durante a leitura; por isso cito também o nome da função. `src/net/match.ts` (já com `mode:'coop'`),
`UIScene.ts`, `CoopScene.ts:172-178` e `coopscene.ts` são iguais nos dois. Capturas `validacao/multiplayer/rodada-2/capturas/telas/`
(`online_*` mostra a tela inicial congelada, "Jogue o Versus…"; não há captura da sala, do fim online nem do coop online).

**Não repito o que a rodada 1 resolveu**: cancelar sala (V6/MPJ-01, `cancel()` e `attempt`; congelado `7212a3c:OnlineScene.ts:143-157`), fim justo W.O./anulada (V4),
espera com ESPERAR/ENCERRAR (V5), aviso de instável (V3). **Nem o backlog já aceito**: botão COLAR, ping na partida, série
melhor de 3, `SKW1-`, `#fase=`. Onde um item da rodada 1 que **não entrou** (MPJ-02/04/05/06/08/10) piora com o coop, ele
volta com a evidência nova.

## Mapa da jornada (cliques, rodada 2)

| Caminho | Telas e cliques | Meta |
|---|---|---|
| Online Versus, quem cria | JOGAR → ONLINE → CRIAR SALA → COMEÇAR = **4** | ≤ 4 ✔ |
| Online **Coop**, quem cria (menu) | JOGAR → ONLINE → CRIAR SALA → COOP (toque na palavra ou ↑ ◀) → COMEÇAR = **5** | ≤ 4 ✘ |
| Online Coop, quem cria (mapa do coop) | … mapa → JOGAR ONLINE → CRIAR SALA → COMEÇAR = **3** a partir do mapa | ✔ |
| Quem entra pelo link | **0** | ≤ 3 ✔ |
| Quem entra pelo código | JOGAR → ONLINE → ENTRAR → 5 letras → OK/Enter = **4 + digitar** | ≤ 3 ✘ |
| **Campanha coop online (4 fases)** | a cada fase vencida a ligação fecha: **4 salas, 4 códigos**, ~4×4 cliques do anfitrião e 4 convites | — |
| Revanche Versus | REVANCHE nos dois; quem não apertou não sabe que o outro apertou | — |
| Qualquer saída do online | cai no **menu de modos** (Versus e Coop), sala perdida | — |

---

### MPJ2-01 — Coop online: cada fase vencida desfaz a dupla; o convidado não vê o final nem guarda progresso
- Lente: PENS (relação, competência) / Nielsen H3   Camada MDA: dinâmica
- Gravidade: S2   Alcance: coop online inteiro (4 fases + chefe)   Custo estimado: M   Custo de desempenho: nenhum
- Evidência: na vitória do coop online, `GameScene.ts:993-1000` (árvore de trabalho) chama `leaveOnline(this, { key: 'coop', … })`
  depois de 2,6 s: `leave()` manda `bye` e fecha o `OnlineMatch` (`match.ts:343-346`). Para jogar a fase seguinte os dois
  refazem a sala (mapa → JOGAR ONLINE → CRIAR SALA → CONVIDAR → amigo abre o link → COMEÇAR) **a cada fase**. Só o assento 0
  recebe `justDone` (`GameScene.ts:998`); o `CoopScene` só mostra o final quando `justDone === 'coop_boss'`
  (`CoopScene.ts:178`) e só grava a fase com `justDone` (`:172`): **quem entrou vence o Troll do Vau com o amigo e volta para o
  próprio mapa, onde `coop_2..boss` continuam trancados e sem final**. O "selo jogado com amigo" de ARQUITETURA §5 não existe.
- Por quê: o coop é uma campanha curta feita para jogar de uma sentada; desligar a dupla entre fases é o maior atrito da
  jornada, e o convidado sai sem nada do momento mais forte (o final).
- Proposta: (1) na vitória online, **não** chamar `leaveOnline`: abrir uma tela de fim coop com "PRÓXIMA FASE ▶" (pedida pelos
  dois, reaproveitando `rematch()`/`maybeRematch()` com `lastMode.coop.level` trocado pela próxima liberada do anfitrião —
  um campo a mais no `start`, já saneado por `saneMode`) e "VOLTAR AO MAPA"; (2) no `coop_boss`, os dois vão para `stage: 'ending'`;
  (3) o convidado grava `done` com uma marca `withFriend` (ou ao menos o selo) — as fases do coop são amigáveis, sem ranking, não há o
  que proteger. Dono sugerido: coop-programador-jogo (GameScene/online) + melhoria-versus (OnlineScene).

### MPJ2-02 — "PAUSA" online não pausa: no Versus é aviso enganoso, no coop vira perder vidas da dupla
- Lente: Nielsen H2/H5   Camada MDA: dinâmica
- Gravidade: S2 (coop) / S3 (Versus, MPJ-04 não entrou na rodada 1)   Alcance: toda partida online   Custo estimado: P–M   Custo de desempenho: um bit por quadro
- Evidência: `UIScene.ts:442-443` não pausa no online e `:492` escreve "PAUSA"; com o menu aberto a entrada local vira
  `emptyIntent()` (`GameScene.ts:4145-4146`, `quiet()`); "SAIR DA PARTIDA" sai sem confirmar (`UIScene.ts:466`). No coop o
  personagem parado continua dentro da regra: a câmera espera e puxa (`camWait`/`camPull`, `coopscene.ts:762-770`), o troll
  continua atacando e a queda gasta vida da dupla (`'wipe'`, `:736`). MECANICAS §7 pede "online = pausa só se os dois
  confirmarem" e ARQUITETURA §6.4 aceita "não pausar" na v1 — mas sem dizer isso na tela. O amigo não recebe aviso nenhum.
- Por quê: no coop, abrir o menu para mexer no volume custa vidas **do outro**; é a quebra de confiança mais fácil de acontecer.
- Proposta: o `NetIntent` usa 15 de 16 bits (`input.ts:21`, 4 de movimento + 11 flags): pôr `menu` no bit 15, ligado por `quiet()`.
  Como as duas entradas de cada quadro são conhecidas nos dois aparelhos, o diretor do coop pode **congelar os relógios da regra**
  (câmera, balão, chefe) enquanto algum `menu` está ligado — determinístico e sem mensagem nova; o outro vê "{nome} abriu o menu".
  No Versus basta o aviso ao outro e o título "MENU — A PARTIDA CONTINUA". Nos dois: SAIR pede SIM/NÃO (NÃO selecionado). Dono
  sugerido: melhoria-versus (input/UIScene) + coop-programador-jogo (diretor).

### MPJ2-03 — Toda saída do online ainda cai no menu de modos — agora também quem veio do mapa do coop
- Lente: Nielsen H9 / H3   Camada MDA: dinâmica
- Gravidade: S2   Alcance: saídas, quedas e anulação (Versus e Coop)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `leaveOnline` tem destino padrão `{ key: 'menu', data: { stage: 'modes' } }` (`online.ts:65`, congelado) e é chamado por
  SAIR no fim (`UIScene.ts:1241`), SAIR DA PARTIDA (`:466`), ENCERRAR (`:589`) e pelas quedas/anulação (`GameScene.ts:4161`,
  árvore de trabalho). O plano novo guarda `from: 'coop'` só para o VOLTAR da tela inicial (`OnlineScene.ts`, campo `from` e `back()`); se o amigo
  sai no meio de uma fase coop o texto é "a dupla se desfez" (`GameScene.ts:4174`) e o jogador vai para o menu de modos, não para o
  mapa do coop de onde veio. Na anulação a ligação ainda está boa e é derrubada mesmo assim.
- Por quê: o caminho de volta depois de um problema é refazer tudo; no coop ainda tira o jogador do contexto (mapa, capítulo).
- Proposta: `leaveOnline(scene, dest)` com destino pelo modo da partida: coop → `{ key: 'coop', data: { stage: 'map' } }`; Versus →
  `{ key: 'online' }` (tela inicial com o último código no status: "a sala de ABCDE acabou — CRIAR SALA de novo"). Na anulação, não
  chamar `leave()`: voltar os dois à sala (MPJ-02 da rodada 1, item 2). Dono sugerido: melhoria-versus.

### MPJ2-04 — Revanche muda: quem ainda não apertou não fica sabendo que o amigo quer mais uma
- Lente: Nielsen H1 / PENS (relação)   Camada MDA: estética
- Gravidade: S3   Alcance: fim de toda partida online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `match.ts:221-224` recebe `again`, liga `peerWantsRematch` e não avisa ninguém (não há `onPeerRematch`); a tela de fim só
  muda o botão de quem apertou ("ESPERANDO O AMIGO…", `UIScene.ts:1236-1239`). O outro pode estar vendo o REPLAY (`:1250-1255`) sem
  saber que o amigo espera. A revanche também repete a mesma fase (`maybeRematch`, `match.ts:308-311`): trocar de fase = sair e recriar.
- Por quê: "o amigo quer revanche" é o convite que segura a sessão; sem ele, os dois ficam esperando um ao outro ou um sai.
- Proposta: `onPeerRematch(cb)` em `match.ts` (uma linha no `case 'again'`); na tela de fim, o botão vira "REVANCHE ✔ {nome} quer!" e pulsa,
  com um `sfx('select')`. Para o anfitrião, ◀ ▶ na tela de fim troca a fase da revanche (vai no `start`, que já carrega `level`).
  Dono sugerido: melhoria-versus.

### MPJ2-05 — Coop online: o convidado entra sem saber quem é nem como se joga em dupla
- Lente: PLAY (o jogo ensina) / Nielsen H10   Camada MDA: dinâmica
- Gravidade: S3   Alcance: primeiro coop online (sobretudo quem chega pelo link)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: a sala do convidado mostra só "COOP · FASE n · título / dificuldade · vidas" (`OnlineScene.ts`, `onRoom()`); Pico é sempre o
  assento 0 e Bolota o 1 (`online.ts:57-62`, árvore de trabalho), mas ninguém diz "você é Bolota (P2, vermelho)". A abertura
  `COOP_INTRO` e o painel da dupla só existem no `CoopScene` (`CoopScene.ts:178,202-203`, `seenIntro`), que o online pula; as mecânicas
  que o coop exige (passe com RESERVA, reanimar o balão, degrau) não aparecem em nenhuma tela do caminho online. Os nomes de assento
  caem em "Player 1/2" (`invite.ts:31`), sem o nome do personagem. É o MPJ-05 da rodada 1 (Versus) com custo maior: no Versus perder
  sem entender é uma rodada; no coop é a dupla presa na primeira placa dupla.
- Proposta: nas duas salas, um cartão "PICO · {nome}  ×  BOLOTA · {nome}" nas cores `PLAYER_HEX` e três linhas de dica do coop
  (as mesmas de `HowToScene`/`CoopScene`, exportadas), com o rótulo do controle de quem lê (`localDevice()`); se `!seenIntro`, um
  botão "HISTÓRIA (H)" que abre `COOP_INTRO` enquanto espera. Dono sugerido: melhoria-versus (OnlineScene), textos do coop-roteirista.

### MPJ2-06 — Sala com seletor de modo: Coop custa 5 cliques, ◀ ▶ deixou de trocar a fase e a troca de modo passa despercebida ao convidado
- Lente: Nielsen H4 (consistência) / H1   Camada MDA: estética
- Gravidade: S3   Alcance: sala de quem cria e de quem entra   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: (a) a linha em foco começa em `'mode'` (`init`, `this.row = 'mode'`) e ◀ ▶ nela alterna o modo (`shift()`): quem já
  usava ◀ ▶ para trocar a fase (comportamento congelado, `7212a3c:OnlineScene.ts:377-378`) agora troca Versus↔Coop sem querer;
  (b) Coop pelo menu pede um clique a mais que a meta (mapa acima); (c) quando o anfitrião troca de modo, o texto do convidado só é
  trocado (`onRoom()`, `noTr(this.roomText).setText`), sem destaque, e pode mudar um instante antes de COMEÇAR. (Durante esta
  leitura a árvore de trabalho trocou o aviso repetido a cada 1 s pelo `match.sendRoom`/`onRoom` do canal confiável — certo; não
  voltar atrás.)
- Proposta: foco inicial em `'level'` (o modo já chega certo pelo atalho do coop) e lembrar o último modo online em `settings` para
  cortar o 5º clique; pulso de 300 ms + `sfx('select')` no texto do convidado quando o modo muda, e a contagem/faixa de começo da
  partida dizendo "VERSUS" ou "COOP" em letra grande. Dono sugerido: melhoria-versus.

### MPJ2-07 — Coop online: a fase só pode ser uma que o anfitrião já liberou, e isso não é explicado
- Lente: PENS (competência) / Nielsen H1   Camada MDA: dinâmica
- Gravidade: S4   Alcance: sala coop   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `coopOpen()` lê só o save local (`OnlineScene.ts:41-44`) e `shiftLevel` gira só nessa lista. Um anfitrião
  novo tem só `coop_1`, e as setas ◀ ▶ da linha não fazem nada, sem mensagem; um convidado que já zerou o coop não pode levar o amigo
  para a fase em que parou.
- Proposta: o convidado manda as suas fases vencidas (4 ids, saneados por `COOP_LEVEL_IDS`) junto do `hello` ou numa resposta ao
  `room`; a sala oferece a união e mostra "🔒 liberada por {nome}" ou, sem nada a mais, "joguem a FASE 1 para liberar a próxima".
  Dono sugerido: melhoria-versus.

### MPJ2-08 — Entrar pelo código continua com o Enter que digita letra escondida e sem entrar sozinho na 5ª letra
- Lente: Nielsen H5 / H7   Camada MDA: estética
- Gravidade: S3   Alcance: quem entra pelo código (teclado, controle, toque)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: Enter com código incompleto aperta `KEYS[this.gridSel]` (`onKey()`; congelado `7212a3c:OnlineScene.ts:385`), que começa no 1º
  caractere do alfabeto (`join()`, `gridSel = 0`); com 5 letras só leva o foco ao OK (`press()`). O comentário do `update()` promete
  "X apaga" e o X não é lido.
  Junto com o COLAR do backlog, é o que separa o caminho de quem entra da meta ≤ 3.
- Proposta: `press()` chama `tryJoin()` ao completar a 5ª letra; Enter incompleto só pisca o campo; `hit('x')` (`b(2)`) = ⌫. Cabe no
  mesmo PR do botão COLAR. Dono sugerido: melhoria-versus.

### MPJ2-09 — Versus local: "Como jogar" toda vez e VOLTAR dos poderes ainda leva ao menu
- Lente: Nielsen H7 / H3   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todo Versus local   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: igual à rodada 1 (MPJ-08 não entrou): `ControlsScene.ts:365` sempre vai a `howto`; `LoadoutScene.ts:75,95,212` (VOLTAR,
  ESC, B) vão a `menu`. Continuam 5 cliques do menu à luta, e trocar o controle obriga a refazer controles → como jogar.
- Proposta: a da rodada 1 (guardar `howtoSeen.versus`; VOLTAR do loadout → `controls` com `devices`/`level`). Dono sugerido: melhoria-versus.

### MPJ2-10 — Nome no online: ninguém pergunta, e agora o coop mostra "Player 1 / Player 2" em vez de Pico e Bolota
- Lente: PENS (relação, identidade)   Camada MDA: estética
- Gravidade: S4   Alcance: sala, HUD e falas do online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: o nome enviado é `playerName(0)` (`connect()`), só editável nos controles do modo local; `seatNames` cai em
  "Player N" (`invite.ts:31`). No coop online esses rótulos vão para a cena (`online.ts:57-62`) ao lado dos personagens Pico/Bolota,
  e a fala de queda usa o nome do personagem (`GameScene.ts:4202`) — dois nomes diferentes para a mesma pessoa.
- Proposta: a linha "Seu nome: {nome} ✎" na tela inicial do online (`askName`/`cleanName`, como no MPJ-10 da rodada 1); com nome
  padrão, usar no coop o nome do personagem ("Pico", "Bolota") em vez de "Player N". Dono sugerido: melhoria-versus.

### MPJ2-11 — Sem teste de ponta a ponta nem capturas do coop online, da sala com seletor e do fim online
- Lente: método (PLANO: "mensagem clara em toda falha")   Camada MDA: —
- Gravidade: S4   Alcance: verificador   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `tests/e2e/` só tem `online-lobby.cjs` e `online-determinism.cjs`; `src/net/coopnet.test.ts` (árvore de trabalho) cobre
  determinismo e `hold()` em unidade, não a jornada. `validacao/multiplayer/rodada-2/capturas/telas/` não tem sala, fim online nem pausa
  online (só `online_*`, tela inicial).
- Proposta: `tests/e2e/online-coop.cjs` com `?online=local`: criar sala, trocar para COOP, entrar pelo código, conferir o texto da sala
  no convidado, começar `coop_1`, vencer com robôs e conferir o destino dos dois (hoje: mapas separados; depois do MPJ2-01: tela de
  próxima fase), e um passo com `bye` no meio (destino do MPJ2-03). No coletor de capturas: sala Versus/Coop (dois lados), fim online e
  menu online. Dono sugerido: verificador.

## O que está bom (não estragar)

- **Cancelar agora cancela de verdade** (`cancel()`, contador `attempt`; congelado `7212a3c:OnlineScene.ts:143-157`): criar → cancelar → criar dá código novo, e o
  `online-lobby.cjs` cobre. O estado sem retorno da rodada 1 sumiu.
- **Fim de partida honesto**: "VITÓRIA POR W.O.", "O AMIGO CAIU · partida sem resultado", "PARTIDA ANULADA · ninguém vence", e no coop
  "a dupla se desfez" sem vencedor (`GameScene.ts:4170-4177`). Linguagem de gente, sem culpa para quem ficou.
- **Faixa de espera com saída** (ESPERAR/ENCERRAR, "o amigo saiu da tela do jogo", "conexão instável… reconectando"; `UIScene.ts:548-594`)
  e, no coop, a fala do próprio personagem quando o amigo some e volta (`GameScene.ts:4191-4211`): explica a rede dentro da ficção.
- **O convidado agora vê o que o anfitrião escolheu** (modo, fase, dificuldade e vidas; `joined()`/`onRoom()`, agora pelo canal confiável) — fecha a parte "fase
  invisível para quem entra" do SOC-05.
- **Um só caminho de sala para os dois modos**: o atalho JOGAR ONLINE do mapa do coop já abre a sala em COOP e o VOLTAR devolve ao mapa;
  o `start` com `mode` opcional deixa versões mistas caírem no Versus em vez de travar (`match.ts:43-50`).
- **Convite por link com 0 cliques** e quem cria o Versus em 4 cliques, como na rodada 1.
