# Rodada 2 — anti-trapaça do Versus online e do coop online (mp-versus-anticheat)

Base: commit congelado `7212a3c` (no ar em http://localhost:5174). O coop online ainda não está nesse build: a captura
`validacao/multiplayer/rodada-2/capturas/telas/online_paisagem.jpg` mostra a sala como "Jogue o Versus com um amigo pela
internet". Por isso li o desenho em `docs/coop/ARQUITETURA.md` §6 e o código de trabalho que está sendo escrito (`git diff`
em `src/net/online.ts`, `src/net/session.ts`, `src/scenes/OnlineScene.ts` e `GameScene.ts`, mais o `src/net/match.ts`
do commit, que já tem `saneMode`). Os números de linha desses arquivos são do código de trabalho e podem mudar.

**Já resolvido na rodada 1 e não repetido aqui:** AC-01 a AC-04, AC-08 e AC-12. Hoje já valem o W.O. no `bye`, a
partida anulada no desync, o `start` só no lobby ou na revanche, a espera com ESPERAR/ENCERRAR e 30 s, o `hello`
aceito uma vez só, o limite de 10 pings/s e o corte em 4096 bytes. Continuam no backlog: AC-05, AC-06, AC-07, AC-09,
AC-10 e AC-11. Retomo três deles abaixo, porque o coop muda quanto eles valem.

## Modelo de ameaças do coop online (o que muda em relação ao Versus)

No coop os dois jogam no mesmo time e não há vencedor. Quem trapaceia só ganha alguma coisa no próprio save, e isso
ele já consegue offline. Por isso a maior parte das ameaças do Versus perde força. O risco passa a ser outro: uma
partida longa (uma fase inteira, com chefe) que termina com a mensagem errada, ou uma vitória que não é registrada.

| Ameaça | Versus | Coop | Achado |
|---|---|---|---|
| Editar memória ou velocidade | só na própria tela; resumo a cada 30 quadros | igual. O `CoopState` inteiro entra no resumo (`coopscene.ts:555`) | MPAC2-06 |
| Versão ou regras diferentes | `GAME_BUILD` e nada mais | pior: a fase dura minutos, e a fase de coop desconhecida vira "O AMIGO SAIU" | MPAC2-01, MPAC2-02 |
| Ragequit | W.O. (feito) | sem vencedor, os dois voltam ao menu. Correto | (bom) |
| Sair na hora da vitória, ou forjar o fim | resultado não confirmado (AC-06) | o fim depende do relógio real e a vitória de quem criou a sala pode se perder | MPAC2-03 |
| Mostrar uma coisa na sala e começar outra | não se aplica | quem criou a sala pode anunciar uma dificuldade e começar com outra | MPAC2-04 |
| Lookahead e lag switch | AC-07 (backlog) | não há vantagem a ganhar. A espera de 8 s / 30 s já vale para o coop | (bom) |
| Escolher a semente | AC-09 (backlog) | não dá vantagem a ninguém, porque o time é um só | MPAC2-08 |
| Recomeço da fase no meio (a dupla caiu) | não se aplica | o recomeço com a mesma sessão (`hold`) pode divergir, e aí a partida é anulada | MPAC2-05 |

---

### MPAC2-01 — Fase de coop desconhecida vira "O AMIGO SAIU" em vez de "versões diferentes"
- Lente: Nielsen (mensagens de erro) / prevenção de erro   Camada MDA: dinâmica
- Gravidade: S3   Alcance: toda sala de coop com builds diferentes (e todas em desenvolvimento, onde `GAME_BUILD` é `'dev'` para todos, `version.ts:3`)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: o `saneMode` (`src/net/match.ts:45-51`) transforma um coop com `level` fora do `COOP_LEVEL_IDS` local em `{}`, ou seja, em Versus. O teste `coopnet.test.ts:194` confirma ("fase desconhecida vira Versus"). Depois disso o `bindOnline` (`online.ts:51`) recebe um Versus cujo `level` é o índice do coop. As fases do coop ficam no fim de `LEVELS` com `secret: true` (`coopslot.ts`, comentário no topo), e o `versusLevels()` (`level.ts:5116`) tira as fases `secret`. Por isso o convidado chama `leaveOnline`, que manda `bye`. Do outro lado, quem criou a sala já está na fase e vê "O AMIGO SAIU · <nome> saiu da partida coop" (`GameScene.ts`, `startNet`, ramo `this.coop`). Os dois acham que foi o outro que desistiu. O mesmo acontece com um par de builds de versões vizinhas, quando uma tem fase nova.
- Por quê: o jogo culpa a pessoa por um defeito de versão. Isso também esconde a falha de verdade, que é "atualize o jogo".
- Proposta: o `saneMode` passa a separar dois casos. Para "pediu coop, mas a fase é desconhecida", devolve `{ mode: 'unknown' }` e não Versus. Nesse caso o convidado manda um controle novo, `{t:'bye', why:'version'}` (com o campo extra opcional, um peer antigo trata como `bye`), e mostra "Vocês estão com versões diferentes do jogo", o texto que já existe em `OnlineScene.ts`. Quem criou a sala, ao receber `why:'version'`, mostra a mesma frase no lugar de "O AMIGO SAIU". Teste: em `coopnet.test.ts`, trocar a expectativa "vira Versus" por "vira unknown". Em `match.test.ts`, conferir que o `bye` com `why` chega com `leftReason = 'version'`.   Dono sugerido: `coop-programador-jogo` (match.ts aditivo) + `mp-melhoria-versus` (texto em `startNet`)

### MPAC2-02 — Promover o hash de regras no `hello` (AC-10): no coop, a divergência aparece minutos depois
- Lente: Integridade / prevenção de erro   Camada MDA: mecânica
- Gravidade: S3 (no Versus era S4)   Alcance: toda partida online entre builds ou cópias de trabalho diferentes   Custo estimado: P   Custo de desempenho: uma vez por sessão (um `hashValues` no boot)
- Evidência: o índice do coop só bate porque "os dois aparelhos rodam o mesmo build (GAME_BUILD conferido)" (`coopslot.ts`, comentário no topo). Em desenvolvimento o `GAME_BUILD` é `'dev'` nos dois aparelhos (`version.ts:3`), e as regras do banco não comparam versões (`firebase/database.rules.json:10`). No coop, uma constante diferente (`LIVES`, o passe, uma fala ou o troll do `COOP_BOSS`) só muda o resumo quando é usada pela primeira vez. Uma regra do chefe, por exemplo, só é usada no fim da fase. Aí a partida vira "PARTIDA ANULADA" depois de vários minutos de fase (`startNet`, `onDesync`). No Versus uma partida dura cerca de 1 minuto, então errar isso custava pouco. No coop custa a fase inteira.
- Por quê: o honesto precisa saber **antes de começar**, e não no chefe.
- Proposta: `RULES_HASH = hashValues([...])` calculado uma vez, quando o código carrega, sobre as `LevelDef` de `versusLevels()` e de `COOP_LEVELS`, `COOP_BOSS`, `LIVES` e as constantes de `coop.ts` e `coopscene.ts` (`WIN_F`, passe, volta) e as definições dos personagens. O `RULES_HASH` vai no `hello` como `{t:'hello', name, rules}`. Se o do outro não bater, a sala mostra "Vocês estão com versões diferentes do jogo" e não mostra COMEÇAR. Um peer antigo não manda `rules`, e aí a sala só confere o `GAME_BUILD`, como hoje. Custo: zero por quadro.   Dono sugerido: `mp-melhoria-versus` (match.ts, OnlineScene)

### MPAC2-03 — O fim do coop online depende do relógio real: quem sai primeiro pode apagar a vitória do outro
- Lente: Justiça / PENS (competência)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: fim de toda fase de coop online com atraso real acima de ~2,6 s (aparelho lento, aba em segundo plano), ou quando um dos clientes sai de propósito no quadro da vitória   Custo estimado: P   Custo de desempenho: por partida (1 mensagem)
- Evidência: o diretor espera `WIN_F = 90` quadros depois da vitória (`coopscene.ts:76`, `:353`). Só então chama `finish()`, que faz `markCoopDone` se `save` (só o assento 0, `online.ts`) e depois `coopWin`. O `coopWin` online sai com `window.setTimeout(…, 2600)` → `leaveOnline`, que manda `bye` (`GameScene.ts:~995`). Do outro lado, se o `bye` chega antes de ele próprio chegar ao `coopWin`, o `onClose` encontra `this.ended === false` e chama `end('O AMIGO SAIU', …)`. Esse `end` marca `ended = true`, e o `coopWin` que viria depois retorna logo no começo (`if (this.ended) return`). Se o atrasado for quem criou a sala, ele vê "O AMIGO SAIU" em vez de "PASSARAM OS DOIS!". Se o `markCoopDone` ainda não tiver rodado, a fase também não fica marcada no save. Um convidado alterado que feche a ligação no quadro da vitória provoca o mesmo efeito de propósito. É o equivalente, no coop, do AC-06 (resultado não confirmado).
- Por quê: a dupla vence junta, mas o crédito pode ir só para um. E quem fica com a mensagem errada é justamente o aparelho mais lento.
- Proposta (barata): no `coopWin` online, mandar `{t:'done', f}` pelo canal confiável e só chamar `leaveOnline` depois de receber o `done` do outro, ou depois de 10 s. No `onClose`, se `leftReason === 'bye'` e o lockstep ainda tem os comandos do outro até `f + WIN_F`, deixar a simulação chegar até lá antes de chamar `end()`: os comandos já chegaram, então dá para terminar a fase sem o outro. Teste em `coopnet.test.ts`: um lado atrasado 3 s ainda chega a `markCoopDone`.   Dono sugerido: `coop-programador-jogo` (GameScene coop) + `mp-melhoria-versus` (match.ts)

### MPAC2-04 — O convidado vê a sala anunciada, mas começa o que o `start` manda, sem conferir
- Lente: Nielsen (visibilidade do estado) / Justiça   Camada MDA: dinâmica
- Gravidade: S4   Alcance: salas de coop com cliente alterado (ou uma troca de última hora)   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `OnlineScene.ts` (código de trabalho). O `sendRoom()` manda `{room:{mode, coop:{level,diff}}}` a cada 1 s pelo canal do jogo, e o `onRoom()` mostra essa sala ao convidado. O `start` real (`match.ts:181-185`) não é comparado com a última `room` mostrada. Um cliente de quem criou a sala pode anunciar "FÁCIL · 7 vidas" e começar em "DIFÍCIL", ou mudar de fase no mesmo instante do COMEÇAR. A mensagem de 1 s pode chegar depois do clique.
- Por quê: o convidado não tem como recusar o que não viu. No coop isso é pequeno, porque a dificuldade afeta os dois. Mas é de graça mostrar o que valeu.
- Proposta: no primeiro segundo da fase online, a faixa de abertura mostra o que veio no `start` ("COOP · FASE 2 · Difícil"), e não o que estava na sala. Se for diferente da última `room` recebida, a faixa acrescenta "(mudou ao começar)". Nada além disso.   Dono sugerido: `mp-melhoria-versus` (OnlineScene) / `coop-programador-jogo` (faixa)

### MPAC2-05 — O recomeço no meio da fase (`hold`) é o ponto novo de divergência e não tem e2e
- Lente: Integridade da simulação / GGPO   Camada MDA: mecânica
- Gravidade: S3   Alcance: toda fase de coop online em que a dupla cai   Custo estimado: P (teste)   Custo de desempenho: nenhum
- Evidência: `GameScene.restartMatch()` (código de trabalho) chama `net.hold()` e `scene.restart(... net ...)` com a **mesma** `NetSession`. Assim o `lock.frame` continua contando, mas o `attach` zera `scene.time.now` (`session.ts`). A unidade cobre isso (`coopnet.test.ts:221`, "recomeço ... hold + nova cena seguem iguais"). O e2e com dois navegadores (`tests/e2e/online-determinism.cjs`), porém, só roda o Versus, e nele nunca há recomeço de cena. Quando li o arquivo pela primeira vez, a guarda em `session.ts` estava como `if (false && this.held)`, e na segunda leitura já era `if (this.held)`: o trecho está mudando agora. Se o recomeço divergir, a partida vira "PARTIDA ANULADA" para quem não fez nada errado.
- Por quê: é a parte do coop que um cliente alterado nem precisa tocar para estragar a partida. Uma divergência aqui seria lida como trapaça ou como queda.
- Proposta: um `online-coop-determinism.cjs`, cópia do e2e do Versus, com `mode:'coop'` numa fase curta e a dupla forçada a cair uma vez (por exemplo `lives: 1` pelo `devtools`). Aceite: 0 diferenças nos resumos antes e depois do recomeço. Como guarda permanente, um teste de unidade que falha se o `held` for ignorado.   Dono sugerido: `mp-verificador` / `coop-programador-jogo`

### MPAC2-06 — AC-05 continua aberto, e o coop já mostra como fechar
- Lente: Integridade da simulação   Camada MDA: mecânica
- Gravidade: S4   Alcance: toda partida online   Custo estimado: P   Custo de desempenho: ~0 (uma vez a cada 30 quadros)
- Evidência: `GameScene.ts:4217`. O `fighter()` ainda resume só `id, x, feet, vx, vy, alive, state, facing, armor`. O coop, ao contrário, põe no resumo o estado inteiro: `hashCoop` (`coop.ts:388`, com vidas, passe, balões, volta, câmera e chefe), `boss.sim.hash()`, `rng.state` e `frame` (`coopscene.ts:555`). No Versus, quem zera o próprio `cooldown` ou estica o `invulnUntil` continua escondido até isso mudar uma posição.
- Por quê: com um `Fighter.netState()`, o resumo passaria a cobrir o lutador inteiro, como o coop já cobre o seu estado, e o mesmo método serviria aos dois modos.
- Proposta: a mesma do AC-05. Somar `cooldown`, `stunUntil`, `invulnUntil`, `knockT`, `jumps` e o item na mão de cada um, em ms restantes arredondados, a `fighter()`. São uns 6 números por lutador a cada 30 quadros. Aceite: `online-determinism.cjs` com 0 diferenças.   Dono sugerido: `mp-melhoria-versus`

### MPAC2-07 — Mensagens `room` da sala: sem limite de taxa e misturadas ao canal do jogo
- Lente: Robustez   Camada MDA: mecânica
- Gravidade: S4   Alcance: só no lobby, com cliente alterado   Custo estimado: P   Custo de desempenho: nenhum
- Evidência: `OnlineScene.sendRoom/onRoom` (código de trabalho). O aviso da sala vai sem o campo `t`, então o `OnlineMatch.receive` (`match.ts:146`) o entrega aos assinantes do jogo. O convidado faz `JSON.parse` de cada um, até 4096 bytes, sem limite por segundo. O dano é pequeno: o `saneMode` e o `versusLevels()` filtram o conteúdo, e a `NetSession` ignora o aviso porque ele não traz `m`. Ainda assim, o canal do jogo passa a carregar duas coisas diferentes.
- Por quê: separar os dois tipos de mensagem evita que um pacote de sala seja lido como pacote do jogo numa mudança futura.
- Proposta: mandar a sala como controle, `{t:'room', …}` pelo `sendCtrl`, que é confiável e dispensa repetir a cada 1 s. O convidado aceita no máximo 4 por segundo e só com `phase === 'lobby'`. Um peer antigo ignora `t` desconhecido (`switch` sem `default`).   Dono sugerido: `mp-melhoria-versus`

### MPAC2-08 — Ajustar o backlog pelo coop: AC-09 (semente) e AC-07 (lookahead) não valem no coop
- Lente: Priorização (custo × benefício)   Camada MDA: —
- Gravidade: S4   Alcance: backlog   Custo estimado: nenhum   Custo de desempenho: nenhum
- Evidência: no coop a semente vai para o diretor (`online.ts`, `coop: { …, seed: m.seed }`), mas os dois estão no mesmo time. Escolher a semente ou espiar o comando do outro não tira nada de ninguém. Só quem criou a sala salva (`save: m.seat === 0`), e esse save ele já pode editar offline.
- Proposta: deixar AC-07 e AC-09 só para o Versus e pôr na frente deles MPAC2-01, MPAC2-02 e MPAC2-03, que valem nos dois modos ou mais no coop. No HANDOFF, registrar uma linha: "coop online: nenhuma defesa de vantagem, só de fim correto e versão igual".   Dono sugerido: `mp-coordenador`

---

## O que está bom

- **O desenho do coop online é aditivo e seguro por padrão.** Os campos `mode` e `coop` são opcionais. O `saneMode` só aceita fase de `COOP_LEVEL_IDS` e dificuldade de `easy/normal/hard` (`match.ts:45-51`). O índice que vem no `start` é ignorado, e o que vale é o id (`online.ts`). Um peer antigo cai no Versus em vez de travar. Só falta a mensagem certa (MPAC2-01).
- **O estado do coop entra inteiro no resumo** (`hashCoop` mais chefe, `rng` e `frame`), com um teste de 600 quadros em dois ritmos de tela e um teste com semente diferente (`coopnet.test.ts:199`, `:215`). Uma edição de memória no coop diverge cedo.
- **Quem criou a sala só oferece fases que já liberou** (`coopOpen()`). Um cliente alterado que abra o chefe antes da hora não mexe no save do convidado, porque só o assento 0 salva.
- **O ragequit no coop não pune ninguém.** O `bye` ou a queda no meio da fase leva os dois ao menu, sem W.O., e o desync no coop mostra "PARTIDA ANULADA" sem falar em vencedor. As defesas da rodada 1 (espera com ESPERAR/ENCERRAR e 30 s, `start` só no lobby, `hello` uma vez só, ping limitado, 4 KB) valem para o coop sem mudar nada.
- **No Versus continua valendo o que estava bom:** o lockstep não deixa ninguém ver nem alterar o estado do outro, os comandos são cortados em 16 bits e checados pelo horizonte, e nada disso acrescenta trabalho por quadro.
