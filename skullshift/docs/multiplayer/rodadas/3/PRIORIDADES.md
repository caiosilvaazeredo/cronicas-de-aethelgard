# Prioridades — multiplayer, rodada 3 (mp-coordenador)

Fontes: os **8** arquivos de `rodadas/3/achados/`. O pedido dizia 9, mas não há `mp-oficina-anticheat.md` nesta
rodada. Código conferido no HEAD `2664fed` mais a árvore de trabalho do coop v1.2, ainda sem commit. Linhas abaixo são as de hoje.

**Conferido no código (S2):**
- `firebase-config.ts:10-16`: `FIREBASE_CONFIG = null`. `OnlineScene.home()` (l.183-195) mostra CRIAR SALA / ENTRAR
  como se funcionassem. O motivo só aparece depois do clique: `store()` l.202 lança `'not-configured'`, e o texto sai em l.546.
  O atalho do mapa fica em `CoopScene.ts:503-504`.
- `peer.ts:84-88`: `restartIce()` uma vez, e ninguém trata `negotiationneeded` (grep vazio). O `stopSig()` está em l.62 e
  `OnlineScene.connect` apaga a sala logo depois de ligar (l.505, `void room.close()`). A "reconexão" só volta se o
  caminho de rede não mudou (MRV3-01).
- `session.ts:192-198`: `waitStage` só olha o relógio. `UIScene.ts:566-569` derruba aos 30 s mesmo com `peerAway`, e
  `:578-579` diz "o amigo não responde" (MRV3-02).
- `UIScene.ts:457`: no online o menu não pausa. O título é sempre 'PAUSA' (l.506) e SAIR DA PARTIDA (l.480) não confirma
  (MPJ3-02).
- `online.ts:87`: `leaveOnline` vai sempre a `menu/modes`, também no coop (MPJ3-03).
- `GameScene.ts:1157-1165`: o `CpuController` não recebe `rand` nem `leader`. Então a CPU sorteia com `Math.random` e
  não disputa a vez (MVP3-01/02).
- `endless.ts:126-131` mais `UIScene.ts:478`: pular sempre custa vida, e a fase volta no sorteio (MOP3-01).
  `store.ts:383-385`: a prova é só um campo.
- Não há `#fase=` / `location.hash` / `navigator.share` na Oficina. O boot lê só `takeInvite` (`MenuScene.ts:75-78`) (MOJ3-01).
- `MVP3-03` (janelas do passe/contra sem desconto do atraso) é S2 e está confirmado em `coop.ts:253,279,594,772`. Mas `coop.ts` está proibido
  nesta rodada: vai para "Pedidos a outras equipes".

## Regras desta rodada

- **Arquivos proibidos (coop v1.2 em teste):** `src/game/coop.ts`, `coopscene.ts`, `coopLevels.ts`, `coopboss.ts`,
  `coopbalance.ts`, `src/data/coop.ts`, `src/ui/coophud.ts`, `src/scenes/CoopScene.ts`. Ninguém mexe neles.
- **Na árvore, sem commit, do coop v1.2:** `OnlineScene.ts`, `src/net/devtools.ts`, `localstore.ts`, `match.test.ts`,
  `tests/e2e/online-lobby.cjs`, `scripts/multiplayer/e2e-coop-online.cjs`, `src/i18n/strings.json` e os locales.
  Só se trabalha neles **depois do commit do coop v1.2**, ou por cima das mudanças sem desfazer nada. Textos novos
  passam pelo `retext.py` só depois desse commit.
- **`GameScene.ts` e `UIScene.ts`** são usados também pela qualidade R4. Tudo o que é possível fica em `src/net/`. Onde
  não dá, as linhas exatas estão em cada item e na seção "Linhas em GameScene/UIScene". O coordenador decide a ordem.
- **Desempenho primeiro.** Nada abaixo acrescenta trabalho por quadro além de um booleano na espera, uma média móvel por passo
  e duas operações de bits por assento (MPAC3-05). O V5 **tira** pacotes (120 Hz) e trancos (Pacer).
- `online-determinism.cjs` continua com 0 diferenças, e `npx vitest run src/net src/maker` fica verde.
- **Online desligado:** a configuração do Firebase depende do usuário e **não** é tarefa desta rodada. A mudança V1 só
  avisa e apaga os botões.

## Donos e arquivos (um arquivo, um dono)

| Dono | Arquivos |
|---|---|
| `mp-melhoria-versus` | `src/net/online.ts`, `match.ts`, `match.test.ts`, `session.ts`, `session.test.ts`, `peer.ts`, `peer.test.ts`, `room.ts`, `lockstep.ts`, `lockstep.test.ts`, `stepper.ts`, `stepper.test.ts`, `input.ts`, `input.test.ts`, `invite.ts`, `invite.test.ts`, `firebase.ts`, `localstore.ts`, `memstore.ts`, **novo** `src/net/ready.ts` (+ teste), `src/scenes/OnlineScene.ts`, `src/scenes/LoadoutScene.ts`, `src/game/cpu.ts` (+ teste), **e as linhas listadas** de `UIScene.ts` e `GameScene.ts` |
| `mp-melhoria-oficina` | `src/scenes/MakerScene.ts`, `src/maker/store.ts`, `store.test.ts`, `endless.ts`, `endless.test.ts`, **novo** `src/maker/link.ts` (+ teste) |
| `mp-verificador` | `tests/e2e/online-lobby.cjs` (depois do commit do coop), **novo** `tests/e2e/versus-cpu.cjs`, e as medidas de aceite |

---

## Versus e coop online (mp-melhoria-versus)

### V1 — Online desligado: avisar já na entrada e apagar os botões, com o motivo
- Origem: mp-benchmark (recomendação 1 e "Saber antes que o online está desligado"), MRV3 "fora do que dá para medir", MPAC3-08 (contexto)
- Gravidade: S2 (todo o online publicado parece quebrado)   Custo: P   Desempenho: nenhum
- Arquivos: **novo** `src/net/ready.ts`, com `onlineReady(): boolean`, que vale `?online=local` ou `!!FIREBASE_CONFIG`. Importa
  só `firebase-config.ts`, não o SDK. Mais `src/scenes/OnlineScene.ts` (`home()` l.183-195, `init` com `code`, `fail` l.546).
- O que fazer: se `onlineReady()` for falso, `home()` já mostra "O online ainda não foi ligado nesta versão do jogo. Versus
  e Coop locais funcionam com 2 controles." no lugar da linha de status. CRIAR SALA e ENTRAR COM CÓDIGO aparecem apagados
  (cinza): clique, tecla C/E e botão do controle só fazem o aviso piscar. VOLTAR continua normal. Quem chega pelo link
  (`init` com `code`) vê o mesmo aviso, sem tentar ligar. Com `mode: 'coop'` (o JOGAR ONLINE do mapa), o aviso diz "Coop
  online" e o VOLTAR volta ao mapa.
- **Mapa do coop:** apagar o próprio JOGAR ONLINE exige `CoopScene.ts:503-504`, que está proibido. Fica em "Pedidos a outras
  equipes", com 2 linhas: `const ok = onlineReady()` e o botão em cinza com a dica "precisa de configuração". Até lá, o toque
  no mapa leva direto a este aviso, um clique antes do que hoje.
- Aceite: `ready.test.ts` cobre config nula sem `?online=local` (falso), com `?online=local` (verdadeiro) e com config preenchida
  (verdadeiro). Uma captura de `online_retrato.jpg`/`online_paisagem.jpg` mostra o aviso e os botões cinza sem nenhum clique. O
  `online-lobby.cjs` (com `?online=local`) passa igual.

### V2 — Menu do online honesto e saídas que voltam ao lugar certo
- Origem: MPJ3-02 (passo 1), MPJ3-03, MPAC3-02 (parte do `UIScene`), MVP3-08 (parte do aviso)
- Gravidade: S2   Custo: P   Desempenho: nenhum
- Arquivos: `src/net/online.ts` (`leaveOnline` l.85-91) e `UIScene.ts` nas linhas 457, 480, 506 e 566-569.
- O que fazer:
  - (a) `leaveOnline(scene)` sem destino escolhe pelo modo da partida ativa. Coop vai para `{ key: 'coop', data: { stage:
    'map' } }`. Versus vai para `{ key: 'online', data: { ended: true } }`, e o `OnlineScene.home` mostra "a sala acabou — CRIAR
    SALA de novo". Nenhuma linha do `GameScene` muda, porque os `end()` e o SAIR do fim já chamam `leaveOnline` sem destino.
  - (b) `UIScene.ts:506`: com `g.net`, o título é "MENU — A PARTIDA CONTINUA".
  - (c) `UIScene.ts:480`: SAIR DA PARTIDA pede SIM/NÃO, com NÃO em foco.
  - (d) `UIScene.ts:457`: abrir o menu no online chama `currentOnline()?.away(true)`, e fechar chama `away(false)`. O amigo vê a
    faixa "saiu da tela" que já existe.
  - (e) `UIScene.ts:566-569`: no ponto `'drop'`, se `currentOnline()?.peerLeft` já for verdadeiro, chama `leaveOnline(g)` em vez
    de só esconder a faixa. Isso acaba com a tela parada do MPAC3-02.
- Aceite: teste de `online.ts` com uma cena falsa, em que o coop leva a `coop`/map e o Versus a `online`. No e2e coop, a aba que ficou
  espera `isActive('coop')` (mp-verificador). Um `done` forjado mais a ligação fechada termina fora da partida em ≤ 31 s
  (`coopnet.test.ts` mais a regra pura).

### V3 — Ausência e carga não derrubam a partida e a faixa diz a verdade
- Origem: MRV3-02, MRV3-10, MPAC3-01 (a, b), MVP3-08 (prazo)
- Gravidade: S2   Custo: P   Desempenho: 1 booleano por quadro
- Arquivos: `src/net/session.ts` (`waitStage` l.192-198), `src/net/online.ts` (`bindOnline`: `session.peerAway =
  () => m.peerAway`, mais `pagehide` → `leave()`, retirado em `leaveOnline`), e `UIScene.ts:575-582` (o texto).
  Opcional: `GameScene.ts:4300-4301`.
- O que fazer:
  - Com `peerAway`, o coop só cai aos 120 s e o Versus continua em 30 s. O ponto `ask` mostra "{nome} saiu da tela… esperando
    (0:12)".
  - Enquanto `lock.peerFrame < 0`, o texto é "{nome} ainda está carregando a fase…" e a espera não passa de `slow` antes de 30 s.
  - **Opcional, só se a ordem do `GameScene` permitir:** em `GameScene.ts:4300-4301`, no Versus, com `leftReason === 'drop'` e
    `peerAway`, mostrar "VITÓRIA POR W.O.! · {nome} saiu da tela do jogo".
- Aceite: em `session.test.ts`, `waitStage` com `away` no coop não chega a `drop` aos 30 s e chega aos 120 s. Sem `away` continua
  como hoje. Com `peerFrame < 0`, não passa de `slow` antes de 30 s.

### V4 — Reconexão de verdade (reinício do ICE pela sinalização)
- Origem: MRV3-01
- Gravidade: S2   Custo: M   Desempenho: nenhum (só quando a conexão oscila)
- Arquivos: `src/net/peer.ts` (l.55-95), `peer.test.ts`, `src/net/room.ts`, `firebase.ts`, `localstore.ts`, `memstore.ts`
  (manter o canal de sinalização) e `OnlineScene.ts:505-506` (não apagar `sig` ao ligar; a sala inteira sai em `leaveOnline` ou pelo
  `removeOnDisconnect`).
- O que fazer:
  - O `stopSig()` só sai no fecho do `Link`.
  - Em `onnegotiationneeded`, só quem criou a sala faz `createOffer({ iceRestart: true })`. Quem entrou já responde.
- Aceite: no `peer.test.ts` com `FakeRtc`, a conexão vai a `disconnected`, chega uma nova oferta pela sinalização, a resposta sai e a
  conexão volta a `connected` em menos de 8 s. O teste "oscila e volta" continua verde.

### V5 — Ritmo sem trancos e menos rede
- Origem: MRV3-03, MRV3-08, MRV3-04 (a)
- Gravidade: S3   Custo: P   Desempenho: **positivo** (menos pausas, metade dos pacotes a 120 Hz)
- Arquivos: `src/net/session.ts` (l.239: `drift` suavizado com α 0,1 antes do `Pacer`; l.258: `flush` só quando houve passo
  ou passaram ≥ 16 ms), `stepper.test.ts` e `OnlineScene.ts:524-531` (`await measure(5)` no COMEÇAR).
- Aceite:
  - Em `stepper.test.ts`, um desvio que alterna −2/+2 não gera pausa, e um desvio fixo de 2 gera.
  - O `lockstep.fuzz.test.ts` continua verde.
  - Na simulação do MRV3 (150 ± 40 ms), as pausas do Pacer caem de ~125 para ≤ 15 por minuto.
  - A 120 Hz, a contagem de `flush` por segundo fica ≤ 61.
  - `online-determinism.cjs` com 0 diferenças.

### V6 — Quem é quem e como está a conexão
- Origem: MPJ3-01, MPJ3-05 (1), MPJ3-04, MOJ3-08, MPJ3-10, MRV3-05, mp-benchmark (recomendações 3 e 4)
- Gravidade: S3   Custo: P   Desempenho: nenhum (1 `ping` a cada 2 s; o texto só troca de faixa)
- Arquivos: `src/net/invite.ts` (`seatNames` com `trf('Jogador {0}')`; apagar o `peerLabel` de `OnlineScene.ts:46-50`),
  `invite.test.ts`, `src/net/match.ts` (`onPeerRematch(cb)` no `case 'again'` l.335; `ping` periódico e `rttNow`),
  `OnlineScene.ts` (`onRoom` l.395-402 mostra "VOCÊ: BOLOTA (vermelho)" / "VOCÊ: P2 (vermelho)"; ping também para o convidado,
  l.490; convite com modo e fase, l.312) e `UIScene.ts`. No `UIScene`, um canto com "● 48 ms", em verde/amarelo/vermelho, perto
  do `netWaitTick`, com novo código depois da l.590, e o botão REVANCHE "✔ {nome} quer!" na l.1248. No coop, "{nome} quer a
  próxima!" exige `GameScene.ts:1062-1072`. Fica **opcional**, pela ordem do `GameScene`.
- Aceite: em `invite.test.ts`, o nome padrão sai "Jogador 2" em todas as telas e não há "Player" no HUD. Em `match.test.ts`, o `again`
  do outro chama `onPeerRematch`. Com a ligação falsa, `rttNow` é atualizado a cada 2 s.

### V7 — Sala mais rápida e certa
- Origem: MPJ3-09, MPJ3-06, MPJ3-07 (lado da sala), MPJ3-08 + MOP3-08 (união das fases)
- Gravidade: S3   Custo: P   Desempenho: nenhum
- Arquivos: `OnlineScene.ts` e `src/net/match.ts`. Em `OnlineScene.ts`: grade do código (l.460-470, 580, 603: entra na 5ª
  letra, Enter incompleto só pisca, X apaga), foco inicial em `'level'` quando o modo já veio, pulso + `sfx` no convidado quando
  a sala muda, e `init` aceitando `coop: { level, diff }` se a fase estiver aberta. Em `match.ts`: `hello.coopDone?` saneado por
  `COOP_LEVEL_IDS`, até 4.
- O lado do mapa (`CoopScene.ts:503` mandar `coop: { level, diff }`) fica em "Pedidos a outras equipes".
- Aceite: entrar pelo código leva ≤ 3 ações além de digitar. Em `match.test.ts`, uma lista `coopDone` estragada vira `[]`. Um peer
  antigo sem o campo funciona como hoje. A sala do anfitrião novo oferece a fase que só o convidado liberou, com "(liberada por {nome})".

### V8 — CPU do Versus que disputa a vez, com semente e registro
- Origem: MVP3-01, MVP3-02
- Gravidade: S2   Custo: P   Desempenho: nenhum
- Arquivos: `src/game/cpu.ts` (+ teste: `leader` no `CpuWorld`; perseguir sem a vez; FÁCIL/NORMAL/DIFÍCIL), `LoadoutScene.ts`
  (linha da dificuldade) e **`GameScene.ts:1157-1165`**, só passar `rand: () => this.rng()` (fora do online),
  `leader: () => this.leader` e o nível. Isso dá 3 linhas no `GameScene`. `window.__versusLog` em DEV fica no `cpu.ts` e no
  controlador, não no `GameScene`.
- Aceite:
  - A mesma semente dá a mesma duração e o mesmo vencedor duas vezes (o `versus-cpu.cjs` do mp-verificador).
  - No NORMAL, a CPU retoma a vez em ≥ 1 de cada 3 passagens.
  - `cpu.test.ts`: sem a vez e com o outro a 400 px, `move = sign(dx)`.

### V9 — Proteções baratas e falsos alarmes a menos
- Origem: MPAC3-05, MPAC3-07, MPAC3-04 (limite do `adv`), OR3-08, OR3-06 (a), MRV3-09, MRV3-07/OR3-07
- Gravidade: S3–S4   Custo: P   Desempenho: ~0 (2 operações de bits por assento por passo; o resto é por partida ou só na sala)
- Arquivos:
  - `session.ts`/`input.ts`: borda de `jump`/`attack`/`pick` repetida no quadro seguinte vale uma vez.
  - `match.ts`: até 4 `room`/s; `nope` só quando a escolha muda; `nope.edit?`; `LEVEL_MISMATCH` sem "Escolham outra fase", que
    vira um texto do `OnlineScene`, e assim o fim do coop em `GameScene.ts:1070` passa a ler bem sem editar o `GameScene`;
    comentário no `_seat`.
  - `lockstep.ts`: `|adv| ≤ 2·delay + 4` no `sane()`.
  - `online.ts`: `levelSig` com a regra do `gameplayKey`, sem textos e com chaves em ordem.
  - `match.test.ts`: os 2 testes V5 esperam `hostGot`.
- Aceite:
  - `online-determinism.cjs` com 0 diferenças.
  - Teste de `attack` em quadros seguidos: vale 1 vez.
  - 100 `room` seguidos dão ≤ 4 avisos e ≤ 1 `nope`.
  - Placa diferente dá a mesma assinatura; chão diferente dá outra.
  - `match.test.ts` verde 3 vezes seguidas com `npx vitest run src/net` em paralelo.

## Oficina (mp-melhoria-oficina)

### O1 — Link de fase e ENVIAR ↗
- Origem: MOJ3-01, MOJ3-03 (parte do hub), mp-benchmark (recomendação 2, "Link que abre a fase")
- Gravidade: S2   Custo: P–M   Desempenho: nenhum (só no boot e no toque)
- Arquivos: **novo** `src/maker/link.ts` (`levelLink(code)` e `takeLevelLink()`: lê `#fase=SKS1-…` uma vez e limpa com
  `history.replaceState`; acima de ~2 KB, só texto), `MakerScene.ts` (diálogo `share`, l.1082-1141: ENVIAR ↗ principal com
  `navigator.share`, recuo para COPIAR frase + link, código curto num `<details>` "Só neste navegador ▸", sem `#` no cartão (l.488),
  Fechar por último no celular; abre o `codeDialog` preenchido quando recebe `{ code }`).
- Boot: `MenuScene.ts:75-78` precisa de 2 linhas: `const lvl = takeLevelLink(); if (lvl) return this.scene.start('maker', {
  code: lvl })`. Isso vai em "Pedidos a outras equipes", e o `MakerScene` aceita `{ code }` já nesta rodada. O compartilhar do
  editor (`editor.ts:2330-2337`) também vai para lá.
- Aceite: em `link.test.ts`, o código vai e volta pelo `#`, um `#` estragado é ignorado e o grande demais fica sem URL. No celular
  390×844, ENVIAR é o primeiro botão.

### O2 — Desafio sem fim justo e prova honesta
- Origem: MOP3-01 (a, b, c), MOP3-02, OR3-04
- Gravidade: S2   Custo: P   Desempenho: nenhum
- Arquivos: `src/maker/endless.ts` (+ teste: pular é grátis antes da 1ª morte ou depois de 3 na mesma fase; `hide[]` até 60,
  saneado; o sorteio filtra), `src/maker/store.ts` (`cleared: codeProven(...) && !pruned`), e `MakerScene.ts` ("✓ O autor
  venceu" × "✓ Você venceu"; aviso "a prova é do autor" por `!lv.ed.props?.share`, não por `lv.cleared`; "· {n} tiradas" e
  "Devolver as tiradas"; aviso de `pruned`).
- O rótulo da pausa fica em `UIScene.ts:478`: "PASSAR FASE (GRÁTIS)" / "(−1 VIDA)" e "PASSAR E TIRAR DO SORTEIO". Quem faz é o
  mp-melhoria-versus, que é o dono do `UIScene`. A oficina expõe `endlessSkipCost()` no `endless.ts`.
- O texto da vitória para `from === 'code'` exige `GameScene.ts:4615`. Fica **opcional**, pela ordem do `GameScene`.
- Aceite: em `endless.test.ts`, pular com 3 mortes não muda `lives` e um uid em `hide` não sai no sorteio. Em `store.test.ts`, um código
  com uma peça desconhecida entra com `cleared: false`.

### O3 — Hub leve e celular
- Origem: OR3-01, OR3-02, OR3-03 (a), MOJ3-04, MOJ3-07, MOP3-06
- Gravidade: S3   Custo: P   Desempenho: **positivo**. Hoje um favorito chega a 690 ms e a aba Mundos a 4,6 s com fases cheias.
- Arquivos: `src/maker/store.ts` e `MakerScene.ts`.
  - `store.ts`: cache de `read()` pelo texto bruto (o `write` atualiza; o `storage` invalida) e orçamento de 2 M letras com
    `err:'full'`.
  - `MakerScene.ts`, aba Mundos (l.507): `worlds()` com um `Set`. Seletor de mundo (l.685-695): ＋ desligado para fase sem
    prova.
  - `MakerScene.ts`, compartilhar: "N letras" com aviso acima de 1 900.
  - `MakerScene.ts`, celular: `@media (max-width:560px)`, com o topo numa linha e as etiquetas num chip "# Filtrar ▾".
  - `MakerScene.ts`, vazio: dois cartões de ação, e a aba Baixadas vazia sem o botão do sem fim.
- Aceite:
  - Em `store.test.ts`, 20 `getMaker` fazem 1 `JSON.parse`, contado com um espião.
  - Uma importação que passaria de 2 M é recusada, e o `saveCoop` continua gravando.
  - No celular 390×844, o primeiro cartão fica acima de ~400 px. Hoje está em 593.

## Linhas em GameScene/UIScene (o coordenador decide a ordem com a qualidade R4)

| Arquivo | Linhas | Item | Necessário? |
|---|---|---|---|
| `UIScene.ts` | 457 (`away` ao abrir/fechar o menu), 480 (SAIR com SIM/NÃO), 506 (título) | V2 | sim |
| `UIScene.ts` | 566-569 (`drop` com `peerLeft` → `leaveOnline`) | V2 | sim |
| `UIScene.ts` | 575-582 (textos de ausência e carga) | V3 | sim |
| `UIScene.ts` | depois da 590 (canto do ping) e 1248 (REVANCHE "{nome} quer!") | V6 | sim |
| `UIScene.ts` | 478 (rótulo do pular no sem fim) | O2 (feito pelo dono do UIScene) | sim |
| `GameScene.ts` | 1157-1165 (`rand`, `leader` e nível no `CpuController`) | V8 | sim (3 linhas) |
| `GameScene.ts` | 4300-4301 (W.O. por ausência no Versus) | V3 | opcional |
| `GameScene.ts` | 1062-1072 ("{nome} quer a próxima!" no coop) | V6 | opcional |
| `GameScene.ts` | 4615 (texto da vitória de baixada sem prova) | O2 | opcional |

## Pedidos a outras equipes

- **Coop (depois do teste v1.2):** `CoopScene.ts:503-504`, o JOGAR ONLINE em cinza com "precisa de configuração" quando
  `!onlineReady()` (V1), e `coop: { level: COOP_LEVEL_IDS[this.sel], diff: this.diff }` no `scene.start('online', …)` (V7).
  No `coop.ts`, a janela do passe e do contra com desconto do atraso (`late = min(delay, 6)`, MVP3-03, S2).
- **Dono do `MenuScene`:** `MenuScene.ts:75-78`, `takeLevelLink()` antes do `takeInvite()` (O1).
- **Dono do `editor.ts`:** `editor.ts:2330-2337` usa o diálogo de compartilhar do hub (MOJ3-03) e só diz "Copiado" depois
  do `then`.
- **Usuário:** preencher `FIREBASE_CONFIG` e as regras do banco (com AC-09/10/11 do MPAC3-08 antes de publicar).

## Para o mp-verificador (depois)

- `tests/e2e/online-lobby.cjs`: foto `lobby-${MODE}-guest-ready.png` depois do `onRoom`, e a aba que ficou espera o destino do V2
  (MPJ3-12). Só depois do commit do coop.
- **Novo** `tests/e2e/versus-cpu.cjs`: 20 sementes × 3 fases, um por vez. Metas do MVP3-01: P1 vence 45–55%, rodadas de
  45–120 s, ≤ 15% das mortes por evento do caos.
- Capturas da rodada: a tela do online desligado (V1), a pausa online (V2), a sala do convidado e o fim online, com `?online=local`.
- Medir de novo a simulação do MRV3 depois do V5, e `npx vitest run src/net` 3× com carga.

## Backlog (uma frase cada)

- **CONTINUAR SOZINHO no coop** (BM2-03): o assento perdido vira o robô da dupla, sem salvar como "com amigo". Mexe no
  `coopscene.ts`, que está proibido.
- **Desync do coop recomeça a fase** (MRV3-06, MOP3-07, BM): quem criou manda `rematch(level atual)` e, na 2ª divergência,
  vai ao menu. Depois do V2, no `GameScene.ts:4306`.
- **Pausa que congela o coop** (MPJ3-02 passo 2, MVP3-08): bit `menu` no `NetIntent` (bit 15) e diretor do coop parado. Precisa do
  `coop.ts`.
- **Atraso que sobe no meio** (MRV3-04 b): `{t:'delay'}` pelo `ctrl` com `lock.raiseDelay(at, d)`, só para cima.
- **Série melhor de 3 no online e troca de lado** (MVP3-05, BM5): `wins[2]` no `OnlineMatch` e `bestOf` no `start`.
- **Resultado do Versus confirmado** (MPAC3-03): `done` com vencedor e `hash`, e o selo "✓ resultado confirmado".
- **Choque em golpes do mesmo quadro** (MVP3-04), **chuva de ossos** (MVP3-06), **ventania** (MVP3-07) e **ajudantes** (MVP3-09):
  para a equipe de mecânica/dinâmica, medidos com o V8.
- **Papel escolhido no coop** (MVP3-10, MOP3-09): `swap?: boolean` no `start`. Precisa de `coopscene.ts`.
- **Mandar a fase pela sala** (OR2-02b/OR3-06 b): `{t:'lvl', s:SKS1}` pelo `ctrl`, montada num slot.
- **`SKW1-` mundos** (MOJ3-06, BM): cabeçalho mais até 5 SKS1 provados, sobre o O3/MOP3-06.
- **Fases da casa** (MOP3-04): 4 SKS1 vencidos pela equipe em `src/maker/house.ts`. Precisa de alguém para fazer as fases.
- **Nota no fim do sem fim e na vitória** (MOP3-03, MOJ-08) e **autor e tempo no código** (MOP3-05).
- **ENVIAR ↗ na vitória da 1ª prova** (MOJ3-02): `UIScene.ts:1254-1266`, depois do O1.
- **Rascunho com `base`** (OR3-05): uma edição de uma versão antiga da fase não entra calada.
- **Hash de regras e semente com compromisso** (MPAC3-08) e **estado escondido no resumo** (MPAC3-06): antes de publicar o online.
- **Rollback, TURN e Steam Remote Play Together**: projetos próprios. Rollback exige o retrato serializável, TURN exige o
  Firebase ligado, e o Remote Play depende da página da loja.
