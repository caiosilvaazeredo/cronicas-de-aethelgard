# Rodada 2: rede e qualidade de conexão do online (mp-versus-rede)

Base: lockstep com atraso de comando (GGPO sem rollback). Escala S1–S4 e formato de `docs/qualidade/PLANO.md` §2–3,
mais o campo **Custo de desempenho**. Jogo congelado em `7212a3c`. O coop online (`docs/coop/ARQUITETURA.md` §6) foi
lido no código de trabalho, que ainda está mudando (`git diff 7212a3c -- src/net src/scenes`).

**O que a rodada 1 já resolveu (não repito):** canal `ctrl` confiável (`peer.ts:154`), mediana do ping
(`match.ts` `rttStats`), tolerância de 8 s em `disconnected` com `restartIce` (`peer.ts:79-95`), `away/back` e a
espera com ESPERAR/ENCERRAR (`session.ts:28-37`), fim de partida justo (W.O., ANULADA), pacote > 4 KB descartado.

**Testes:** `npx vitest run src/net` deu **14 arquivos, 112 testes, todos passando (4,2 s)**. Uma 1ª execução, feita
enquanto outro agente editava `match.ts`/`match.test.ts`, deu 2 falhas (`responde no máximo 10 pings por segundo`).
Repeti o arquivo sozinho e deu 29/29. Era só a edição pela metade, não é instabilidade do teste.
O `coopnet.test.ts` novo (4 testes) liga duas `NetSession` com atraso fixo e sem perda, e usa lutadores falsos
(`FakeF`) sem física, sem maré e sem quebra-cabeça (`coopnet.test.ts:21-60`, `:115-129`).

---

### MR2-01 — Os caixotes da maré balançam diferente em cada aparelho: a fase 2 do coop online diverge
- Lente: determinismo (lockstep)   Camada MDA: mecânica
- Gravidade: **S1**   Alcance: coop online, `coop_2` "O Vau da Maré" (trecho `c2_caixotes`); qualquer fase com `sea.crates` que um dia entre no online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `sea.ts:119` cria cada caixote com `phase: Math.random() * 6`. Esse `Math.random` é o do navegador,
  não o da semente da sala (`random.ts` só troca o `rand()`). `sea.ts:295` usa essa fase na regra:
  `bob = round(sin(time/500 + phase) * 2)` e `moveLedge(c.zone, …, top)`, ou seja, a altura do chão em que se pisa.
  Quem pisa num caixote fica com `feet` até 4 px diferente nos dois aparelhos. O `netState` guarda `r(f.feet)`
  (`GameScene.ts:4217`), então dá "PARTIDA ANULADA" no resumo seguinte. `coopLevels.ts:128-135` tem 4 caixotes na
  fase 2. O Versus nunca pegou isso porque `versusLevels()` exclui as fases com `sea` (`level.ts:5119`).
- Por quê: a fase 2 do coop online não dá para terminar, e a dupla perde a fase toda no meio.
- Proposta: fase fixa pelo índice do caixote (`phase: (k * 1.9) % 6`) ou tirada de `rand()` na criação, que já
  usa a semente nos dois. A fase fixa é melhor porque não gasta números da sequência comum. Antes de ligar o coop
  online, procurar o mesmo padrão nos outros sistemas que o coop usa (ver MR2-02). Teste: dois `SeaSystem` com a
  mesma definição dão o mesmo `top` em todo quadro.   Dono sugerido: coop-programador-jogo (pedido via orquestrador)

### MR2-02 — O coop online põe no lockstep sistemas que o Versus nunca usou, e nenhum teste roda isso de verdade
- Lente: método de teste / determinismo   Camada MDA: —
- Gravidade: **S2**   Alcance: todas as fases do coop online; rede lenta no Versus (R7 da rodada 1, ainda aberto)   Custo estimado: P–M   Custo de desempenho: nenhum (só no teste)
- Evidência: as fases do coop usam `puzzle` (portões, alavancas, blocos, chave), `sea` (maré, tábuas, casulos),
  inimigos da história e o chefe (`coopLevels.ts:6-21`). Tudo isso fica de fora do Versus (`level.ts:5119`), e por
  isso o `online-determinism.cjs` nunca passou por eles. `startLocalMatch` só abre o Versus
  (`devtools.ts:52`, `mode: 'versus'`). O `coopnet.test.ts` prova o `CoopDirector` e o `hold()`, mas sem a cena real
  e sem perder pacotes. O transporte de teste continua sem atraso e sem perda (`devtools.ts:10-22`). O MR2-01 só
  apareceu lendo o código.
- Por quê: um defeito como o MR2-01 só aparece com dois jogadores reais no meio da fase, e a partida inteira se
  perde.
- Proposta: (a) `startLocalMatch({ mode: 'coop', coopLevel, diff })` monta o mesmo `data` do `bindOnline`
  (`online.ts:59-61`), com o robô usando também `reserve` e `attackHeld`. (b) `online-determinism.cjs` roda
  `coop_1`, `coop_2`, `coop_3` e `coop_boss`, 45 s cada, com meta de 0 diferenças. (c) No `broadcastTransport`,
  `?lag=150&jit=40&loss=0.02` com `setTimeout`, e medir `stats.stalls/paced` com 0, 150 e 250 ms (meta da
  rodada 1: menos de 1 travada a cada 10 s com 150 ms). (d) Em `coopnet.test.ts`, um `wire` com 5% de perda.
  Dono sugerido: mp-verificador

### MR2-03 — Cada fase vencida no coop online desfaz a sala: para jogar a próxima é preciso ligar tudo de novo
- Lente: robustez / fluxo   Camada MDA: dinâmica
- Gravidade: **S2**   Alcance: coop online, toda fase vencida   Custo estimado: P–M   Custo de desempenho: nenhum (entre fases)
- Evidência: `coopWin` no online espera 2,6 s e chama `leaveOnline(this, { key: 'coop', … })`
  (`GameScene.ts:993-1000`). `leaveOnline` manda `bye` e fecha a conexão (`online.ts:75-81`, `match.ts` `leave`).
  Para a fase seguinte, quem criou a sala tem que criar outra e passar outro código. Isso repete a sinalização no
  Firebase e o ICE, uns 3–20 s, e de novo o risco de não ligar sem TURN (R9).
- Por quê: o coop é uma campanha de 4 fases seguidas. Ligar de novo a cada fase quebra o ritmo da dupla e dá ao
  Wi-Fi quatro chances de falhar onde bastava uma.
- Proposta: reaproveitar a revanche que já existe. Na tela de vitória do coop online, PRÓXIMA FASE (os dois
  apertam) usa `rematch()`/`again`. Quando os dois pedem, quem criou a sala manda `start` com a fase seguinte do
  save dele (`coop: { level: próxima, diff }`). Hoje `maybeRematch` repete `lastMode` (`match.ts:310-312`). Basta
  deixar quem criou trocar a fase antes, por exemplo com `rematch(next?)`. VOLTAR AO MAPA continua saindo como hoje.
  Junto, medir de novo antes do `start` (MR2-05).   Dono sugerido: mp-melhoria-versus (match.ts) + coop-programador-jogo (tela)

### MR2-04 — No coop, uma queda de mais de 8 s joga fora a fase inteira, sem jeito de voltar
- Lente: reconexão   Camada MDA: dinâmica
- Gravidade: **S2**   Alcance: coop online (fases de vários minutos, chefe)   Custo estimado: M   Custo de desempenho: nenhum
- Evidência: `RECONNECT_MS = 8000` (`peer.ts:28`) e `WAIT_DROP_MS = 30000` (`session.ts:31`) são os mesmos do
  Versus. No coop, a queda termina em "O AMIGO SAIU · a dupla se desfez" e na volta ao menu
  (`GameScene.ts:4174`). O progresso só é salvo no fim da fase, por quem criou a sala (`coopscene.ts:550`). No Versus
  isso é aceitável, porque a partida dura 1–2 min. No coop, perder 5 min de fase por um 4G que piscou 10 s dói mais.
- Por quê: o pilar do coop é jogar junto até o fim, e a rede não pode ser o motivo de largar.
- Proposta (reconexão curta por recomeço, sem passar o estado): os dois guardam o último ponto confirmado, isto é,
  o cenário/checkpoint e as vidas da dupla no último resumo que bateu (`CoopState.cam.left`, vidas). Na queda, a
  tela mostra RECONECTAR com o mesmo código, por até 2 min. Ao ligar de novo, quem criou manda
  `start { mode:'coop', coop:{ level, diff, from: checkpoint, lives } }`. Os dois recomeçam do checkpoint, com
  semente nova, e o lockstep começa do zero. Não precisa de rollback nem de copiar estado. O `start` ganha só 2
  campos opcionais, que o `saneMode` valida.   Dono sugerido: mp-melhoria-versus + coop-programador-jogo

### MR2-05 — O atraso continua medido uma vez só, na sala (R6 da rodada 1, ainda aberto)
- Lente: atraso adaptativo   Camada MDA: mecânica
- Gravidade: S3   Alcance: séries de revanche no Versus; fases seguidas no coop (com o MR2-03)   Custo estimado: P   Custo de desempenho: nenhum (entre partidas)
- Evidência: `maybeRematch` reusa `this.lastDelay` (`match.ts:310-312`). `measure(5)` só roda quando o amigo entra
  (`OnlineScene.ts:226`). No coop, o "a dupla caiu" recomeça com a mesma `NetSession` e o mesmo atraso
  (`GameScene.ts:1096`, `session.ts:130`), o que está certo para o determinismo.
- Proposta: em `maybeRematch`, quem criou a sala chama `await measure(5)` e `delayFor(rtt, jitter)` antes do `start`.
  São 5 idas e voltas no `ctrl`, que ninguém vê na tela de fim. Mudar o atraso no meio da partida continua para
  depois e só se os números do MR2-06 mostrarem travadas frequentes.   Dono sugerido: mp-melhoria-versus

### MR2-06 — Ainda não há número de ping, e o coop ganhou um segundo aviso de espera sem número
- Lente: Nielsen #1 (visibilidade do estado)   Camada MDA: estética
- Gravidade: S3   Alcance: Versus e coop online   Custo estimado: P   Custo de desempenho: nenhum (1 `ping` a cada 2 s no `ctrl`)
- Evidência: o ping aparece uma vez só, para quem criou a sala ("entrou · ping N ms", `OnlineScene.ts`, depois do
  `measure`). Na partida, a faixa mostra "esperando o amigo" a partir de 400 ms (`session.ts:29`). O coop soma um
  balão "sumiu!" aos 2,5 s (`GameScene.ts:149`, `:4199`), que chega a 4 por segundo (`window.setInterval`, 250 ms). Os
  dois falam da mesma espera, e nenhum diz se a culpa é da rede ou do amigo.
- Proposta: o indicador do backlog. No canto, "● 48 ms" com a média de um `ping` a cada 2 s (verde até 80, amarelo
  até 160, vermelho acima). O limite de 10 pings/s já protege. Na pausa: "ping X ms · atraso Y quadros · travadas
  Z" (`NetSession.stats`). No coop, o balão "sumiu" só aparece com `peerAway` ou com o estado instável. Para uma
  espera comum, basta a faixa.   Dono sugerido: mp-melhoria-versus (UIScene) + coop-programador-jogo (balão)

### MR2-07 — Uma diferença de estado continua sem deixar rastro, e no coop ela custa minutos
- Lente: Nielsen #9 / depuração   Camada MDA: dinâmica
- Gravidade: S3   Alcance: raro, mas encerra a partida (o MR2-01 mostra que acontece)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: o título já mudou para "PARTIDA ANULADA" (R8 em parte). O `detail` legível só é guardado com
  `debugEvery` (`session.ts:172-177`). Nada vai para o `localStorage` (busca por `skullshift.desync` vazia). Um
  jogador que relata "anulou na fase 2" não deixa nada que ajude a achar a causa.
- Proposta: no `onDesync`, guardar `{ build, mode, level, frame, mine, detail }` em `localStorage['skullshift.desync']`
  (só a última). `detail` já é calculado no `netState` a cada 30 quadros. Mandar o próprio `detail` ao outro pelo
  `ctrl` (`{t:'desync', f, d}`, menos de 2 KB, uma vez) e guardar os dois lados. Isso encontraria o MR2-01 na hora,
  porque mostraria `feet` diferentes num lutador parado.   Dono sugerido: mp-melhoria-versus

### MR2-08 — O resumo do coop não cobre o quebra-cabeça nem a maré
- Lente: determinismo (detecção)   Camada MDA: mecânica
- Gravidade: S3   Alcance: coop online   Custo estimado: P   Custo de desempenho: nenhum (a cada 30 quadros)
- Evidência: o `netState` (`GameScene.ts:4215-4225`) soma lutadores, inimigos, itens, `chaos`, `randState`, o tempo
  e `this.coop.hash()` (estado do coop, chefe, `rng`, quadro, `reach`, `coopscene.ts:554-556`). Não entram o
  portão aberto ou fechado, a alavanca, a posição do bloco, quem carrega a chave (`puzzle.ts`), a fase da maré e as
  tábuas caídas (`sea.ts` `tidePhase`, `planks[].state`). Se essas coisas divergirem, isso só aparece quadros depois,
  pela posição de alguém, e o detalhe não aponta a causa.
- Proposta: `puzzle.netValues()` e `sea.netValues()`, cada um com 4–8 números inteiros (estado das portas como bits,
  x do bloco arredondado, quem tem a chave, `tidePhase`, bits das tábuas), somados ao `misc`. Sem efeito no
  Versus, que não usa esses sistemas.   Dono sugerido: coop-programador-jogo

### MR2-09 — `Math.sin` na regra fora do `coop.ts`: risco de divergir entre Chrome e Safari
- Lente: determinismo entre navegadores   Camada MDA: mecânica
- Gravidade: S3   Alcance: online entre aparelhos diferentes (iPhone × Android/PC), em fases com caixote ou inimigo alado   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: o `coop.ts:4` proíbe `Math.sqrt/Math.sin` na regra, e com razão: a especificação do JS não exige o
  mesmo arredondamento em todos os motores (V8 × JavaScriptCore). Ainda há `Math.sin` na regra em `sea.ts:295`
  (altura do caixote) e em `combo.ts:24` (`hoverFeet`, usado em `GameScene.ts:3771` para a velocidade do inimigo
  alado, sem arredondar). O `Math.round` do caixote reduz o risco, mas não acaba com ele quando o valor cai perto
  de .5.
- Proposta: uma tabela de seno inteira (256 posições, gerada uma vez com valores fixos no código) para os caminhos
  da regra, ou arredondar o resultado a 1/1000 antes de usar. Teste: a tabela bate com um vetor guardado no
  repositório.   Dono sugerido: mp-melhoria-versus (combo) + coop-programador-jogo (sea)

### MR2-10 — Vitória no coop online: quem sai primeiro fecha a ligação sem saber se o outro chegou ao fim
- Lente: robustez / fim de partida   Camada MDA: dinâmica
- Gravidade: S3   Alcance: coop online, raro (aba escondida ou travada bem na vitória)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `coopWin` sai por um relógio real de 2,6 s (`GameScene.ts:999`), e `leave()` fecha a conexão 50 ms
  depois do `bye`. O lockstep garante que o outro está no máximo `delay` quadros atrás. Mas se ele parou nesse
  momento (aba escondida, celular bloqueado, rajada de perda), ele volta com a conexão fechada e ainda antes do
  `finish` (`coopscene.ts:548-551`, `WIN_F = 90`). Recebe "O AMIGO SAIU", e se for quem criou a sala, **a fase não é
  salva**: só o assento 0 salva (`online.ts:60`).
- Proposta: sair só quando os dois tiverem visto a vitória. Mandar `{t:'won'}` pelo `ctrl` no `finish` e sair
  quando chegar o `won` do outro (ou depois de 15 s). Outra opção: esperar `lock.peerFrame ≥ quadro do finish`,
  número que já existe. Com o MR2-03, a tela de vitória vira a sala da próxima fase e o problema some.
  Dono sugerido: coop-programador-jogo

### MR2-11 — Manutenção do lockstep: comentário errado e conjunto que só cresce (R10, ainda aberto)
- Lente: manutenção   Camada MDA: —
- Gravidade: S4   Alcance: código; partidas longas (o coop dura mais)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: o comentário de `delayFor` ainda diz "mais 2 de folga (3 a 12)" (`match.ts:91`), mas a conta é +1 e
  vai de 3 a 10. `reported` ganha um quadro a cada 30 e nunca é limpo (`lockstep.ts:53`, `:178`). Numa fase de coop
  de 10 min, são 1.200 entradas, e a sessão é a mesma entre os recomeços (`hold`), então o número vai somando.
- Proposta: corrigir o comentário. Em `compare`, apagar de `reported`, `mySums` e `peerSums` tudo o que estiver mais
  de 600 quadros atrás de `this.frame`.   Dono sugerido: mp-melhoria-versus

---

## O que está bom
- Os itens S1 e S2 de rede da rodada 1 estão no código e testados: o `ctrl` confiável, a mediana do ping, a
  tolerância em `disconnected` com `restartIce`, o `away/back`, a espera com prazo e o fim justo.
- O desenho do coop online é aditivo e barato. O `start` ganha `mode/coop` opcionais e validados por `saneMode`. O
  convidado usa o **id** da fase, não o índice (`online.ts:50-51`). O `GAME_BUILD` barra versões diferentes. Nada
  muda no pacote do lockstep, porque `reserve` e `attack` já viajam nos 16 bits.
- O `hold()` resolve bem o recomeço depois de "a dupla caiu". A regra pede o recomeço num quadro conhecido, os dois
  param no mesmo `lock.frame`, e a cena nova continua a mesma sessão. Um teste cobre isso
  (`coopnet.test.ts:221`). O `netGen` impede que avisos da cena anterior encerrem a nova.
- A escolha da sala (modo, fase, dificuldade) passou do canal do jogo, que perde pacotes, para o `ctrl` (`t:'room'`,
  `saneRoom`), e é reenviada quando o convidado se apresenta. Assim, o convidado não fica com a escolha errada.
- O `coop.ts` e o `coopboss.ts` nasceram determinísticos: quadros inteiros, `SeededRng`, nada de `Math.sin`, e o
  hash do chefe e do `rng` entra no resumo. As falas do online são só visuais e rodam no relógio de cada aparelho,
  fora da regra.
