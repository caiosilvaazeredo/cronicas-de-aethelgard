# Prioridades — multiplayer, rodada 1 (mp-coordenador)

Fontes: os 9 arquivos de `rodadas/1/achados/`. Conferido no código: `peer.ts:100` (um canal só, `maxRetransmits: 0`),
`peer.ts:57` (`disconnected` fecha), `maker/store.ts:60-68` (`read()` filtra e a gravação seguinte apaga a fase),
`editor/sane.ts:33-52` (`seg` aceita qualquer número; listas sem teto), `MakerScene.ts:761` (`MAKER_MAX` só ao criar),
`MakerScene.ts:915` (mensagem única), `GameScene.ts:3845-3851` (`end()` não olha `this.ended`).

Ordem: gravidade × alcance ÷ custo, com preferência pelo que custa **zero por quadro**. Todas as 12 mudanças têm
custo de desempenho nenhum ou só no import/no começo da partida. Não pode mexer na simulação: o
`online-determinism.cjs` tem que continuar com 0 diferenças.

**Quando rodar:** os melhoradores só começam depois da rodada 2 de qualidade e da rodada de arte. `GameScene.ts`
fica com o `mp-melhoria-versus`, mas **só os trechos do versus e do online** (`startNet`, `end()`, eventos do versus,
`stubborn`). `UIScene.ts` também fica com ele, só a faixa "esperando o amigo…".

## Donos e arquivos (um arquivo, um dono)

| Dono | Arquivos |
|---|---|
| `mp-melhoria-versus` | `src/net/peer.ts`, `src/net/match.ts`, `src/net/session.ts`, `src/net/room.ts` e os testes deles; `src/scenes/OnlineScene.ts`; `src/scenes/GameScene.ts` (só versus/online); `src/scenes/UIScene.ts` (só a faixa de espera); `src/scenes/LoadoutScene.ts`; `tests/e2e/online-lobby.cjs` |
| `mp-melhoria-oficina` | `src/maker/store.ts`, `src/maker/worlds.ts`, `src/maker/endless.ts` e os testes deles; `src/editor/sane.ts`, `src/test/sane.test.ts`; `src/editor/tools.ts` (só `decodeLevel`); `src/scenes/MakerScene.ts` |

## Versus (mp-melhoria-versus)

| ID | Origem | Grav. | Mudança | Arquivos | Aceite |
|---|---|---|---|---|---|
| V1 | R1, AC-12 | S1 | 2º DataChannel `ctrl` confiável e em ordem só para as mensagens `t` (`hello/start/again/bye/ping`); `game` continua sem retransmissão. Junto: `hello` aceito uma vez só, `ping` respondido no máximo 10/s, descartar `d.length > 4096` antes do `JSON.parse` | `peer.ts`, `match.ts`, `peer.test.ts`, `match.test.ts` | Teste: no `linkPair`, perder a 1ª mensagem do canal `game` não impede `start` nem `again`; um `hello` repetido não troca o nome; pacote de 5 KB é ignorado |
| V2 | R2 | S2 | Medir o atraso sem pico: descartar o 1º ping e os sem resposta (até 8 tentativas), usar a mediana e, como oscilação, `max(0, 2º pior − mediana)` | `match.ts`, `match.test.ts` | `match.test.ts`: amostras `[40,42,41,1000,43]` dão atraso 3 |
| V3 | R3, benchmark | S2 | `disconnected` não fecha: mostra "conexão instável… reconectando" por até 8 s; fecha só em `failed`, `closed` ou no fim da espera (`restartIce()` uma vez antes) | `peer.ts`, `peer.test.ts`, `GameScene.ts` (`startNet`) | `FakeRtc` que vai a `disconnected` e volta a `connected` não fecha; que fica 8 s, fecha |
| V4 | AC-01, AC-02, AC-03, AC-04 | S2 | Fim de partida justo: `end()` com `this.ended` não sai da cena (só some REVANCHE, aparece "o amigo saiu"); `peerGone('bye'\|'drop')`: `bye` no meio = "DESISTIU — vitória sua (W.O.)"; desync = "PARTIDA ANULADA — ninguém vence"; `onDesync` ignorado depois de `ended`; o convidado só aceita `start` em `lobby` ou depois de os dois pedirem revanche | `match.ts`, `GameScene.ts` (`startNet`/`end`), `match.test.ts` | Teste: `bye` depois da vitória mantém a tela de vitória; `start` no meio da partida é ignorado; e2e do online sem regressão |
| V5 | R4, AC-08 | S2 | Espera com saída: `visibilitychange` manda `{t:'away'}`/`{t:'back'}` pelo `ctrl`; com `waitingMs > 8000`, a faixa mostra "o amigo não responde — [ESPERAR] [ENCERRAR]"; aos 30 s encerra como `drop` | `session.ts`, `match.ts`, `UIScene.ts` (faixa), `session.test.ts` | Teste de unidade: `waitingMs` 9000 dispara o aviso; nada roda por quadro além de comparar um número |
| V6 | MPJ-01 | S2 | CANCELAR/VOLTAR cancelam mesmo: contador `attempt` por tentativa, `room.close()`, `match?.leave()`, soltar `busy`, `host()/tryJoin()` descartam resultado velho; `waitGuest` ganha `stop()` | `OnlineScene.ts`, `room.ts`, `room.test.ts`, `tests/e2e/online-lobby.cjs` | e2e: criar → cancelar → criar de novo (código novo); entrar no código cancelado → "Sala não encontrada" |
| V7 | VP-02, VP-04 | S2 | Versus mais justo, sem custo: Osso Teimoso vale no Versus uma vez por vida (800 ms, quem mata assim não ganha a vez); VENTANIA sopra contra quem tem a vez, 70 px/s (sorteio só sem líder) | `GameScene.ts` (eventos do versus e `stubborn`), `src/game/Fighter.ts` (só a flag `stubbornUsed`) | `online-determinism.cjs` com 0 diferenças; teste ou medida: com ventania a velocidade do líder cai e a do outro sobe |

## Oficina (mp-melhoria-oficina)

| ID | Origem | Grav. | Mudança | Arquivos | Aceite |
|---|---|---|---|---|---|
| O1 | OR-01 | S1 | Fase recusada não some: `read()` guarda os itens recusados crus e `write()` os regrava (ou vão para `skullshift.maker.quarentena.v1`); se o `JSON.parse` falhar, copiar para `skullshift.maker.v1.bak` e nunca gravar por cima. O mesmo para os mundos | `store.ts`, `worlds.ts`, `store.test.ts`, `worlds.test.ts` | Teste: lista com 1 fase válida + 1 inválida → `playedMaker(válida)` → a inválida continua no texto guardado; texto corrompido gera `.bak` |
| O2 | MPOA-01, MPOA-02, MPOA-03, OR-03b | S1 | Limites no saneamento: `seg` só inteiros, `0 ≤ tile ≤ 19`, `1 ≤ n ≤ 40`, `-2 ≤ h ≤ 9`; o mesmo `clamp` no 1º campo de `tup`/`named` e em `storyStart/versusStart/winds`; tetos por cenário (30 chão, 30 plataformas, 40 enfeites, 24 inimigos, 24 itens, 12 ganchos); textos `name` 40, `intro` 120, `winText` 80, placa 80; ids `^[a-z][a-z0-9_]{1,23}$`; `JSON.stringify(ed).length ≤ 96 KB` | `sane.ts`, `sane.test.ts` | Teste: `[0,1e9,0]`, `[0,20,1e9]`, `[-5e8,3]` saem; 75 mil inimigos viram 24; `'💀'.repeat(10000)` corta; **todas as `LEVELS` do jogo passam por `editableOf` sem perder nada** |
| O3 | OR-02, OR-03a/c, MOJ-04, MPOA-04 | S2 | Importar com honestidade: recusar com `>= MAKER_MAX` ("Oficina cheia… apague alguma"); código igual (mesma `sig`) abre a baixada existente; cota cheia → "Não deu para salvar neste navegador" + "Jogar sem guardar"; `theme/tiles` só de `MAKER_STYLES` (senão `campo`) | `store.ts`, `MakerScene.ts`, `store.test.ts` | Teste: 61ª importação recusada; mesmo código duas vezes = 1 baixada; `theme:'haunted'` vira `campo` |
| O4 | MOJ-03, OR-06 | S2 | Colar mais fácil: achar `SKS1-…` em qualquer ponto do texto e tirar espaços; três mensagens: "Não achei um código SKS1-", "O código parece cortado", "Código de uma versão mais nova do jogo" | `tools.ts` (`decodeLevel` devolve o motivo), `MakerScene.ts` | Teste: "Joga minha fase! SKS1-…" decodifica; código cortado dá a mensagem de cortado |
| O5 | OP-01, OR-12 | S2 | Prova honesta: só `id === 'maker'` com `props.share` entra como provada; o resto entra `cleared:false` com o selo "⚠ Sem prova" e fica fora do desafio sem fim | `store.ts`, `endless.ts`, `MakerScene.ts`, `endless.test.ts` | Teste: código do editor da campanha entra sem prova e não aparece no `endlessPool` |

## Backlog (plano de uma frase cada)

- **Link `#fase=SKS1-…` + COMPARTILHAR com `navigator.share`** (benchmark, S2, P): ler o `#` uma vez no boot, como o `?sala=`, e abrir "Jogar código" (rodada 2, porque toca o boot).
- **Indicador de ping na partida e aviso acima de 150 ms** (R5, MPJ-03): o lockstep já mede; mostrar no canto a cada 1 s.
- **Série melhor de 3 no online e placar entre revanches** (MPJ-07, benchmark): depende do V4 (fim justo) e do resultado confirmado (AC-06).
- **Resultado confirmado e resumo mais completo** (AC-05, AC-06): `Fighter.netState()` com ~10 números a mais a cada 30 quadros e uma mensagem `result` no fim.
- **Semente por compromisso e revelação** (AC-09) e **regras com hash no `hello`** (AC-10): duas mensagens a mais no começo.
- **Rollback** (R11) e **servidor TURN** (R9): grandes; ficam para quando houver jogadores fora da mesma rede.
- **Teste e2e com rede lenta e perda** (R7, MPJ-11): `linkPair` com 150/250 ms e 2% de perda; entra no `mp-verificador` da rodada 2.
- **Equilíbrio do Versus** (VP-01 CPU, VP-03, VP-05, VP-06, VP-07 a VP-11): rodada 2, depois de medir partidas (VP-12).
- **Oficina social** (MOJ-01 tradução do editor, MOJ-05/06/07, OP-02 a OP-11, OR-07/08/09/10/11, MPOA-05 a 10): rodada 2; o fantasma do autor no código é o maior valor.
