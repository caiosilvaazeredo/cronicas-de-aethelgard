# Rodada 3: rede e qualidade de conexão do online (mp-versus-rede)

Base: lockstep com atraso de comando (GGPO sem rollback). Escala S1–S4 e formato de `docs/qualidade/PLANO.md` §2–3,
mais o campo **Custo de desempenho**. O código lido é o de trabalho, com o coop v1.2 ainda sem commit (`git status`:
`match.test.ts`, `devtools.ts`, `localstore.ts`, `OnlineScene.ts`, `CoopScene.ts` mudados). As capturas de
`validacao/multiplayer/rodada-3/capturas/telas/` (36) mostram só menus e telas locais. `online_*.jpg` é a tela
inicial do online. Nenhuma mostra uma partida online, então a evidência daqui é código, testes e simulação.

**O que o coop v1.2 já fechou do backlog da rodada 2 (conferido no código):**
- `startLocalMatch({ mode: 'coop' })` (`devtools.ts:41-80`, B4).
- O e2e do coop online cobre a campanha inteira, `coop_1` → chefe → final, e tem `--devtools` com CPU 4× mais lenta
  (`scripts/multiplayer/e2e-coop-online.cjs`, B4).
- Saves separados por contexto, com a ponte do banco de mentira (`localstore.ts:9-16`, `:56-58`, B11).
- `online-lobby.cjs` roda VERSUS e COOP (B8).
- O prazo de `until` passou a contar pelo relógio (B10).
- Os nomes e o título da sala do convidado (B5).

**Ainda aberto:** o `_seat` sem uso (MRV3-09).

**Testes:** `npx vitest run src/net` (2 processos, carga média 18–22) rodou 3 vezes:
- 1ª: **2 falhas** em `match.test.ts` (V5, `:495` e `:510`), 131/133, 59 s.
- 2ª e 3ª: **133/133**, 14 s.
- `match.test.ts` sozinho: 41/41 em 1,2 s.

A causa da falha está no MRV3-07: é corrida no teste, não no jogo.

**Simulação:** 60 s com o `Lockstep`, o `FixedStepper`, o `Pacer` e o `delayFor` reais do jogo, empacotados com
esbuild. A rede é simulada: atraso por sentido ± oscilação, perda e entrega fora de ordem. As telas são de 60 ou
30 Hz. O script foi temporário (`/tmp/.../scratchpad/sim.ts`, fora do repositório). Números por lado:

| Rede | Atraso | Passos/s | Quadros de tela travados/s | Travadas > 50 ms em 60 s | Pausas do Pacer |
|---|---|---|---|---|---|
| LAN 10 ms | 3 (50 ms) | 60 | 0 | 0 | 0 |
| ida e volta 150 ± 40, 2% de perda | 7 (117 ms) | 60 | 0,03–0,08 | 0 | **122–131** |
| ida e volta 250 ± 60, 3% de perda | 10 (167 ms) | 59,9 | 0,4–0,5 | 0 | **218–226** |
| a mesma, um lado com celular de 30 fps | 10 | 57,5 | 4,4 / 0,02 | **21 / 64** | 438 / 72 |
| ida e volta 400 (atraso preso em 10) | 10 | **50** | 20 | ~80 | 22–27 |
| sala mediu 60 ms; a rede foi a 150 ± 40 | 4 | **52** | **17** | ~75 | ~60 |
| sala mediu oscilação ± 5; a real é ± 40 | 6 | 59,8 | 1,6 | 0–1 | 125–136 |
| wi-fi 80 ms com rajada de 300 ms a cada 10 s | 4 | 58,5 | 1,5 | 5 | 7 |

---

### MRV3-01 — "Reconectando…" não reconecta: o `restartIce` fica sem renegociação, e no coop a queda custa a fase
- Lente: reconexão   Camada MDA: dinâmica
- Gravidade: **S2**   Alcance: Versus e coop online. Pega quem troca de rede no meio (wi-fi ↔ 4G, roteador que
  troca de IP) e toda fase longa do coop.   Custo estimado: M   Custo de desempenho: nenhum (só quando oscila)
- Evidência: em `disconnected`, `peer.ts:84-88` chama `pc.restartIce()` uma vez. Pela especificação do WebRTC, o
  `restartIce()` só marca credenciais novas e dispara `negotiationneeded`. O reinício de verdade precisa de uma nova
  oferta e resposta pela sinalização. Mas:
  - ninguém trata `onnegotiationneeded` (`grep negotiationneeded src` dá vazio);
  - o `done()` desliga o ouvinte da sinalização (`stopSig()`, `peer.ts:62`);
  - a sala é apagada do banco assim que liga (`OnlineScene.ts:505-506`, `void room.close()`).

  O que sobra é o ICE voltar sozinho pelo mesmo par de endereços (um soluço curto). Se o endereço muda, a faixa
  "conexão instável… reconectando" (`UIScene.ts:583`) fica 8 s e a partida fecha (`RECONNECT_MS`, `peer.ts:28`). O
  teste `peer.test.ts` ("oscila e volta") usa um `FakeRtc` que volta a `connected` sozinho, então não pega isso. No
  coop, a queda leva a "O AMIGO SAIU · a dupla se desfez" (`GameScene.ts:4299`) e a fase se perde (MR2-04, aberto).
- Por quê: a tela promete uma reconexão que, na troca de rede, nunca acontece. No coop isso custa minutos de fase.
- Proposta:
  1. Não apagar `rooms/<código>/sig` depois de ligar: só o `guest` sai, e a sala inteira sai no fim (`leaveOnline`)
     ou pelo `removeOnDisconnect` que já existe.
  2. Manter o `room.signal.onMessage` vivo enquanto o `Link` estiver aberto.
  3. Em `pc.onnegotiationneeded`, só quem criou a sala (sem colisão de ofertas) faz
     `createOffer({ iceRestart: true })` e manda pela sinalização. Quem entrou já responde ofertas hoje
     (`peer.ts:138-142`).

  Teste com `FakeRtc`: ao ir a `disconnected`, chega uma nova oferta pela sinalização. Respondida, a conexão volta a
  `connected` dentro dos 8 s.
- Dono sugerido: mp-melhoria-versus

### MRV3-02 — Aba ou app em segundo plano conta para a queda de 30 s, e o aviso diz "não responde"
- Lente: desconexão / clareza   Camada MDA: dinâmica
- Gravidade: **S2**   Alcance: online no celular (ligação, notificação, troca de app). No coop, mais de 30 s fora
  apaga a fase.   Custo estimado: P   Custo de desempenho: nenhum
- Evidência:
  - O `away`/`back` chega (`online.ts:37`, `match.ts:339-344`), mas `NetSession.waitStage` (`session.ts:192-198`)
    só olha o relógio.
  - O `netWaitTick` mostra "o amigo saiu da tela do jogo… esperando" só no ponto `slow`. Aos 8 s troca para
    **"o amigo não responde"** com ESPERAR/ENCERRAR, mesmo sabendo que ele está fora (`UIScene.ts:579-581`).
  - Aos 30 s chama `online.drop()` (`UIScene.ts:566-569`).
  - Na simulação, a aba 0 escondida por 12 s deixa os dois parados 12 s (esperado), sem nenhuma diferença.
  - No Versus, quem está perdendo pode esconder a aba 30 s e sai "O AMIGO CAIU · partida sem resultado"
    (`GameScene.ts:4301`). Isso é do mp-versus-anticheat.
- Por quê: a mensagem diz o contrário do que se sabe ("não responde" × "saiu da tela"). Uma ligação de 40 s faz a
  dupla perder a fase.
- Proposta:
  - Com `peerAway`, o ponto `ask` mantém o texto "{nome} saiu da tela… esperando (0:12)", com os mesmos botões.
  - No coop, a queda automática passa a 120 s enquanto `peerAway` (o ESPERAR continua). Fora de `peerAway`, 30 s
    como hoje.
  - No Versus, manter 30 s, e o mp-versus-anticheat decide se o ausente perde por W.O.

  Tudo só compara um booleano a mais por quadro. Teste em `session.test.ts`: `waitStage` com `away` não chega a
  `drop` aos 30 s.
- Dono sugerido: mp-melhoria-versus

### MRV3-03 — O ritmo combinado reage ao ruído da rede: cerca de 2 passos pulados por segundo e travadas no celular lento
- Lente: fluidez (ritmo)   Camada MDA: estética (game feel)
- Gravidade: S3   Alcance: toda rede com oscilação (wi-fi, 4G); pior com um aparelho de 30 fps   Custo estimado: P
  Custo de desempenho: nenhum (uma multiplicação por passo)
- Evidência:
  - O `Pacer.shouldWait(this.lock.drift)` (`session.ts:239`, `stepper.ts:37-42`) usa o desvio cru:
    `(advantage − peerAdv) / 2` (`lockstep.ts:122-124`), medido com pacotes que chegam com ±40 ms de diferença.
  - Na simulação, com ida e volta de 150 ± 40 ms, cada lado pula **122–131 passos em 60 s**. São quase 2 repetições
    de quadro por segundo, sem precisar: sem oscilação, foi 1. Com 250 ± 60 ms foram 218–226.
  - Com um celular de 30 fps, 438 pausas e **21 + 64 travadas acima de 50 ms**.
  - Com média móvel exponencial do desvio (α = 0,1), as pausas caem para **0–12**, e as travadas do celular para
    **6 + 9** (passos/s de 57,5 para 59). O resto não muda: LAN 0 pausas, e no 150 ± 40 os travados/s ficam iguais.
- Por quê: a repetição de um quadro a cada meio segundo é tranco visível (pilar "sensação boa" do GDD). O Pacer foi
  feito justamente para tirar os trancos.
- Proposta: no `NetSession.attach`, `drift = drift + 0.1 * (lock.drift − drift)` e passar esse valor ao Pacer
  (limiar 1 igual). Teste em `stepper.test.ts`: um desvio que alterna −2/+2 não gera pausa, e um desvio fixo de 2
  ainda gera. A propriedade do `lockstep.fuzz.test.ts` continua valendo.
- Dono sugerido: mp-melhoria-versus

### MRV3-04 — O atraso de comando é medido uma vez, antes, e fica fixo a partida inteira
- Lente: atraso   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Versus e coop online em rede que piora no meio (R6/MR2-05: entre partidas já foi
  resolvido pelo V5)   Custo estimado: P (a) / M (b)   Custo de desempenho: nenhum por quadro
- Evidência:
  - Quem criou mede 5 pings logo que o amigo liga (`OnlineScene.ts:241-245`). O COMEÇAR, que pode vir minutos
    depois, usa esse número (`:524-531`).
  - Na partida, `Lockstep.delay` é `readonly` (`lockstep.ts:41`).
  - Na simulação, se a sala mediu 60 ms e a rede foi a 150 ± 40, o atraso fica em 4: **52 passos/s (o jogo a 87% da
    velocidade)**, 17 quadros travados/s e ~75 travadas > 50 ms por minuto.
  - Se mediu oscilação ± 5 e a real é ± 40, o atraso é 6, e não 7: 1,6 quadros travados/s.
  - Com o atraso certo (7–8): 0.
  - O `stats.stalls` já conta as travadas (`session.ts:241`), mas ninguém usa.
- Por quê: em lockstep, atraso curto demais vira câmera lenta com trancos, e nenhum dos dois sabe por quê.
- Proposta:
  - (a) P: medir de novo no COMEÇAR (`await measure(5)`, < 1 s, antes do `start`).
  - (b) M, durante a partida, só para cima: a cada 300 quadros quem criou olha o `stats.stalls`. Se passar de 30, manda
    `{t:'delay', d: delay+1, at: frame + 2·delay + 30}` pelo `ctrl`. Os dois chamam `lock.raiseDelay(at, d)`, que
    repete o último comando local nos quadros novos do intervalo. É determinístico porque os dois mudam no mesmo
    quadro e os comandos repetidos viajam como os outros. Nunca baixa no meio, para não perder comandos.

  Teste em `lockstep.test.ts`: subir de 4 para 6 no quadro 300 dá os mesmos pares nos dois lados.
- Dono sugerido: mp-melhoria-versus

### MRV3-05 — Ainda não há número de ping na partida, e quem entra nunca vê o ping
- Lente: transparência da conexão   Camada MDA: estética
- Gravidade: S3   Alcance: Versus e coop online   Custo estimado: P   Custo de desempenho: nenhum (1 `ping` a cada 2 s
  no `ctrl`)
- Evidência: o ping aparece uma vez, só para quem criou ("{nome} entrou · ping N ms", `OnlineScene.ts:246`). Quem
  entra vê só "conectado com {nome}! esperando começar…" (`:490`). Na partida, a faixa de espera não tem número
  (`UIScene.ts:577-585`). É o MR2-06, aberto.
- Por quê: com um número, o jogador entende o atraso e tem uma base para escolher a rede ("vai pro 4G").
- Proposta: o `OnlineMatch` faz um `ping` a cada 2 s durante a partida (já tem limite de 10/s) e guarda `rttNow`. O
  `UIScene` mostra "● 48 ms" num canto (verde < 80, amarelo < 160, vermelho acima), trocando o texto só quando muda
  de faixa. A sala do convidado mostra o mesmo número.
- Dono sugerido: mp-melhoria-versus

### MRV3-06 — Uma diferença de estado no coop desfaz a sala, em vez de recomeçar a fase
- Lente: determinismo / recuperação   Camada MDA: dinâmica
- Gravidade: S3   Alcance: coop online, raro (o V1 tirou a causa conhecida)   Custo estimado: M   Custo de desempenho:
  nenhum
- Evidência: `net.onDesync` → `end('PARTIDA ANULADA', …)` → `leaveOnline` (`GameScene.ts:4306`, `:4278`), no coop
  como no Versus. O rastro dos dois lados já fica guardado (`session.ts:151-177`). É o MOP2-04, aberto.
- Por quê: no Versus, anular é justo. No coop, a dupla perde a fase e a sala: precisa ligar tudo de novo para
  repetir.
- Proposta: no coop, ao divergir, quem criou manda o `start` da mesma fase com semente nova, pelo mesmo caminho da
  PRÓXIMA FASE (`rematch` com o nível atual; os dois aceitam sem clique). Aparece a faixa "os jogos se perderam ·
  recomeçando a fase". O rastro continua sendo gravado.
- Dono sugerido: mp-melhoria-versus

### MRV3-07 — Os testes V5 de `match.test.ts` falham com a máquina carregada: o teste pede revanche antes do `go`
- Lente: confiabilidade dos testes   Camada MDA: —
- Gravidade: S4   Alcance: CI e verificação (não o jogo)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: na 1ª corrida, com carga 19, `got[1]` saiu `undefined` em `match.test.ts:495` e `:510`. Sozinho,
  passou 41/41. Esses dois testes esperam só `got.length === 1`, ou seja, o convidado começou, e já chamam
  `host.rematch()`. Quem criou ainda pode estar com o `start` pendente esperando o `go`. Quando o `go` chega,
  `begin()` zera `wantRematch` (`match.ts:498`), o `again` do convidado encontra `wantRematch === false` e a revanche
  nunca sai. O 1º teste do bloco espera também `hostGot` e não falha. No jogo não acontece: a revanche só é pedida
  na tela de fim.
- Proposta: nos dois testes, `host.onStart` e `until(() => got.length === 1 && hostGot.length === 1)`. Opcional, no
  código: `rematch()` com `pending` guarda o pedido e reaplica depois do `begin`.
- Dono sugerido: mp-verificador

### MRV3-08 — Em tela de 120/144 Hz o jogo manda o dobro de pacotes sem nada novo
- Lente: banda   Camada MDA: —
- Gravidade: S4   Alcance: celulares e monitores de 120 Hz ou mais, em dados móveis   Custo estimado: P   Custo de
  desempenho: menos rede
- Evidência: `lock.flush()` roda a cada chamada de `sys.step` (`session.ts:258`), ou seja, a cada quadro da tela. O
  jogo não limita o fps (`main.ts:94`, sem `fps`). A 120 Hz, o passo de 1/60 s anda um quadro sim e um não, mas os
  pacotes vão 120 por segundo. Pelo formato, um pacote tem uns 150–200 B, então são ~20 KB/s por sentido em vez
  de ~10.
- Proposta: `flush` só quando houve passo neste quadro ou quando passaram ≥ 16 ms desde o último. Com espera, segue
  mandando, para o outro destravar.
- Dono sugerido: mp-melhoria-versus

### MRV3-09 — `_seat` continua sem uso em `coopSeatArgs` e `coopMapData`
- Lente: manutenção   Camada MDA: —
- Gravidade: S4   Alcance: código   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `match.ts:80` e `:85` (o B10 do coop v1.2 tratou só o prazo dos testes). O `devtools.ts` novo também
  passa o assento (`coopSeatArgs(o.seat, …)`).
- Proposta: tirar o parâmetro, ou escrever no comentário que ele é de propósito (os dois assentos são iguais desde o
  V3).
- Dono sugerido: mp-melhoria-versus

### MRV3-10 — Carga desigual: o aparelho rápido mostra "o amigo não responde" antes de a partida começar
- Lente: clareza   Camada MDA: estética
- Gravidade: S4   Alcance: primeira fase do coop num celular lento (cena de carga com `warmLevel`)   Custo estimado:
  P   Custo de desempenho: nenhum
- Evidência: o relógio da espera parte do `attach` (`session.ts:229`). Quem carrega primeiro anda `delay` quadros e
  para. Se o outro levar mais de 8 s na `LoadingScene` (500 ms + `warmLevel` + fade, `LoadingScene.ts`), aparecem
  "o amigo não responde" e ENCERRAR. Não medido num aparelho de verdade.
- Proposta: enquanto `lock.peerFrame < 0` (nenhum pacote do jogo do outro chegou), o texto é "{nome} ainda está
  carregando a fase…" e o ponto não passa de `slow` antes de 30 s.
- Dono sugerido: mp-melhoria-versus

---

## Fora do que dá para medir aqui
- Sem `FIREBASE_CONFIG` (`firebase-config.ts:10`, ainda `null`) e sem TURN (`peer.ts:31`, só STUN; R9 da rodada 1).
  Nada foi medido em rede real, e as redes com CGNAT continuam sem ligar.
- "Sala sob rede lenta: em 3 de 8 corridas o anfitrião não viu o convidado". Não repeti porque é e2e com navegador.
  A ponte B11 mudou o caminho do banco de mentira, então vale repetir na verificação.

## O que está bom
- Determinismo do coop v1.2:
  - `parryLock` e `feetPrev` entraram no resumo (`coop.ts`, `NaN` → −1 no hash).
  - A dificuldade do chefe vem de `s.diff`, igual nos dois.
  - Os `Math.sin`/`Math.cos` de `sea.ts` e `puzzle.ts` estão todos marcados "só visual".
- Lockstep robusto:
  - 300 redes sorteadas no `lockstep.fuzz.test.ts`.
  - Na simulação, 150 ± 40 ms com 2% de perda e fora de ordem fica em 60 passos/s, sem travada acima de 50 ms. Um
    pico de 1,5 s para os dois juntos e volta sem desvio.
  - Os resumos guardados ficam em ≤ 21 numa sessão de 36 000 quadros.
- `delayFor` acerta quando a medida acerta: com ida e volta de 150 ± 40 ele dá 7, exatamente onde as travadas
  somem na varredura (5: 8 travados/s, 6: 1,6, 7: 0,05, 8+: 0).
- Cobertura nova do coop v1.2: `startLocalMatch` em modo coop com CPU 4× mais lenta, a campanha inteira no e2e da
  sala, saves em contextos separados e o lobby testando VERSUS e COOP.
- Mensagens fora do lockstep e confiáveis: `done`, `desync`, `room` e `again` vão pelo `ctrl`. O fim do coop
  (V4) não depende do canal que perde pacotes.
