# Rodada 3: anti-trapaça do Versus e do coop online (mp-versus-anticheat)

Base: o código atual (coop v1.2, `2664fed`), no ar em http://localhost:5182. Capturas em
`validacao/multiplayer/rodada-3/capturas/telas/`. A `online_paisagem.jpg` mostra a sala com "Versus ou coop" e
"os dois com as mesmas habilidades". O Firebase continua desligado (`src/net/firebase-config.ts:10-16`, `= null`).

Medidas desta rodada:
- `npx vitest run src/net` deu 15 arquivos e 133 testes, todos passando.
- Script de medida no navegador, importando os módulos do servidor 5182 (fica no scratchpad, fora do repositório):
  - A assinatura da fase (`levelSig`) custa 0,19 ms com a CPU carregada. As 50 fases do Versus têm em média 945 caracteres de JSON (no máximo 1 587).
  - 1 000 mensagens `room` mandadas ao convidado custam 128 ms de CPU e geram 1 000 `nope` de volta e 1 000 avisos à tela.
  - `unpackIntent(0xffff)` devolve todos os botões apertados de uma vez.

**O que mudou desde a rodada 2, conferido no código:**
- **MPAC2-01 resolvido:** a fase de coop desconhecida vira `mode:'unknown'` e manda `bye` com `why:'version'` (`match.ts:283-288`). A tela mostra "VERSÕES DIFERENTES" (`GameScene.ts:4290`).
- **MPAC2-03 resolvido:** existe o `done` pelo canal de controle (`match.ts:325-329`, `:474-484`), e o `setTimeout` de 2,6 s saiu.
- **MPAC2-02 resolvido em parte:** a assinatura no `start` e no `room` (`match.ts:290`, `:318-323`) cobre a fase. Não cobre os personagens nem as constantes de combate.
- **MPAC2-07 resolvido em parte:** `room` agora é controle e só vale na sala. Ainda não tem limite de taxa (MPAC3-07).
- **Continuam abertos:** AC-05, AC-06, AC-07, AC-09, AC-10 e AC-11.
- **Sem valor de trapaça:** o `_seat` ficou como parâmetro sem uso (`match.ts:80`, `:85`), mas os dois assentos salvam (`save: true`), então não há o que trapacear aí.

| Ameaça | Defesa hoje | Achado |
|---|---|---|
| Ragequit (fechar a aba, minimizar, forjar resumo) | W.O. só no botão SAIR | MPAC3-01 |
| `done` forjado no coop, ou divergência nos últimos quadros | a fase "termina sozinha", mas pode congelar | MPAC3-02 |
| Forjar o resultado no fim do Versus | nenhuma (AC-06) | MPAC3-03 |
| Lookahead, lag switch e câmera lenta | espera de 8 s / 30 s; `adv` aceito quase sem limite | MPAC3-04 |
| Comandos impossíveis (turbo) | corte em 16 bits; o `move` -8 já é barrado | MPAC3-05 |
| Editar a memória | resumo a cada 30 quadros, sem o estado escondido do lutador | MPAC3-06 |
| Inundar a sala | 4 KB por mensagem, `room` só na sala | MPAC3-07 |
| Semente, versão, convites | só a etiqueta `GAME_BUILD` e a assinatura da fase | MPAC3-08 |

---

### MPAC3-01: Desistir sem W.O. continua fácil: fechar a aba, sair da tela por 30 s ou forjar um resumo
- Lente: Justiça / PENS (competência)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: toda partida de Versus online   Custo estimado: P   Custo de desempenho: nenhum
- Evidência:
  - O W.O. só sai com `leftReason === 'bye'` (`GameScene.ts:4300`), e o `bye` só é mandado pelo `leave()` (`match.ts:528-533`), isto é, pelo SAIR. Fora do `localstore.ts:94` não há `pagehide`/`beforeunload` em `src/` (grep). Quem fecha a aba vira `drop` e o outro vê "O AMIGO CAIU · partida sem resultado" (`GameScene.ts:4301`).
  - Quem troca de janela manda `away` (`online.ts:121-131`). Aos 30 s o `UIScene.ts:566-569` chama `drop()`, e o resultado é a mesma tela sem resultado, mesmo com `peerAway === true` na tela de quem ficou (`UIScene.ts:584`).
  - Um resumo forjado dá "PARTIDA ANULADA" (`GameScene.ts:4306`).
  - Ou seja, quem está perdendo tem três saídas sem derrota, e só quem é honesto aperta SAIR.
- Por quê: o AC-02 virou opcional. A queda de rede de verdade continua sem culpado, e isso está certo. Já "saiu da tela e não voltou" é desistência.
- Proposta:
  - (a) `window.addEventListener('pagehide', () => currentOnline()?.leave())` em `bindOnline`, retirado em `leaveOnline`. É melhor esforço: o `bye` costuma sair antes de o canal fechar.
  - (b) No Versus, se o `drop()` dos 30 s ou o ENCERRAR acontecer com `peerAway === true`, mostrar "VITÓRIA POR W.O.! · {nome} saiu da tela do jogo" no lugar de "O AMIGO CAIU". No coop não muda nada.
  - (c) Opcional: guardar no aparelho um contador por nome do amigo, "sem resultado: N das últimas 10". Mostrar só na sala, sem punição.
  - O forjar resumo continua anulando a partida. É o limite do P2P, e vale registrar no HANDOFF.
  - Teste: `match.test.ts`, onde `away` seguido de `drop()` dá `leftReason` 'drop' e `peerAway` true, mais a regra (b) numa função pura do tipo `coopPeerGone`.
- Dono sugerido: `mp-melhoria-versus` (`online.ts`, `GameScene.startNet`, `UIScene.netWaitTick`)

### MPAC3-02: Coop: um `done` que não leva à vitória congela a fase sem aviso nenhum, e o prazo de 30 s não faz nada
- Lente: Nielsen (status do sistema, saída clara) / robustez   Camada MDA: dinâmica
- Gravidade: S3   Alcance: coop online com cliente alterado, ou com uma divergência nos últimos ≤ 29 quadros antes do fim   Custo estimado: P   Custo de desempenho: nenhum
- Evidência:
  - O `done` é aceito com qualquer quadro inteiro ≥ 0, a qualquer momento da partida (`match.ts:326`).
  - Quando o amigo sai, `coopPeerGone` responde `'finish'` sempre que `remoteThrough >= peerDone - 1` (`session.ts:73-76`), e o `onClose` então só retorna (`GameScene.ts:4285-4287`). A cena simula até o último comando que chegou e para. Se a vitória não acontecer ali (um `done` forjado com `f` = quadro atual, ou um outro lado que divergiu), a fase fica parada.
  - O `UIScene` mostra "esperando o amigo…", e aos 8 s aparecem ESPERAR e ENCERRAR. Aos 30 s chama `online.drop()`, mas o `drop()` retorna logo porque `gone` já é true (`match.ts:536-540`). Em seguida esconde o texto e os botões (`UIScene.ts:566-570`). Resta uma tela parada e muda. A única saída é saber que pausa, SAIR DA PARTIDA existe (`UIScene.ts:480`).
  - O `coopnet.test.ts:269-312` só testa o `done` honesto.
- Por quê: fere a meta "mensagem clara em toda falha de conexão: 100%". Quem não fez nada fica preso.
- Proposta:
  - Na cena, guardar `finishBy = peerDone` quando o veredito for `'finish'`. No passo seguinte ao `remoteThrough`, se `net.closed && !this.coopWon && lock.frame > finishBy + 1`, chamar `end('O AMIGO SAIU', …)` como no `'left'`.
  - De quebra, no `netWaitTick`, quando o estágio for `'drop'` e `online?.peerLeft` já for true, chamar `leaveOnline(g)` em vez de esconder tudo.
  - Teste em `coopnet.test.ts`: `done` com `f = 10` mais fechar a ligação deve terminar em `'left'` depois do quadro 11, e não ficar parado.
- Dono sugerido: `mp-melhoria-versus` (`session.ts`, `GameScene.startNet`, `UIScene.netWaitTick`)

### MPAC3-03: O resultado do Versus ainda não é confirmado; o `done` do coop já resolve isso por uma mensagem (AC-06)
- Lente: Justiça   Camada MDA: dinâmica
- Gravidade: S3   Alcance: fim de toda partida de Versus online   Custo estimado: P   Custo de desempenho: por partida (1 mensagem e 1 resumo)
- Evidência:
  - O `onDesync` é ignorado depois de `ended` (`GameScene.ts:4306`, "o resultado já mostrado continua valendo").
  - O último resumo comparado pode ser de até 29 quadros antes de `versusWin` (`GameScene.ts:4708-4709`, `SUM_EVERY = 30` em `session.ts:40`), e o `victory()` (`GameScene.ts:4842`) não avisa ninguém.
  - Assim, uma edição de posição feita nos últimos quadros mostra "VENCEU" só na tela de quem trapaceou. O honesto acaba vendo "PARTIDA ANULADA" mais tarde, e as duas telas ficam com versões diferentes sem que ninguém saiba.
  - O canal para resolver isso já existe: `done` (`match.ts:23`, `:474-484`), confiável e aceito uma vez por partida.
- Por quê: é de graça e fecha o último buraco do "resultado forjado". Também protege uma série melhor de 3 no online, que está no backlog.
- Proposta:
  - No Versus online, `victory(pi)` chama `match.done(frame)` com o vencedor e o `hash` daquele quadro: `{t:'done', f, w, h}`. Os campos são opcionais, e um peer antigo os ignora.
  - Ao receber, quem já terminou compara `f`, `w` e `h`. Se baterem, mostra um selo discreto "✓ resultado confirmado". Se não, "resultado não confere · partida anulada" e esconde REVANCHE.
  - Quem ainda não terminou e recebe `done`, segue como hoje e compara quando chegar ao mesmo quadro.
  - Teste em `match.test.ts`, com `w` e `h` diferentes.
- Dono sugerido: `mp-melhoria-versus` (`match.ts`, `GameScene.victory`)

### MPAC3-04: Lookahead e câmera lenta: o `adv` do outro entra no ritmo quase sem limite (AC-07)
- Lente: Justiça / GGPO   Camada MDA: mecânica
- Gravidade: S4   Alcance: partidas com cliente alterado (e, no aviso, aparelhos lentos honestos)   Custo estimado: P   Custo de desempenho: nenhum por quadro (contadores que já existem)
- Evidência:
  - O `sane()` aceita `|adv| <= horizon`, sendo `horizon = localNext + 2*delay + 64` (`lockstep.ts:139-141`, `:177`). O `drift` usa esse valor (`:122-124`), e o `Pacer` faz o honesto esperar 1 passo a cada 6 enquanto `drift >= 1` (`stepper.ts:37-42`, `session.ts:239`).
  - Um cliente alterado que manda `adv` muito negativo deixa a partida uns 17% mais lenta para os dois, sem parecer travada, porque os passos de ritmo não chegam aos 400 ms do aviso. Isso também esconde o lookahead.
  - Com `delayFor` no mínimo 3 (`match.ts:137-143`), numa rede local o cliente alterado ainda tem uns 3 quadros (50 ms) para ver meu comando antes de mandar o dele.
  - `stats.paced` e `stats.stalls` são contados (`session.ts:95`), mas ninguém lê esses números.
- Por quê: a defesa completa (compromisso e revelação) custaria atraso para todos os honestos. Detectar e avisar sai de graça.
- Proposta:
  - Limitar `adv` a ±(2·`delay` + 4) no `sane()`.
  - A cada 10 s de partida, se `(paced + stalls) / passos > 10%` com `jitter` baixo, mostrar uma vez: "a partida está mais lenta por causa da conexão ou do aparelho do amigo". O aviso é neutro e também ajuda o honesto lento.
  - Registrar no HANDOFF que o lookahead de até `delay − 2·ida` quadros é um limite conhecido.
- Dono sugerido: `mp-melhoria-versus` (`lockstep.ts`, `UIScene`)

### MPAC3-05: Comandos impossíveis: "apertou agora" repetido em quadros seguidos vira um turbo perfeito
- Lente: Justiça / integridade da entrada   Camada MDA: mecânica
- Gravidade: S4   Alcance: partidas com cliente alterado   Custo estimado: P   Custo de desempenho: por quadro, 2 operações de bits por jogador (~0)
- Evidência:
  - `attack`, `jump` e `pick` significam "apertou agora" (`controls.ts:11-13`), e vêm de `JustDown` ou da borda do controle (`controls.ts:175-178`, `:209`).
  - O lutador ataca com `it.attack && this.cooldown <= 0` (`Fighter.ts:510`).
  - `unpackIntent` aceita qualquer combinação: `unpackIntent(0xffff)` liga os 11 botões (medido).
  - Um cliente honesto nunca manda `attack` em dois passos seguidos, porque o `JustDown` precisa soltar a tecla antes. Um cliente alterado manda sempre e ataca no primeiro quadro em que o `cooldown` acaba, para sempre. É um turbo de quadro exato.
- Por quê: é a única "taxa de comando" que dá vantagem e que dá para barrar de graça e de forma determinística.
- Proposta: no `NetSession.attach`, depois de `advance()`, fazer para cada assento `bits &= ~(prev[i] & EDGE)` e depois `prev[i] = bits_original`. `EDGE` é a máscara de `jump`, `attack` e `pick`. Como os dois aparelhos aplicam a mesma regra, o resumo não muda. Antes, conferir que o toque também gera borda (`touch.ts`).
  - Aceite: `online-determinism.cjs` com 0 diferenças e um teste de unidade em que `attack` em quadros seguidos vale uma vez.
- Dono sugerido: `mp-melhoria-versus` (`session.ts`, `input.ts`)

### MPAC3-06: O resumo do lutador continua sem o estado escondido (AC-05 / MPAC2-06)
- Lente: Integridade da simulação   Camada MDA: mecânica
- Gravidade: S4   Alcance: toda partida online   Custo estimado: P   Custo de desempenho: ~0 (a cada 30 quadros)
- Evidência:
  - O `fighter()` de `GameScene.ts:4344` ainda resume só `id, x, feet, vx, vy, alive, state, facing, armor`.
  - Ficam de fora `cooldown` (`Fighter.ts:84`), `invulnUntil` (`:87`), `stunUntil` (`:99`) e o item na mão.
  - Na prática, a posição denuncia a maioria das edições em até 0,5 s, assim que um golpe acerta ou erra. Por isso a prioridade é baixa.
- Proposta: a mesma do AC-05. Um `Fighter.netState()` com esses campos em ms restantes arredondados, somado ao `fighter()`.
  - Aceite: `online-determinism.cjs` com 0 diferenças.
- Dono sugerido: `mp-melhoria-versus`

### MPAC3-07: Na sala, o convidado recalcula a assinatura e responde `nope` a cada `room`, sem limite
- Lente: Robustez   Camada MDA: mecânica
- Gravidade: S4   Alcance: só na sala, com cliente alterado   Custo estimado: P   Custo de desempenho: nenhum (fica até menor)
- Evidência: cada `room` com `sig` chama `sigOf` (`match.ts:318-323`), que monta o JSON da fase e faz o hash (`online.ts:137-141`). Com assinatura errada, o convidado ainda manda um `nope` de volta (`:321`) e avisa a tela (`:317`). Medido: 1 000 mensagens custam 128 ms de CPU, geram 1 000 `nope` e chamam 1 000 vezes a tela. Uma inundação contínua trava a sala do convidado.
- Proposta:
  - Aceitar no máximo 4 `room` por segundo, com o mesmo esquema do `PING_PER_SEC`.
  - Guardar a última assinatura calculada por chave (modo e fase) e só responder `nope` quando a escolha mudar.
  - Teste: 100 `room` seguidos produzem ≤ 4 avisos e ≤ 1 `nope`.
- Dono sugerido: `mp-melhoria-versus` (`match.ts`)

### MPAC3-08: Antes de ligar o Firebase: semente escolhida por quem cria a sala, regras do banco e versão (AC-09, AC-10, AC-11)
- Lente: Justiça / segurança mínima   Camada MDA: mecânica
- Gravidade: S4   Alcance: o online publicado (hoje desligado, `FIREBASE_CONFIG = null`)   Custo estimado: P   Custo de desempenho: por partida
- Evidência:
  - A semente continua sendo sorteada só por quem criou a sala (`match.ts:410`), e o convidado a aceita sem conferir (`match.ts:160`).
  - As regras do banco não mudaram: `at` não tem piso (`firebase/database.rules.json:11`), e o convidado pode regravar `seed`, `version` e `at` (`:5`, `:8-11`).
  - A assinatura V6 cobre só o JSON da `LevelDef` (~1 KB). Personagens e constantes de combate só são conferidos pelo `GAME_BUILD`, que vale `'dev'` em desenvolvimento (`version.ts:3`).
- Proposta, numa só leva antes de publicar o online:
  - Semente: compromisso e revelação em `hello`/`start` (AC-09), com um FNV por partida. Só no Versus.
  - Regras do banco: `at > now - 2 h` e `seed`/`version` imutáveis depois de criados (AC-11, AC-10).
  - Hash de regras: um `RULES_HASH` (personagens e constantes) calculado uma vez no boot e mandado no `hello`.
- Dono sugerido: `mp-melhoria-versus` + quem ligar o Firebase

---

## O que está bom

- **O lockstep continua sendo a melhor defesa.** Ninguém vê nem muda o estado do outro, e cada pacote passa pelo `sane()` antes de entrar (`lockstep.ts:167-179`): limite de comandos, horizonte, `ack` que não confirma o que não foi mandado, no máximo 16 resumos. O `move` -8 é barrado no `unpackIntent` (`input.ts:82-83`).
- **As habilidades são iguais por protocolo.** O `start` leva `loadouts: [[], []]` (`match.ts:296`, `:414`), e a sala anuncia isso (captura `online_paisagem.jpg`). Não há como entrar com uma habilidade melhor.
- **O controle é robusto e barato:**
  - 4 KB antes do `JSON.parse`, `hello` uma vez só e 10 pings/s (`match.ts:236-266`).
  - `start` aceito só na sala ou na revanche que os dois pediram (`:278`).
  - A PRÓXIMA FASE do coop só aceita a fase seguinte de verdade (`nextCoopLevel`, `:456`).
  - O detalhe da divergência é cortado em 1 800 caracteres e aceito uma vez (`:331`).
- **A versão e a fase são conferidas antes de começar** (V6). Uma fase diferente avisa e mantém a sala aberta; uma fase de coop desconhecida mostra "VERSÕES DIFERENTES", sem culpar ninguém. Custo: um hash de 0,19 ms por partida.
- **O fim do coop é confirmado pelos dois** (`done` confiável, prazo de 15 s, sem relógio real). Quem fica termina a fase com os comandos que já chegaram e salva. Só falta o caso desonesto (MPAC3-02).
- **Nada disso pesa por quadro:** o resumo segue a cada 30 quadros, e os testes de rede passam (133 de 133).
