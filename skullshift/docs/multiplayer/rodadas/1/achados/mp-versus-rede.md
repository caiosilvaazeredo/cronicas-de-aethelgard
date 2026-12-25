# Rodada 1: rede e qualidade de conexão do Versus online (mp-versus-rede)

Base: GGPO / lockstep com atraso de comando (o padrão de Nidhogg, Samurai Gunn e Rivals antes do rollback). Escala
S1–S4 e formato de `docs/qualidade/PLANO.md` §2–3, mais o campo **Custo de desempenho**.

Evidência de teste: `npx vitest run src/net` deu **13 arquivos, 87 testes, todos passando (4,6 s)**. O fuzz
(`lockstep.fuzz.test.ts`) passa 300 redes com até 50% de perda, duplicação e troca de ordem. Porém só testa os
pacotes do **lockstep**. As mensagens de controle (`match.ts`) são testadas com um `linkPair` sem perda
(`match.test.ts:6-23`).

Atraso de comando que `delayFor` dá hoje (calculado com a fórmula de `match.ts:27`):

| ida e volta | oscilação | atraso | atraso em ms |
|---|---|---|---|
| 20 | 0 | 3 | 50 |
| 60 | 10 | 4 | 67 |
| 100 | 20 | 5 | 83 |
| 150 | 0 / 40 | 6 / 7 | 100 / 117 |
| 250 | 0 / 60 | 9 / 10 | 150 / 167 |
| **40** | **960 (1 ping perdido)** | **10** | **167** |

---

### R1 — Mensagens de controle vão por um canal que perde pacotes, sem confirmação
- Lente: GGPO / confiabilidade   Camada MDA: dinâmica
- Gravidade: **S1**   Alcance: sala, começo, revanche   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: há um canal só, `createDataChannel('game', { ordered: false, maxRetransmits: 0 })` (`peer.ts:255`).
  `hello`, `start`, `again` e `bye` passam por ele e são mandados **uma vez** (`match.ts:71`, `:149`, `:161`).
  Quem criou a sala espera o `hello` sem limite de tempo (`OnlineScene.ts:151`).
- Por quê: um único pacote perdido trava a sala. Sem `hello`, o botão COMEÇAR nunca aparece. Sem `start`, quem
  criou a sala entra no jogo e fica em "esperando o amigo…" para sempre, e o amigo continua na sala. Sem `again`, a
  revanche nunca começa. Em Wi-Fi e 4G, perder 0,5–2% dos pacotes é normal.
- Proposta: abrir um 2º DataChannel `ctrl` **confiável e em ordem** (o padrão do WebRTC) só para as mensagens `t`.
  O canal `game` continua sem retransmissão. A alternativa, sem canal novo, é repetir `start`/`again`/`hello` a cada
  250 ms até chegar a resposta (o 1º pacote de jogo do outro, ou o `hello` dele). Teste: no `linkPair`, perder a
  1ª mensagem; a partida tem que começar mesmo assim.   Dono sugerido: mp-melhoria-versus

### R2 — Um ping perdido faz a partida inteira ter o atraso máximo (167 ms)
- Lente: game feel / resposta ao comando   Camada MDA: mecânica
- Gravidade: **S2**   Alcance: toda partida online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: um ping sem resposta vale 1000 ms (`match.ts:134`). Depois `jitter = pior − melhor` (`match.ts:139`) e
  `delayFor(best, jitter)` usa melhor + oscilação, ou seja, **o pior** dos 5 pings (`OnlineScene.ts:152`). Na tabela:
  40 ms com um ping perdido dá 10 quadros. Os pings também passam pelo canal sem retransmissão (R1). O 1º pacote
  logo depois que o canal abre costuma demorar mais (aquecimento do DTLS/SCTP).
- Por quê: o controle fica "pesado" (+117 ms à toa) a partida inteira, sem nenhum aviso. Isso fere o pilar de
  controle responsivo do GDD.
- Proposta: descartar os pings sem resposta (tentar de novo, até 8 tentativas). Descartar também o 1º ping
  (aquecimento). Usar a mediana como ida e volta, e como oscilação o maior entre 2º pior − mediana e 0. Assim um
  pico isolado não manda na partida. Teste em `match.test.ts`: amostras [40,42,41,1000,43] dão atraso 3.
  Dono sugerido: mp-melhoria-versus

### R3 — 'disconnected' encerra a partida na hora, mas no WebRTC esse estado costuma passar sozinho
- Lente: robustez / reconexão   Camada MDA: dinâmica
- Gravidade: **S2**   Alcance: toda partida em Wi-Fi ou celular   Custo estimado: P–M   Custo de desempenho: nenhum
- Evidência: `peer.ts:212` dispara `fireClose()` com `connectionState === 'disconnected'`. Depois disso vem
  "O AMIGO SAIU" e a volta ao menu (`GameScene.ts:3851`). Pela especificação, `disconnected` é temporário (troca de
  rede, Wi-Fi oscilando) e muitas vezes volta para `connected` em 1 a 5 s. Só `failed` e `closed` são finais.
- Por quê: um soluço de 2 s no Wi-Fi acaba com a partida e com a série. O lockstep já aguenta a pausa sozinho: ele
  trava e reenvia o que falta.
- Proposta (reconexão curta): em `disconnected`, não fechar. Mostrar "conexão instável… reconectando" (o
  `waitText` já existe) e dar 8 s de tolerância. Se o estado voltar a `connected`, segue sem fazer nada. Se virar
  `failed` ou passarem os 8 s, chamar `pc.restartIce()` uma vez e, se não der, fechar como hoje. Teste: um
  `FakeRtc` que vai a `disconnected` e volta a `connected` não pode fechar.   Dono sugerido: mp-melhoria-versus

### R4 — Aba em segundo plano ou celular bloqueado: o amigo espera para sempre, sem saber por quê
- Lente: Nielsen #1 (visibilidade do estado)   Camada MDA: dinâmica
- Gravidade: **S2**   Alcance: online no celular (trocar de app é comum)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: não há `visibilitychange` em `src/net` nem em `main.ts`/`BootScene.ts` (busca vazia). O pacote só sai
  dentro de `sys.step` (`session.ts:142`), e o Phaser para o laço quando a aba fica escondida. Do outro lado só
  aparece "esperando o amigo…" (`UIScene.ts:528`), sem limite e sem opção nenhuma além da pausa.
- Por quê: o lockstep fica certo (os dois param juntos e voltam juntos), mas quem ficou espera no escuro.
- Proposta: em `document.hidden`, mandar no canal de controle (R1) `{t:'away'}` e, ao voltar, `{t:'back'}`. Do
  outro lado, mostrar "o amigo saiu da janela do jogo". Depois de 30 s de espera (de qualquer causa), oferecer
  ESPERAR / SAIR DA PARTIDA na própria faixa. Nada disso roda por quadro.   Dono sugerido: mp-melhoria-versus

### R5 — Não há indicador de ping, nem aviso de conexão ruim antes de começar
- Lente: Nielsen #1 / benchmark (Smash e Street Fighter mostram barras de sinal)   Camada MDA: estética
- Gravidade: S3   Alcance: toda partida online   Custo estimado: P   Custo de desempenho: nenhum (1 ping a cada 2 s)
- Evidência: o ping aparece só uma vez, na sala, para quem criou (`OnlineScene.ts:153`). Na partida só existe o
  `waitText` (`UIScene.ts:524-536`). Acima de ~330 ms de ida e volta, o atraso 10 (o máximo) não cobre a rede, e a
  partida trava sem parar, sem nenhum aviso.
- Proposta: (a) na sala, as duas pontas veem "ping 48 ms ●●●" (verde até 80, amarelo até 160, vermelho acima). Acima
  de 300 ms, avisar "conexão longa: pode travar". (b) Na partida, um ícone de sinal pequeno no canto, com a média
  móvel de um `ping` a cada 2 s (a mensagem já existe em `match.ts:93`). Mostrar também na pausa: "ping X ms ·
  atraso Y quadros · travadas Z" (`NetSession.stats`).   Dono sugerido: mp-melhoria-versus

### R6 — A revanche reaproveita o atraso da 1ª medição
- Lente: atraso adaptativo   Camada MDA: mecânica
- Gravidade: S3   Alcance: séries longas   Custo estimado: P   Custo de desempenho: nenhum (entre partidas)
- Evidência: `maybeRematch` chama `start(lastLevel, lastDelay)` (`match.ts:167`) e não mede de novo. Se a rede
  melhorou ou piorou, o atraso fica errado até sair da sala.
- Proposta: antes de cada `start` de revanche, quem criou a sala roda `measure(5)` de novo (são ~5 idas e voltas,
  invisíveis na tela de fim). Isso é o atraso adaptativo **entre rodadas**, que é seguro. Mudar o atraso **no meio da
  partida** exige combinar um quadro de troca com os dois lados (é como o GGPO faz o "frame advantage"). Esse fica
  para depois e só se as métricas de R5 mostrarem travadas frequentes.   Dono sugerido: mp-melhoria-versus

### R7 — O teste de ponta a ponta nunca simula a rede lenta (150/250 ms, oscilação, perda)
- Lente: método de teste   Camada MDA: —
- Gravidade: S3   Alcance: confiança em toda mudança de rede   Custo estimado: P   Custo de desempenho: nenhum (só no teste)
- Evidência: `tests/e2e/online-determinism.cjs:30` só deixa a CPU mais lenta (`setCPUThrottlingRate`). O transporte é
  um BroadcastChannel local, quase sem atraso. Os números da v121 ("97 travadas em 40 s") vêm da CPU, não da rede.
- Proposta: no transporte de teste (`?online=local`), um parâmetro `?lag=150&jit=40&loss=0.02` que atrasa, embaralha e
  perde mensagens com `setTimeout`. Medir `stalls`/`paced` com 0, 150 e 250 ms e escrever no HANDOFF. A meta:
  menos de 1 travada a cada 10 s com 150 ms.   Dono sugerido: mp-verificador

### R8 — Uma diferença de estado aparece como "CONEXÃO PERDIDA" e não deixa rastro
- Lente: Nielsen #9 (diagnosticar erros)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: raro, mas acaba com a partida   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `GameScene.ts:3852` usa o título "CONEXÃO PERDIDA" para uma diferença de estado, que é um defeito do
  jogo e não da rede. O `detail` legível só é guardado no modo de depuração. O resumo cobre só a **quantidade** de
  projéteis, perigos e orbes, não as posições (`GameScene.ts:3863`). Um projétil fora do lugar só é notado quadros
  depois, pelo dano.
- Proposta: o título vira "OS JOGOS SE DESENCONTRARAM" (o subtítulo já explica). Guardar o quadro e os dois resumos
  em `localStorage['skullshift.desync']` para o relatório. Pôr x arredondado de projéteis e perigos no `netState`
  (alguns números a cada 30 quadros, custo ~0).   Dono sugerido: mp-melhoria-versus

### R9 — Sem servidor TURN: algumas redes não conseguem ligar
- Lente: benchmark (jogos P2P sempre têm um retransmissor de reserva)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: ~5–10% das duplas (4G com CGNAT, redes de empresa ou escola)   Custo estimado: M   Custo de desempenho: nenhum (só quando cai no TURN)
- Evidência: `peer.ts:176` só tem STUN. Já é um limite conhecido do HANDOFF (v120), e a mensagem "tente outra rede"
  existe (`OnlineScene.ts:314`).
- Proposta: aceitar um TURN opcional em `firebase-config.ts` (`turn?: RTCIceServer`), que entra na lista se existir.
  Sem custo para quem liga direto. Enquanto não houver TURN, a mensagem deve sugerir "um dos dois pode usar o 4G do
  celular como roteador".   Dono sugerido: mp-melhoria-versus

### R10 — Comentário desatualizado e conjuntos que só crescem no lockstep
- Lente: manutenção   Camada MDA: —
- Gravidade: S4   Alcance: código   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: o comentário de `delayFor` (`match.ts:21`) ainda fala em "mais 2 de folga (3 a 12)", mas a fórmula é +1
  e vai de 3 a 10. Em `lockstep.ts:53`, `reported` ganha 1 entrada a cada 30 quadros e nunca é limpo. Em
  `mySums` (`:50`), os quadros que o outro nunca confirmou também ficam guardados. São ~7 mil entradas por hora,
  pouco, mas sem limite.
- Proposta: corrigir o comentário. Em `compare`/`checksum`, apagar de `reported` e `mySums` o que tiver mais de 600
  quadros atrás do quadro atual.   Dono sugerido: mp-melhoria-versus

### R11 — Rollback: continua como plano de longo prazo
- Lente: GGPO   Camada MDA: mecânica
- Gravidade: S4   Alcance: sensação a mais de 100 ms   Custo estimado: G   Custo de desempenho: por quadro (simular de novo)
- Evidência: o HANDOFF (v121) explica por que foi adiado: ~150 tweens e temporizadores do Phaser guardam o estado do
  Versus.
- Proposta: só reavaliar depois de R2, R5 e R7, com dados de partidas reais (atraso médio acima de 6 e travadas
  frequentes). O 1º passo, que vale por si só, é tirar o estado do Versus (lutadores, itens, caos) do Phaser e
  guardar em dados puros, que se copiam e restauram.   Dono sugerido: (projeto à parte)

---

## O que está bom
- O lockstep é sólido. Cada pacote reenvia o que falta, então perda, duplicação e troca de ordem não fazem mal. O
  fuzz passa 300 redes com até 50% de perda, e a rede volta a andar junta depois de uma pane.
- Pacotes estragados ou maliciosos são saneados (`lockstep.ts:158-170`, `saneStart`, `MAX_DELAY`). A revanche
  ignora pacotes velhos pelo campo `m`, a semente da partida.
- O determinismo está bem cuidado: semente comum, passo fixo, tweens com o passo fixo e `Math.random` só no visual.
  O resumo a cada 30 quadros custa quase nada.
- O ritmo combinado (Pacer, ao estilo GGPO) e o `FixedStepper` com teto de 8 passos evitam disparadas ao voltar de
  uma aba parada.
- O tráfego é pequeno: comandos de 16 bits, ~1 pacote por quadro de tela, menos de 20 KB/s.
