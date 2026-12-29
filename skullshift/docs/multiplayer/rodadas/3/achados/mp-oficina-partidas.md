# Rodada 3 — mp-oficina-partidas (jogar fases de outros + coop online pela sala)

Lentes: justiça da prova, curadoria sem servidor, desafio sem fim, fantasma/meta, mundos do criador e o coop online
pela mesma sala. Base: código de trabalho de 2026-12-28 (HEAD `2664fed` + coop v1.2 na árvore: `OnlineScene.ts`,
`devtools.ts`, `localstore.ts`, `match.test.ts`, `e2e-coop-online.cjs`). `src/maker/`, `MakerScene.ts`, `sane.ts`,
`goals.ts` e `tools.ts` **não mudaram** desde a rodada 2 (`git log` do `src/maker`: último commit `40ddceb`).
Capturas: `validacao/multiplayer/rodada-3/capturas/telas/` (36, código recente). Unitários da Oficina:
`npx vitest run src/maker` → 6 arquivos, 62/62 passaram (6,9 s). Não rodei e2e pesado (CPU carregada; o que
digo aqui está no código).

Conferido como **resolvido** (não repito): MOP2-01 (PRÓXIMA FASE na mesma sala, V5: `nextCoopLevel`,
`match.ts:70-74`), MOP2-02 (os dois salvam, V3: `coopSeatArgs` com `save: true`, `match.ts:80-82`; `coopMapData`
dá `justDone` aos dois, `:85-87`), MOP2-06 (sorteio explicado, O5: `endlessPoolInfo`, `endless.ts:52-71`,
`MakerScene.ts:343-395`), B5/B6 da sala (título "Ligado à sala do amigo", "Jogador N", setas fora da borda) e B4
(`startLocalMatch({ mode: 'coop' })`, `devtools.ts`). Continuam abertos e valem como estavam, sem repetir aqui:
OP-03 (recorde do sem fim por faixa), OP-07, OP-09, OP-10, OP-11 e MOP2-05 (Oficina no online, S4, rodada própria).

Escala S1–S4 e formato de `docs/qualidade/PLANO.md` §2–3, com **Custo de desempenho**.

## Achados

### MOP3-01 — A "prova de conclusão" é só um campo no código, e o sem fim cobra vida para sair de uma fase troll
- Lente: Justiça / Tolerância a erro (Nielsen)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: desafio sem fim e toda baixada "✓"   Custo estimado: P
- Custo de desempenho: nenhum (uma lista de uids no `localStorage`, lida ao montar o sorteio)
- Evidência: `store.ts:383-385`: `codeProven` = `id === 'maker' && !!ed.props?.share`. `goals.ts:115-123`:
  `saneShare` aceita qualquer `{o: 4–40 letras, r ≥ 1}`. `tools.ts:232-236`: o código é `JSON {id, ed}` comprimido
  com um selo FNV do próprio corpo, que qualquer um recalcula. Então uma fase impossível montada à mão (ou no editor
  da campanha, trocando o `id`) entra como "provada" e vai para o sorteio (`endless.ts:47`). Para sair dela,
  `endlessSkip` chama `endlessLose` (`endless.ts:126-131`) e a pausa diz "PASSAR FASE (−1 VIDA)" (`UIScene.ts:478`).
  Não há lista de fases tiradas do sorteio: a mesma fase volta a cada volta (`advance`, `endless.ts:103-112`).
- Por quê: a prova responde "dá para vencer?" só para quem joga honesto. A pergunta que importa no sem fim é outra:
  "uma fase ruim me tira o desafio?". Hoje, sim: 5 vidas e uma fase troll na volta = desafio perdido sem culpa do
  jogador (P2). O 100 Mario do SMM2 resolve com pulo grátis, não com prova mais forte. Uma prova forte de verdade
  (replay das entradas no código) é cara e pesa no tamanho, e não vale o custo sem servidor.
- Proposta: (a) pular é **de graça** depois de 3 mortes na mesma fase **ou** antes da 1ª morte, e custa 1 vida no
  meio (o rótulo muda para "PASSAR FASE (GRÁTIS)"). (b) "PASSAR E TIRAR DO SORTEIO" grava o uid em
  `skullshift.maker.endless.v1` (`hide: string[]`, até 60, saneado) e `endlessPool` filtra. O diálogo do sorteio
  ganha "· {n} tiradas" e "Devolver as tiradas". (c) No cartão, separar "✓ O autor venceu" (veio no código) de
  "✓ Você venceu" (`clears > 0`), para o jogador saber em qual "✓" confiar. Teste em `endless.test.ts`: pular com 3
  mortes não muda `lives`; uid em `hide` não sai no sorteio.
  Dono sugerido: `mp-melhoria-oficina` (`endless.ts`, `MakerScene.ts`) + dono do `UIScene.ts` (rótulo).
  A parte "prova forjável" fica para o `mp-oficina-anticheat` decidir; esta proposta só tira o dano.

### MOP3-02 — Vencer uma baixada "Sem prova" promete "já dá para compartilhar" e tira o aviso, mas o amigo recebe "Sem prova"
- Lente: Feedback honesto / Confiança   Camada MDA: dinâmica
- Gravidade: S3   Alcance: toda baixada "⚠ Sem prova" vencida e repassada   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `GameScene.ts:4615`: "Prova de conclusão feita: já dá para compartilhar!" vale para qualquer `r.first`,
  inclusive `from === 'code'`. `store.ts:307-309` põe `cleared = true`. Depois disso o aviso do diálogo de
  compartilhar some, porque ele depende de `!lv.cleared` (`MakerScene.ts:1091-1095`). Mas o `shareEd`
  (`store.ts:516-523`) repassa a baixada **sem** `props.share` (ela nunca teve), então quem recebe vê "⚠ Sem prova"
  (`store.ts:384`). É o MOP2-07 de novo, e o O4 (aviso no diálogo) não cobre o caso, porque o aviso some justo depois
  de vencer.
- Por quê: o jogo diz uma coisa e faz outra duas vezes seguidas (texto da vitória e diálogo sem aviso). Quem venceu
  é quem mais quer passar a fase adiante como "dá para vencer", e não fica sabendo que ela vai como "Sem prova".
- Proposta: para `from === 'code'`, a vitória diz "Você venceu! Agora ela entra no seu desafio sem fim." e o aviso do
  diálogo passa a usar `!codeProven(...)` do código guardado (ou `!lv.ed.props?.share`), não `lv.cleared`, com o
  texto "Você venceu, mas a prova é do autor: quem receber vai ver "Sem prova"". 2 textos novos (`retext.py`).
  Dono sugerido: `mp-melhoria-oficina` (`MakerScene.ts`) + dono do trecho Oficina do `GameScene` (1 linha).

### MOP3-03 — A nota só existe no cartão; o fim do sem fim mostra um número e esquece as fases
- Lente: Curadoria / Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Baixadas, sem fim   Custo estimado: M
- Custo de desempenho: nenhum
- Evidência: `MakerScene.ts:306-336` (`rating` só no cartão, desligado até jogar); `MakerScene.ts:404-415`
  (`endlessSummary`: só "Fases vencidas: N" e o recorde). `EndlessRun` (`endless.ts:22-31`) não guarda quais fases
  saíram nem como terminaram. Sem nota, a ordem "Nota" (`sortMakers`, `store.ts:484`), que é a única curadoria
  local, fica vazia. (MOP2-09, aberto.)
- Por quê: avaliar na saída é o padrão (curti/vaia do SMM2, coração do LBP). Depois de 12 fases sorteadas ninguém
  lembra qual foi a boa, e a fase troll do MOP3-01 não tem como ser marcada.
- Proposta: `EndlessRun.played: {uid, r: 'win'|'lose'|'skip'}[]` (até 60). O resumo lista as fases (nome, ✓/✖/⏭)
  com 💀💀💀 e ★ em cada linha, chamando `setMakerStars`/`setMakerFav` e um "tirar do sorteio" (o `hide` do
  MOP3-01). Nota 1 já sai do sorteio. Teste: `played` cresce 1 por fase e para em 60.
  Dono sugerido: `mp-melhoria-oficina` (`endless.ts`, `MakerScene.ts`).

### MOP3-04 — Primeira visita: Baixadas e Mundos vazios, e metade da Oficina não existe para quem joga sozinho
- Lente: Descoberta / Onboarding (PLAY)   Camada MDA: estética (Descoberta)
- Gravidade: S3   Alcance: todo jogador novo na Oficina   Custo estimado: P–M (fazer 4 fases boas)
- Custo de desempenho: nenhum (≈ 4–8 KB de códigos no pacote, lidos só ao clicar)
- Evidência: capturas `validacao/multiplayer/rodada-3/capturas/telas/maker_paisagem.jpg` e `maker_retrato.jpg`
  ("BAIXADAS (0)", "MUNDOS (0)", como na rodada 2). `MakerScene.ts:229`: "Peça um código a um amigo."
  `MakerScene.ts:217-224`: o botão "∞ DESAFIO SEM FIM (0/3)" aparece em cima da lista vazia. Sem fases de outros, o
  sem fim, a nota e a favorita nunca aparecem. (MOP2-10, aberto; a PRIORIDADES da rodada 2 o chama de "maior valor".)
- Por quê: SMM2 e LBP abrem com fases da casa para mostrar o que dá para fazer. Aqui, o jogador solo não vê nada do
  que esta lente avalia, e o "(0/3)" pede uma coisa que ele não sabe conseguir.
- Proposta: no estado vazio da aba Baixadas, "▶ Experimentar 4 fases da Lumia". Ele importa 4 `SKS1` feitos e
  vencidos pela equipe (`src/maker/house.ts`, lista de textos) pelo mesmo `importMakerWhy`, com selo "Da casa".
  Contam no `MAKER_MAX`, dá para apagar e já liberam o sem fim (3 de 4 bastam). Teste: o botão deixa
  `endlessPoolInfo().falta === 0`.   Dono sugerido: `mp-melhoria-oficina` (+ alguém faz as 4 fases no editor)

### MOP3-05 — Baixada sem meta nem crédito: nem tempo do autor, nem nome
- Lente: Desafio / Relação (PENS)   Camada MDA: estética (Desafio, Companheirismo)
- Gravidade: S3   Alcance: toda baixada   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `store.ts:535`: o `shareEd` põe só `share = {o, r}`. O fantasma só aparece depois do 1º recorde
  **próprio** (`GameScene.ts:4920-4933`, `makerGhost`) e não vai no código (`ghost.ts:1-5`). O cartão não mostra autor
  nem tempo de referência. (MOP2-11, aberto.)
- Por quê: a 1ª jogada de uma fase de amigo não tem alvo nem rosto. "Bati o tempo do Fulano" é o motivo mais barato
  para jogar de novo, e o crédito é a recompensa de quem cria.
- Proposta: `shareEd` grava `share.t = bestMs` (inteiro, teto de 30 min) e `share.a` = apelido (até 16 letras, por
  `cleanLine`, pedido uma vez no hub). `saneShare` limpa os dois. O cartão mostra "por Fulano · ⏱ 42,3 s" e a
  vitória "Você 39,8 s · Fulano 42,3 s". Um tempo forjado só cria um alvo impossível. Filtro de texto do apelido fica
  com o `mp-oficina-anticheat`.   Dono sugerido: `mp-melhoria-oficina` (`store.ts`, `goals.ts`, `MakerScene.ts`)

### MOP3-06 — Mundos aceitam fase "Sem prova" e travam no meio
- Lente: Justiça / Coerência   Camada MDA: dinâmica
- Gravidade: S3   Alcance: aba Mundos (e o futuro `SKW1-`)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `MakerScene.ts:685-695`: o seletor põe ＋ em toda fase (`${lv.name} — ${styleOf(lv)}`), sem selo ✓/⚠ e
  sem olhar `cleared`. `worlds.ts`: a fase seguinte só abre vencendo a da frente. (MOP2-12, aberto.)
- Por quê: se a fase 2 do mundo for impossível, as fases 3–5 ficam trancadas para sempre. Quando o `SKW1-` chegar,
  isso passa a atingir os amigos.
- Proposta: no seletor, ＋ desligado para `!lv.cleared`, com a dica "vença antes" e o selo na linha. Uma fase que
  perde a prova (editada) e já está num mundo ganha um aviso no cartão do mundo. A mesma regra vale depois para
  exportar `SKW1-`.   Dono sugerido: `mp-melhoria-oficina` (`MakerScene.ts`)

### MOP3-07 — Coop online: divergência anula a fase e manda os dois para o menu
- Lente: Justiça / Tolerância a erro (Nielsen)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: coop online (raro, mas caro no chefe)   Custo estimado: M
- Custo de desempenho: nenhum (só no aviso)
- Evidência: `GameScene.ts:4306`: `onDesync` → `end('PARTIDA ANULADA', …)` também no coop, e `end` sai em 2,8 s por
  `leaveOnline` (`GameScene.ts:4272-4278`), o que desfaz a sala que o V5 acabou de manter. O `restartMatch` com
  `hold()` já existe. (MOP2-04, aberto; a PRIORIDADES R2 deixou para "depois do V7 dizer quanto acontece", e o rastro
  do V7 já existe em `skullshift.desync`.)
- Por quê: no coop não há vencedor a proteger. Perder o Troll e ter de refazer a sala é castigo sem culpa.
- Proposta: no coop, a 1ª divergência mostra "OS JOGOS SE DESENCONTRARAM — recomeçando a fase" e os dois recomeçam
  pelo mesmo caminho da PRÓXIMA FASE (V5) com a **mesma** fase: o anfitrião manda `rematch(level atual)`. A 2ª na
  mesma fase vai para o menu como hoje. O mínimo, se não der: "a fase não conta; vocês continuam na sala" e voltar
  ao fim de fase do V5 (PRÓXIMA/MAPA) em vez do menu.   Dono sugerido: `mp-melhoria-versus` (`GameScene.startNet`)

### MOP3-08 — Coop online: os dois salvam, mas a sala só oferece as fases que o anfitrião liberou
- Lente: Competência / Autonomia (PENS)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: duplas em que o convidado está mais adiantado   Custo estimado: P
- Custo de desempenho: nenhum (até 4 ids no `hello`, uma vez)
- Evidência: `OnlineScene.ts:53-56` (`coopOpen` lê só `loadCoop()` do próprio aparelho) e `:118-120` (a fase
  inicial sai daí). Desde o V3 o convidado tem progresso próprio (`match.ts:80-82`), mas a sala não o usa.
  (MPJ2-07, aberto; a PRIORIDADES R2 diz "fica fácil depois do V3".)
- Por quê: quem já chegou ao chefe com outro amigo e entra na sala de alguém novo tem de começar do `coop_1`, ou
  trocar quem cria a sala. O V3 tirou a desigualdade do save; a sala ainda decide pelo detalhe técnico.
- Proposta: o `hello` do convidado leva `coopDone?: CoopLevelId[]` (saneado por `COOP_LEVEL_IDS`, até 4). O
  anfitrião escolhe entre as fases liberadas por **qualquer um** dos dois (união), e a linha da fase mostra
  "(liberada por {amigo})". Peer antigo sem o campo: como hoje. Teste em `match.test.ts`: lista estragada vira `[]`.
  Dono sugerido: `mp-melhoria-versus` (`match.ts`, `OnlineScene.ts`)

### MOP3-09 — Coop online: quem cria a sala é sempre Pico
- Lente: Autonomia (PENS)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: todo coop online   Custo estimado: P
- Custo de desempenho: nenhum (um booleano no `start`)
- Evidência: `online.ts:68`: `devices = m.seat === 0 ? [mine, other] : [other, mine]`, então o assento 0 (quem criou)
  é sempre o 1º personagem (Pico, lança curta) e o 1 é Bolota (arremesso em arco). (MOP2-03/MPP-05, aberto.)
- Por quê: os papéis são diferentes; fixá-los por "quem criou a sala" obriga a combinar fora do jogo quem cria.
- Proposta: linha "VOCÊ É: PICO / BOLOTA" na sala do anfitrião, mostrada ao convidado pelo `room`; o `start` leva
  `swap?: true` (booleano saneado) e a cena troca o mapa assento → base nos dois lados igualmente. Precisa de uma
  rodada do `online-determinism` em coop com `swap`.   Dono sugerido: `mp-melhoria-versus` + `coop-programador-jogo`

### MOP3-10 — Sobra do v1.2: `_seat` continua sem uso
- Lente: Manutenção   Camada MDA: —
- Gravidade: S4   Alcance: código   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `match.ts:80` (`coopSeatArgs(_seat, …)`) e `:85` (`coopMapData(_seat, …)`) ainda recebem o assento sem
  usá-lo (B10 da REVISAO-v1.1). Disseram que o v1.2 tratou disso, mas no código de trabalho ele está igual.
- Proposta: tirar o parâmetro (e o argumento em `online.ts:72`, `devtools.ts` e `GameScene`), ou deixar um
  comentário dizendo que ele fica para o `swap` do MOP3-09, que vai precisar dele.   Dono sugerido: `mp-melhoria-versus`

## O que está bom

- O sorteio do sem fim agora se explica (O5): "N baixadas · K ⚠ sem prova não entram · M fora do filtro · X no
  sorteio", com "Usar todas as baixadas" e "(2/3)" no botão (`MakerScene.ts:217-224`, `:343-395`). Isso fecha o
  MOP2-06 sem custo por quadro.
- A Oficina está estável: 62/62 unitários de `src/maker` e nenhuma mudança desde a rodada 2, então os achados acima
  são todos de produto, não de regressão.
- Coop online fechou o laço da dupla: os dois salvam e veem o final (V3), "PRÓXIMA FASE" na mesma sala com o atraso
  medido de novo (V5), fim de fase com `done` dos dois sem `setTimeout` (V4) e "VERSÕES DIFERENTES" com mensagem
  própria (`GameScene.ts:4289`). Sair depois de vencer não vira "o amigo saiu" (`coopPeerGone`, `:4281-4285`).
- A sala do convidado ficou clara (B5/B6): título "Ligado à sala do amigo" e "Jogador N" em vez de "Player 1".
- O `startLocalMatch({ mode: 'coop' })` com `save: false` permite medir o determinismo do coop sem mexer no save.
- Nenhuma proposta acima mexe na simulação, exceto o `swap` do MOP3-09 (só o mapa assento → base no `start`) e o
  recomeço do MOP3-07, que reaproveita o caminho do V5.
