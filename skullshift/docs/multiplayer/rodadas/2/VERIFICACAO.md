# Verificação — multiplayer, rodada 2 (mp-verificador)

Código verificado: commit **40ddceb** ("multiplayer rodada 2 (antes da verificação)"), servido congelado em
`http://localhost:5177`. Unidade e tipos rodados numa cópia limpa desse commit (`git worktree`), porque a árvore de
trabalho já tem mudanças da qualidade, rodada 3 (nela o `sane.test.ts` "130 fases" falha por causa do `coopLevels.ts`
novo; não é deste código).

**Resultado geral: APROVADO** (com 4 observações S3 nos testes, abaixo; nenhuma no código do jogo).

## O que rodou

| Teste | Resultado |
|---|---|
| `npx tsc --noEmit` | 0 erros |
| `npx vitest run` (suíte inteira) | 893/894. A 1 que falha varia entre rodadas e está no bloco V5 de `match.test.ts` (ver Obs. 1). Sozinho, `match.test.ts` passa 41/41 em 6 de 6 rodadas |
| `tests/e2e/online-determinism.cjs 45` (Versus, aba 2 com a CPU 4× mais lenta) | **PASSOU**: 2045/2041 quadros, 69 resumos comparados, **0 diferentes**, travadas/ritmo `{153,9}` `{3,107}` (na rodada 1 a nota era de ~97 travadas em 40 s, também da CPU) |
| `tests/e2e/online-lobby.cjs` | **PASSOU** (cancelar, código, ligação, partida, saída; 0 divergências). Ver Obs. 2 |
| `scripts/oficina/e2e-onda1.cjs` | 44/44 |
| `scripts/oficina/e2e-onda2.cjs` | 67/68: o item [5] espera um texto que o O5 trocou de propósito (Obs. 3). O jogo está certo |
| `scripts/oficina/e2e-onda3.cjs` | 83/83 |
| `scripts/oficina/e2e-onda4.cjs` | 49/49 |
| **novo** `scripts/multiplayer/e2e-coop-online.cjs` (coop online pela sala) | **PASSOU** sem atraso (17/17) e com rede lenta `150 ms ± 40 ms`, 2% de perda no canal `game` (17/17 em 5 de 8 rodadas; nas outras 3 a sala não chegou a ligar, Obs. 4) |

A 1ª rodada do e2e do coop e o 1º Versus rodaram com a máquina sobrecarregada por outras equipes (média de carga 14 em
4 núcleos, menu a ~5 quadros/s). Os números acima são os de depois, com a máquina livre.

### O e2e do coop online (MR2-02, MPJ2-11)

`node scripts/multiplayer/e2e-coop-online.cjs --base http://localhost:5177 [--secs 40]`, com `LAG/JIT/LOSS` no ambiente
(padrão 150/40/0.02; `LAG=0 LOSS=0` desliga). A rede lenta entra só no navegador do teste (`RTCDataChannel.prototype.send`:
atraso nos dois canais, ordem mantida no `ctrl`, perda só no `game`, que não tem reenvio). Passos e o que deu (rede lenta):

1. Sala: quem criou aperta C e escolhe COOP. A fase abre em `coop_2` (a 1ª não vencida). O convidado digita o código e vê
   `COOP · FASE 2 · O Vau da Maré / PADRÃO · 8 vidas da dupla` antes do COMEÇAR. **OK**
2. COMEÇAR: os dois em `coop_2`, assentos 0/1, 4 caixotes, atraso 10. Robôs de teclado por 40 s: 863/864 quadros, 29
   resumos comparados, **0 diferentes**. Os caixotes (o chão em que se pisa) foram amostrados a cada 30 quadros: 28 amostras,
   **0 diferentes**, 23 alturas diferentes (estão se mexendo). **OK**
3. Queda e recomeço: no mesmo quadro do lockstep nas duas abas, a dupla fica com 1 vida e os dois caem (injeção do teste,
   igual nos dois lados). A fase recomeça nos dois com a mesma sessão (`hold`); depois disso, 51 resumos e **0 diferentes**,
   mesmas vidas (8) e cenário 0 nos dois. **OK**
4. Fim de `coop_2`: no mesmo quadro o diretor recebe `win()`; daí em diante é o caminho normal do jogo. Os dois veem
   "PRÓXIMA FASE ▶" e "MAPA"; ninguém vê "O AMIGO SAIU"; **as duas abas gravaram `coop_2`** no save do coop. As abas dividem o
   `localStorage`, então a prova é o `setItem` feito por cada uma. **OK**
5. PRÓXIMA (Enter): o convidado vê "esperando Player 1…"; os dois começam `coop_3` **na mesma `OnlineMatch`**, com o atraso
   medido de novo. **OK**
6. `coop_3` (águas-vivas e maré) com robôs: 444/438 quadros, **0 diferentes**. Fim, as duas abas gravam `coop_3`, MAPA (Esc)
   leva os dois ao mapa do coop (`stage: 'map'`) e a sala se desfaz (`currentOnline()` nulo). `skullshift.desync` vazio. **OK**

Sem atraso: coop_2 com 1168 quadros e 39 resumos, depois do recomeço 65 resumos, coop_3 com 24, **0 diferentes** em tudo.

Não coberto: `coop_1` e `coop_boss` online (o e2e passa por `coop_2` → `coop_3`), e o final depois do chefe. O
`startLocalMatch({ mode: 'coop' })` sugerido nas PRIORIDADES não existe (`src/net/devtools.ts` só faz Versus); criar esse
modo é mexer no código, então o e2e foi pela sala de verdade.

## Por item

| Item | Veredito | Conferido |
|---|---|---|
| V1 | **APROVADO** | `grep Math.random/sin/cos/Easing src/game/sea.ts` só acha `:243,:347,:363,:381`, todas comentadas "só visual". Caixote `phase: k` e `triBob(f + 23*k)` (`sea.ts:328-336`); águas-vivas `dsin` (`:427-429`); maré `easeInOut` (`:270,:275`); voador `(indexOf * 0.73) % 2` (`GameScene.ts:3820`). `detmath.test.ts` com 64 valores exatos guardados. `sea-det.test.ts`: 600 quadros, mesmo topo de caixote. No e2e, os caixotes saem iguais nos dois. Por quadro só sobra `triBob` (inteiros), mais barato que o `Math.sin` de antes |
| V2 | **APROVADO** | `sea.netValues()` (`sea.ts:312`) e `puzzle.netValues()` (`puzzle.ts:317`) entram no `misc` do `netState` (`GameScene.ts:4318`) só quando o sistema existe, a cada 30 quadros. Testes em `sea-det.test.ts:121-149`; Versus com 0 diferenças |
| V3 | **APROVADO** | `coopSeatArgs` dá `save: true` aos dois (`match.ts:80-82`); `coopMapData` dá `justDone` aos dois (`:85-87`). Teste `coopnet.test.ts:267`; e2e: as duas abas gravam |
| V4 | **APROVADO** | `done`/`onPeerDone` pelo `ctrl` e espera de 15 s (`GameScene.ts:1060-1064`); o `setTimeout(2600)` do online saiu (fora do online fica o `delayedCall`, `:1003`). `coopPeerGone` (`session.ts:73`). Testes `match.test.ts` (V4) e `coopnet.test.ts:284,309`; no e2e ninguém viu "O AMIGO SAIU" |
| V5 | **APROVADO** | `rematch(next)`/`maybeRematch` com nova medida (`match.ts:452-471`); o texto do fim é desenhado no `GameScene` (`:1013-1086`). e2e: `coop_3` na mesma `OnlineMatch`. Obs. 1 trata dos testes que falham às vezes |
| V6 | **APROVADO** | `levelSig` (`online.ts:45-50`), `mismatch` e o aviso; `unknown` → `bye` de versão. 6 testes em `match.test.ts` (V6) e `coopnet.test.ts:201`. Um hash por partida |
| V7 | **APROVADO** | `traceDesyncs` + `desyncRelay` (`GameScene.ts`, no `startNet`); `lockstep.ts:36` `SUM_KEEP = 600` e `prune` (`:189-197`), chamado no `compare` a cada 30 quadros. Testes `session.test.ts:78,104` |
| O1 | **APROVADO** | `sane-abuse.test.ts` (7 casos); `sane.test.ts:12` importa o `coopslot` e `:25-26` cobre as 130 fases sem mudar nada (no commit 40ddceb) |
| O2 | **APROVADO** | `cleanLine` (`goals.ts:76`) usado em `sane.ts:147,237,258` e `store.ts:60`; teste `sane.test.ts:193` |
| O3 | **APROVADO** | Selo FNV; `tools.test.ts:155` (600 trocas, nenhuma aceita diferente) e `:184` (código antigo abre); orçamento de 1 200 letras em `tools.test.ts:197` (OR2-05a) |
| O4 | **APROVADO** | 📋 COLAR com `readText` só se existir (`MakerScene.ts:936-938`), `.mk-modal *{box-sizing}` (`:47`), aviso de "sem prova" no compartilhar (`:1090-1094`); `store.test.ts:422`. e2e das ondas 3 e 4 passam |
| O5 | **APROVADO** | Com 0 baixadas a aba mostra "(0/3)" e o diálogo diz "0 baixadas · 0 fases no sorteio / Faltam 3 fases com prova." com COMEÇAR desligado (conferido no 5177). `endless.test.ts:39` |

## Observações (S3, não bloqueiam; donos sugeridos)

1. **Testes do V5 que falham às vezes** (`src/net/match.test.ts:476` e `:492`, qualidade). Na suíte inteira, em paralelo,
   um dos dois às vezes passa do prazo. `until` (`:39`) espera 10 s, mas `measure(5)` (`match.ts:360-374`) pode levar até
   8 s (8 pings de 1 s). Sozinho passa 6 de 6. Sugestão: injetar o prazo do ping no teste ou aumentar o `until` desses dois.
2. **`tests/e2e/online-lobby.cjs:72`**: o `ArrowRight` comentado como "troca a fase" agora troca o **modo** para COOP (a linha
   em foco é "modo"), então o teste da sala roda uma partida coop (fase 128) e não Versus. Passa, mas não testa mais o
   que diz. Trocar por `ArrowDown` + `ArrowRight` (ou testar os dois modos).
3. **`scripts/oficina/e2e-onda2.cjs:372`**: espera "Baixe pelo menos 3 fases", que o O5 substituiu por "Faltam N fases com
   prova." Atualizar a expectativa (dono: `mp-melhoria-oficina`). Sobre o texto: com 0 baixadas, "Faltam 3 fases **com
   prova**" diz menos que "baixe 3 fases"; vale rever na rodada 3.
4. **Ligação da sala com rede lenta**: em 3 de 8 rodadas do e2e com 150 ± 40 ms, quem criou não viu "ping" em 60 s (o
   convidado já tinha digitado o código). Sem atraso, 0 de 4. Não deu para separar se é o teste (o código é digitado logo
   depois do `E`) ou a sala (`hello`/medida com atraso). O `fail` do script agora imprime a tela das duas abas, para a
   próxima vez. Dono sugerido: `mp-melhoria-versus` (repetir com `LOG=1`).

Também visto, sem pedir mudança: `coopscene.ts` (arquivo proibido nesta rodada) ganhou só um comentário na flag `save`
(`:189`). `coopSeatArgs`/`coopMapData` ficaram com o parâmetro `_seat` sem uso (`match.ts:80,85`).
