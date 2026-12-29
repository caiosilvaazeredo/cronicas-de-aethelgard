# mp-oficina-rede — rodada 3

Foco: transporte e integridade das fases compartilhadas (códigos SKS1, tamanho, carregamento, versões,
armazenamento) e a fase que cada aparelho carrega no online (Versus e coop v1.2).

Código: cópia de trabalho de 28/12 (commit `2664fed` + mudanças do coop v1.2 ainda não commitadas em
`coopLevels.ts`, `OnlineScene.ts`, `match.test.ts` e outros). As linhas citadas são dessa cópia. Capturas:
`validacao/multiplayer/rodada-3/capturas/telas/` (36 telas; a Oficina aparece vazia em `maker_*.jpg`, então
quase toda a evidência aqui é de código e de medição). Não mudei nada no jogo.

Medições:
- `npx vitest run src/maker src/editor src/net/coopnet.test.ts`: 14 arquivos, 156 testes, todos passam (13,8 s).
- `npx vitest run src/test/sane.test.ts src/net/coopnet.test.ts src/net/match.test.ts`: na primeira corrida 2 falhas
  e na segunda 1, sempre no bloco V5 de `match.test.ts`, que estourou o prazo de 25 s. Rodando só esse bloco
  (`-t V5`), passa em 485 ms (OR3-07).
- Script próprio com `vite-node`, fora do repositório (scratchpad), sobre `src/maker/store.ts` e
  `src/editor/tools.ts` reais: importar 60 fases de três tamanhos e medir a chave, a leitura e os cliques. A
  **CPU estava com carga 13,7 em 4 núcleos**, então os tempos absolutos saem inflados, mais ou menos 3×. O que
  vale é a proporção entre os tamanhos.

| 60 baixadas de… | JSON de uma fase | Código SKS1 | Chave `skullshift.maker.v1` | Ler a lista | Favoritar 1 | 20 `getMaker` (aba Mundos) |
|---|---|---|---|---|---|---|
| 12 cenários (cópia de `caravan`) | 1,7 K | 568 | 109 K | 6,8 ms | 23 ms | 118 ms |
| 20 cenários, densidade média (8 chãos, 6 inimigos, 10 enfeites ao acaso) | 7,0 K | **2 004** | 426 K | 17 ms | 53 ms | 345 ms |
| 40 cenários cheios até os tetos (`SCREEN_CAPS`) | 56 K | 14 264 | **3,39 M** | 152 ms | **690 ms** | **4,6 s** |

- As fases reais do jogo têm **114 letras de código por cenário** na mediana (p90 250). A maior em cenários é
  `t_skull`: 10 cenários e 624 letras.

## Estado do backlog anterior (conferido no código)

| Item | Estado |
|---|---|
| OR2-01 selo no código | **Feito**: `tools.ts:227-235`, `sealCheck` `:247`, e o teste das 600 trocas passa |
| OR2-02 fase diferente nos dois aparelhos | **(a) feito**: `levelSig` (`online.ts:47-51`), `sig` no `start`/`room`, `nope` (`match.ts:290-321`). **(b) mandar a fase pela sala: aberto** (OR3-06) |
| OR2-03 alturas de 0,25 | **Feito**: `sane.ts:29` (`hgt`). A varredura das 130 fases importa o `coopslot` (`sane.test.ts:12`) |
| OR2-04 coop com fase desconhecida sai calado | **Feito**: `mode:'unknown'` → `bye why:'version'` (`match.ts:282-287`) |
| OR2-05 tamanho | **(a) feito**: teste das 130 fases ≤ 1 200 (`tools.test.ts:197`). **(b) aviso no hub: aberto** (OR3-03) |
| OR2-06 orçamento de espaço | **Aberto** (OR3-02) |
| OR2-07 `level` do coop | **Feito**: `start(-1, …)` (`OnlineScene.ts:530`) |
| OR2-08 código de fase do coop | **Feito**: `MakerScene.ts:968-970` |
| OR2-09 selo da baixada / poda | **Feito** na identidade (`sealOf`, `shareKept`, `store.ts:416-426`). A prova da cópia podada continua aberta (OR3-04) |
| OR-04, OR-07 a OR-11, `SKW1-` (rodada 1) | OR-07 e OR-04 voltam medidos (OR3-01, OR3-04). OR-08 a OR-11 e o `SKW1-` não mudaram |

Resumo: S3 ×6 · S4 ×2.

---

### OR3-01 — A Oficina relê e saneia a lista inteira a cada consulta, e a aba Mundos faz isso até 20 vezes por desenho
- Lente: Desempenho / Game Feel (resposta ao toque)   Camada MDA: estética
- Gravidade: S3   Alcance: hub da Oficina (Mundos, Baixadas, favoritar, nota, morte e jogada na fase) com fases médias ou grandes   Custo estimado: P
- Custo de desempenho: por clique e por evento, proporcional ao tamanho da Oficina (hoje). Com a proposta, quase zero
- Evidência: `read()` (`src/maker/store.ts:104-130`) faz `getItem`, `JSON.parse` e `saneMaker` (que roda
  `saneEditable`) em **todas** as fases, e não guarda nada em memória. `getMaker` (`:209`), `makerCount` (`:156`),
  `makerHeld` (`:144`) e `putMaker` (`:214-217`) chamam `read()` cada um. `worlds()` (`src/scenes/MakerScene.ts:507`)
  passa `(u) => !!getMaker(u) || makerHeld(u)` para `readWorlds`, ou seja, uma leitura completa **por fase de
  mundo**: até 4 × 5 = 20 por chamada. Na medição acima, com carga alta: 345 ms com 60 fases médias e 4,6 s com
  60 cheias, só nessas 20 consultas. Favoritar (`setMakerFav`: `getMaker` + `putMaker`, ou seja, 2 leituras e
  1 gravação) levou 53 ms e 690 ms. É o OR-07 da rodada 1, que ainda está aberto, mas a aba Mundos multiplica o
  custo por 20.
- Por quê: um toque que trava a tela de 0,1 a 1,5 s (descontando a carga) faz o jogo parecer quebrado, e acontece
  justo com quem mais usa a Oficina, que guarda mais fases.
- Proposta: (1) cache em memória em `read()`: guardar o texto bruto e a lista saneada e, se o `getItem` devolver o
  mesmo texto, devolver a lista guardada (cópia rasa). `write()` atualiza o cache, e o evento `storage` de outra
  aba invalida. (2) `worlds()` monta um `Set` de uids com uma única `makerLevels()` mais os `held` e passa
  `(u) => set.has(u)`. Teste em `store.test.ts`: 20 `getMaker` com o cache fazem 1 `JSON.parse`, contado com um
  `getItem` espião. Dono sugerido: mp-melhoria-oficina (`store.ts`, `MakerScene.ts:507`)

### OR3-02 — Sem orçamento de espaço total: 60 fases grandes ocupam 3,4 M de letras na mesma origem dos saves (OR2-06 medido)
- Lente: Integridade de recurso / perda de progresso   Camada MDA: mecânica
- Gravidade: S3   Alcance: quem baixa muitas fases grandes, mais o save da campanha e o do coop (`skullshift.coop.v1`) na mesma cota   Custo estimado: P
- Custo de desempenho: nenhum (um `length` que já sai do `JSON.stringify` da gravação)
- Evidência: o teto continua sendo só de **quantidade** (`MAKER_MAX` 60, `store.ts:52`, `:443`) e de cada fase
  (`EDIT_MAX_CHARS` 96 K, `sane.ts:43`). Na medição, as 60 importações de 56 K foram **todas aceitas** e a chave
  ficou com 3 387 423 letras. Com fases perto do teto de 96 K, 60 × 96 K ≈ 5,8 M, mais que os ~5 M por origem. O
  coop v1.2 grava no fim de cada fase (V3), e quando o espaço falta o `coopsave` cai para a memória: o progresso
  do coop some ao recarregar e o aviso não diz que foi a Oficina que encheu o espaço. Cada gravação também
  reescreve a chave inteira (`write`, `store.ts:136`): 298 a 475 ms por importação no caso cheio.
- Por quê: o progresso do coop (o modo novo) não pode depender de quantas fases de estranhos alguém colou.
- Proposta: igual ao OR2-06. Um orçamento de 2 M letras para a chave da Oficina, conferido em `write()` com o
  texto que já é montado. Acima dele, `err:'full'` com o texto "Oficina cheia (espaço): apague alguma baixada". Teste: a
  importação que passaria de 2 M é recusada, e o `saveCoop` continua gravando. Dono sugerido: mp-melhoria-oficina (`store.ts`)

### OR3-03 — Uma fase feita à mão de ~20 cenários já passa das 2 000 letras do Discord, e o hub não mostra o tamanho
- Lente: Transporte / fricção de compartilhar (Nielsen 1, visibilidade)   Camada MDA: dinâmica
- Gravidade: S3 (no OR2-05 era S4; a medição de agora corrige aquela)   Alcance: compartilhar fases médias e grandes da Oficina por Discord, SMS e outros mensageiros com limite   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: o OR2-05 mediu cenários **repetidos** de `cave`, que comprimem bem (40 cenários → 1 236 letras).
  Com conteúdo variado, que é o que um criador faz, a conta muda: 20 cenários de densidade média → **2 004
  letras**, e o COPIAR ainda soma a frase `SHARE_TEXT` (`store.ts:57`, ~80 letras + o nome). Pelas fases reais
  (mediana de 114 letras por cenário), a faixa de 1 900 chega entre 15 e 20 cenários, e o teto da Oficina é 40.
  A janela de compartilhar (`MakerScene.ts:1082-1140`) mostra o código num `textarea` sem contagem nem aviso. O
  Discord recusa a mensagem ou oferece mandar como arquivo. O teste de orçamento (`tools.test.ts:197`) só cobre as
  fases do jogo.
- Por quê: o pilar "crie e compartilhe" falha na hora do envio, e o jogador não sabe por quê.
- Proposta: (a) embaixo do código, "N letras". Acima de 1 900 contando a frase, mostrar o aviso "Grande para o Discord: use
  Copiar só o código, mande pelo WhatsApp ou como arquivo" (OR2-05b). (b) Acrescentar ao `tools.test.ts` um
  orçamento de 20 cenários variados ≤ 2 400 e de 40 cheios ≤ 16 000, para perceber se o formato inchar.
  (c) Mais tarde: um dicionário de deflate com o JSON de uma fase típica (`CompressionStream` não aceita
  dicionário, então seria preciso uma lib; fica para quando houver um `SKS2-`). Dono sugerido: mp-melhoria-oficina (hub), mp-verificador (teste)

### OR3-04 — Código podado (de um jogo mais novo) entra como "vencida" e sem aviso (OR-04 ainda meio aberto)
- Lente: Integridade de dados / Nielsen 9   Camada MDA: dinâmica
- Gravidade: S3   Alcance: toda fase recebida de um jogo mais novo, com peça ou campo que este jogo não conhece; desafio sem fim   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: o OR2-09 passou a marcar `pruned` (`store.ts:417-420`) e a tirar a identidade (`shareKept`, `:423-426`),
  o que é bom. Só que `importMakerWhy` ainda grava `cleared: codeProven(id, sane)` (`store.ts:447`), e
  `codeProven` só olha `id === 'maker' && share` (`:383-385`). Uma fase podada (por exemplo, sem a porta ou o
  interruptor que a versão nova tem) entra como **provada**, vai para o sorteio do desafio sem fim e pode ser
  impossível ou trivial. Não há nenhum texto sobre `pruned` no hub (`MakerScene.ts`, sem ocorrências).
- Por quê: "provada" quer dizer "o autor venceu esta fase", e a fase podada não é a mesma que ele venceu.
- Proposta: `cleared: codeProven(id, sane) && !('pruned' in seal)`. No cartão e no aviso de importação, mostrar
  "⚠ Parte desta fase é de uma versão mais nova do jogo e ficou de fora. Atualize o jogo para jogá-la como o
  autor fez." Teste em `store.test.ts`: um código com uma peça desconhecida entra com `cleared:false` e `pruned`.
  Dono sugerido: mp-melhoria-oficina (`store.ts`, `MakerScene.ts`)

### OR3-05 — Edições guardadas não sabem de qual versão da fase vieram: no coop v1.2, um rascunho antigo cobre a fase nova sem aviso
- Lente: Compatibilidade entre versões   Camada MDA: mecânica
- Gravidade: S3   Alcance: as 4 fases do coop agora (o v1.2 mudou o desenho delas) e qualquer fase da história ou do Versus que mude no código; rascunhos e o arquivo publicado no GitHub   Custo estimado: P
- Custo de desempenho: nenhum (um hash por fase editada, no boot)
- Evidência: o v1.2 mexe no desenho das fases do coop. Na cópia de trabalho, `git diff src/game/coopLevels.ts`
  mostra, por exemplo, `segments: [[0, 4, 1], [16, 4, 1]]` → `[[0, 5, 1], [19, 1, 1]]` e `floats` com outra
  posição. `applyStoredEdits` (`src/editor/store.ts:70-81`) e `applyEdits` (`src/editor/model.ts:479-491`)
  aplicam `screens` inteiros por cima do código, sem saber sobre qual versão a edição foi feita (o rascunho é só
  `{[id]: Editable}`). Quem tem um rascunho do `coop_2` da v1.1 joga a v1.1 calado. No online, isso dá "A fase
  está diferente nos dois aparelhos" (o `levelSig` pega, e isso está certo), mas ninguém sabe que a causa é um
  rascunho velho. O mesmo vale para o arquivo publicado: uma edição publicada antes de a fase mudar no código
  continua valendo depois.
- Por quê: o level designer mexe no código e o jogo mostra a versão velha, e o jogador perde a sala sem ter feito
  nada.
- Proposta: ao salvar um rascunho (e ao publicar), guardar `base = sig(canon(pristineOf(id)))`. No boot, quando a
  `base` não bate com a fase do código, a edição **não** entra calada: fica guardada, e o editor mostra "Esta
  edição é de uma versão antiga da fase: ABRIR / DESCARTAR". Edição sem `base` (as antigas) entra como hoje. Teste
  em `store.test.ts`: um rascunho com `base` errada não muda `LEVELS`. Dono sugerido: mp-melhoria-oficina (`editor/store.ts`, `editor.ts`)

### OR3-06 — O aviso de fase diferente não diz qual aparelho tem a diferença e, no coop, pode não ter saída
- Lente: Nielsen 9 / meta "mensagem clara em toda falha"   Camada MDA: estética
- Gravidade: S3   Alcance: salas Versus e coop em que um dos dois tem rascunho, arquivo publicado diferente ou cache de PWA velho; fim de fase do coop (PRÓXIMA FASE)   Custo estimado: P (texto) / M (mandar a fase)
- Custo de desempenho: nenhum (texto) / por partida, ~1 KB (mandar a fase)
- Evidência: `LEVEL_MISMATCH` (`src/net/match.ts:38`) diz "foi mexida no editor ou o jogo não atualizou. Escolham
  outra fase." O mesmo texto aparece no fim do coop (`src/scenes/GameScene.ts:1070`), onde não há fase para
  escolher. No coop, a sala abre na primeira fase aberta do save de quem criou (`OnlineScene.ts:117-119`), e quem
  só tem o `coop_1` aberto não tem outra para escolher. Os dois aparelhos sabem se têm uma edição local daquela fase
  (`loadEdits()[id]`, `sharedEdits()[id]`), mas o `nope` (`match.ts:22`) não leva essa informação. O caminho
  que resolve de vez, mandar a fase pela sala (OR2-02b), continua aberto. As fases do coop medidas cabem em
  ≤ 1 200 letras (`tools.test.ts:197`), bem abaixo do `MAX_MSG` 4 096 (`match.ts:117`).
- Por quê: "atualizem" não resolve quando a causa é um rascunho, e o jogador fica sem saber o que fazer.
- Proposta: (a) agora: o `nope` ganha `edit?: true` quando quem recusa tem rascunho ou edição publicada da fase.
  Quem tem a edição vê "Você tem uma edição desta fase no editor: ⟲ Restaurar para jogar online" e o outro vê "A
  fase do amigo foi mexida no editor". No fim do coop, trocar "Escolham outra fase" por "MAPA (B/Esc)". Campo
  aditivo, que um peer antigo ignora. (b) Depois: no coop e no Versus, quem cria a sala manda a fase
  (`{t:'lvl', s:<SKS1>}`) pelo `ctrl`, e quem entra monta num slot como o `MAKER_SLOT`. A igualdade passa a ser
  construída, e não só conferida. Dono sugerido: mp-melhoria-versus (`match.ts`, `OnlineScene.ts`, `GameScene.ts:1070`)

### OR3-07 — O bloco V5 de `match.test.ts` falha com a CPU carregada (prazo de 25 s de relógio real)
- Lente: Confiabilidade da verificação   Camada MDA: —
- Gravidade: S4   Alcance: CI e rodadas com vários agentes ao mesmo tempo   Custo estimado: P
- Custo de desempenho: nenhum (só teste)
- Evidência: na corrida conjunta com `sane.test.ts` e `coopnet.test.ts`, "PRÓXIMA FASE na mesma sala (V5) >
  depois do chefe não há próxima…" deu `×` em 25 028 ms, com 2 falhas numa corrida e 1 na outra. Rodando só esse
  bloco, passa em 485 ms. O RELATORIO da rodada 2 já tinha subido o prazo para 25 s, e o problema voltou com mais
  carga.
- Por quê: um teste instável esconde uma regressão de verdade no V5.
- Proposta: `vi.useFakeTimers()` no bloco V5, ou um relógio injetado no `OnlineMatch` (o `performance.now()` do
  ping e os `setTimeout` do `done`), para não depender de tempo real. Dono sugerido: mp-verificador

### OR3-08 — A assinatura da fase online cobre o `def` inteiro, então texto e ordem de chaves também bloqueiam a partida
- Lente: Compatibilidade entre versões   Camada MDA: mecânica
- Gravidade: S4   Alcance: salas em que só um texto (placa, nome, música) difere, ou em que a mesma fase foi montada por caminhos diferentes   Custo estimado: P
- Custo de desempenho: por partida (um hash no começo)
- Evidência: `levelSig` (`src/net/online.ts:47-51`) faz `hashValues([JSON.stringify(def)])`. O `JSON.stringify`
  depende da ordem das chaves (o `applyEditable`, em `model.ts:453-460`, reatribui `screens`, `puzzle` e outros) e
  inclui o que não muda a simulação: nome, textos de placa, trilha. A Oficina já tem a regra certa, o
  `gameplayKey` (`src/maker/store.ts:243-249`, que ignora nome, descrição, etiquetas, share e música) e o `canon`
  (`:407-414`, chaves em ordem).
- Por quê: recusar uma partida por uma placa com outra frase é um falso alarme. E falso alarme ensina o jogador a
  ignorar o aviso.
- Proposta: assinar `canon(editableOf(def))` sem os campos de texto, com a mesma lista do `gameplayKey`. Teste em
  `coopnet.test.ts`: a mesma fase com uma placa diferente dá a mesma assinatura, e com um chão diferente dá outra.
  Dono sugerido: mp-melhoria-versus (`online.ts`)

---

## O que está bom

- O selo do SKS1 (O3/OR2-01) funciona e continua compatível: as 600 trocas de uma letra não abriram nenhuma fase
  errada, os códigos sem selo continuam abrindo e o selo cortado no meio ainda confere (`tools.ts:247-253`).
- A assinatura da fase no `start`/`room` (V6) acaba com a "PARTIDA ANULADA" no meio por causa de fase diferente.
  A sala continua aberta, e o coop assina pelo id (`levelSig` com `coopIndex`), sem depender da ordem do `LEVELS`.
- O coop com uma fase que o outro jogo não tem fecha com aviso de versão dos dois lados (`match.ts:282-287`), sem
  sair calado.
- As 130 fases (com as 4 do coop do v1.2 da cópia de trabalho) passam pelo saneamento sem perder nada e cabem em
  ≤ 1 200 letras, com testes que guardam as duas coisas.
- A bomba de descompressão é recusada com um teto de 1 MB em streaming (`tools.ts:204`, `:305`), sem travar.
- A cópia podada ou mudada não passa mais adiante a identidade do autor (`shareKept`).
- O código de fase do coop colado na Oficina recebe uma mensagem própria (`MakerScene.ts:968-970`).
