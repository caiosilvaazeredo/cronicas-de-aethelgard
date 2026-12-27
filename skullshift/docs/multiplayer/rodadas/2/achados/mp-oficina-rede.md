# mp-oficina-rede — rodada 2

Foco: transporte e integridade das fases compartilhadas (códigos SKS1, tamanho, carregamento, versões,
armazenamento) e, como novidade, o **coop online pela mesma sala** (`docs/coop/ARQUITETURA.md` §6) visto por essa
lente: a fase que cada aparelho carrega é a mesma?

Código: commit `7212a3c`. O coop online está sendo implementado agora, então as linhas de `src/net/match.ts`,
`src/net/online.ts` e `src/scenes/OnlineScene.ts` citadas nos achados de coop são da **cópia de trabalho** de
27/12, que muda enquanto escrevo. No commit, as mesmas coisas estão em `match.ts:43` (`saneMode`), `:55`
(`MAX_MSG`), `:238` (`start`), `online.ts:46` (saída calada) e `OnlineScene.ts:353` (texto de versão). Rodei `npx vitest run src/maker src/editor` (13 arquivos, 143 testes, todos passam, 2,0 s).
Também rodei uma medição própria com o vitest, fora do repositório, sobre as `LEVELS` reais, com as fases do coop
incluídas pelo `coopslot`: tamanho do código de cada fase, 600 trocas de uma letra, cortes de 1 a 60 letras e o
pior caso permitido pelos tetos do O2. Não mudei nada no jogo.

Não repito o que a rodada 1 resolveu (O1 a O5). Do backlog, continuam abertos sem novidade OR-04 (versão do jogo no
código e aviso de peças cortadas, o MPOA-02), OR-07 a OR-11 (cache, abas, `share` forjável, código curto, copiar)
e o código de mundo `SKW1-`. Aqui só aparecem quando um achado novo muda o desenho deles.

Resumo: S2 ×3 · S3 ×4 · S4 ×2.

---

### OR2-01 — O SKS1 não tem soma de verificação: 1 em 12 códigos com uma letra trocada abre uma fase diferente sem aviso
- Lente: Integridade de dados / Nielsen 5 (prevenção de erro)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: todo código que passa por teclado de celular, ditado, foto/OCR ou cópia à mão   Custo estimado: P
- Custo de desempenho: nenhum (só ao gerar e ao colar; +8 letras no código)
- Evidência: `src/editor/tools.ts:227-230` usa `deflate-raw`, que não traz soma de verificação. O zlib (`deflate`)
  traz Adler-32 e o gzip traz CRC-32. `decodeBody` (`tools.ts:260-276`) só confere se o JSON abre e se `screens` é
  lista. Medição na fase `caravan` (código de 545 letras): de 600 trocas de **uma** letra ao acaso,
  552 foram recusadas, **48 (8 %) abriram e passaram no `saneEditable` com a fase diferente** e 0 voltaram iguais.
  Os cortes no fim (1 a 60 letras) foram todos recusados (60/60), ou seja, o `why:'cut'` funciona. Agravante: a
  cópia estragada leva o mesmo `share {o,r}` da boa. Se ela chegar primeiro, a certa colada depois dá `same`
  (`src/maker/store.ts:500-517`) e nunca substitui a estragada.
- Por quê: a fase "do amigo" fica impossível ou diferente sem ninguém saber. A prova de conclusão (`codeProven`)
  continua valendo para uma fase que o autor nunca venceu.
- Proposta: pôr no fim um selo compatível com versões antigas: `SKS1-<corpo>.<fnv32 do corpo em base36>`
  (FNV-1a já existe, `store.ts:460`). O `strict` e o `loose` de `decodeLevelWhy` (`tools.ts:253-254`) param no
  `.`, então um jogo antigo lê o código como hoje. Um jogo novo confere o selo: sem selo, aceita como hoje; com
  selo que não bate, devolve `why:'typo'` ("Uma letra do código mudou no caminho. Peça para copiar de novo").
  Outra opção é um `SKS2-` com `deflate` (+6 bytes medidos: 405 → 411), mas o jogo antigo diria "versão mais nova".
  Teste em `tools.test.ts`: 600 trocas de uma letra resultam em 0 fases diferentes aceitas.
  Dono sugerido: mp-melhoria-oficina (`tools.ts`, `MakerScene.ts` para a mensagem)

### OR2-02 — Online (Versus e, no plano, Coop): a sala manda só o índice ou o id da fase; o conteúdo pode ser diferente nos dois aparelhos
- Lente: Determinismo / compatibilidade de versões   Camada MDA: dinâmica
- Gravidade: S2   Alcance: toda partida online em que um dos dois já editou a fase no ✎ EDITOR do menu, ou em que só um leu o arquivo publicado no GitHub   Custo estimado: P (verificação) / M (mandar a fase)
- Custo de desempenho: por partida (uma assinatura de ~1 KB no começo); nada por quadro
- Evidência: as fases do jogo recebem três camadas no boot: o arquivo da versão, o publicado no GitHub e os
  rascunhos deste navegador (`src/editor/store.ts:71-81`, `src/main.ts:47`). O publicado é buscado com
  prazo de 2,5 s e, sem internet, vale a última cópia guardada (`store.ts:88-96`, `main.ts:124`). Na prática,
  basta um dos dois ter um rascunho, ou só um ter conseguido baixar o arquivo do GitHub, para a mesma fase ficar
  diferente nos dois aparelhos. O `start` leva só `level` (índice) e, no coop, o id
  (`src/net/match.ts:268`, `src/net/online.ts:50-51`). O `GAME_BUILD` compara o build e não o conteúdo. O
  `ARQUITETURA.md` §4 diz "o índice bate", e bate, mas a fase por trás dele pode ser outra. O editor mostra as
  fases do coop (`src/editor/editor.ts:1081-1082`, só esconde `maker` e `dungeon_room`; ARQUITETURA §9 diz que
  isso é de propósito), e o rascunho do `coop_boss` é aplicado no boot (veja o OR2-03). A diferença só aparece no
  meio da partida, como divergência do resumo (`GameScene.ts:4215-4224`), e termina em "PARTIDA ANULADA".
- Por quê: a meta "mensagem clara em toda falha de conexão" vale aqui também. O jogador não fez nada errado
  online e perde a partida por algo que dava para conferir antes de começar.
- Proposta: (a) agora: `start` ganha `lv?: string` = FNV de `JSON.stringify(editableOf(LEVELS[i]))`, calculado
  uma vez na sala. Quem entra compara antes de carregar e, se não bater, mostra "A fase está diferente no seu jogo
  (edição do editor ou versão das fases). Atualizem a página" e volta para a sala sem anular nada. O campo é
  aditivo e um peer antigo o ignora. (b) Para o coop v1.1 e para "coop nas fases da Oficina" (fora de escopo em
  `GDD-COOP.md:82`): quem cria manda o corpo SKS1 da fase pelo canal `ctrl`, em ordem e confiável. Pelas medidas,
  as fases do Versus têm de 356 a 785 letras e as do coop de 553 a 1 099, tudo abaixo do `MAX_MSG` de 4 096
  (`match.ts:74`). Quem entra monta a fase num slot como o `MAKER_SLOT`, e a igualdade fica garantida sem
  depender de rascunho. Uma fase da Oficina no pior caso tem 10 923 letras (OR2-05), então nesse caso é preciso
  mandar em partes (`{t:'lvl', i, n, s}`) ou recusar acima de 4 KB.
  Dono sugerido: mp-melhoria-versus (`match.ts`, `online.ts`), com `coop-programador-jogo` no ramo do coop

### OR2-03 — O saneamento do O2 (só alturas inteiras) recusa inteiras as fases `coop_1`, `coop_2` e `coop_3` e tira chão e plataformas do `coop_boss`
- Lente: Compatibilidade entre versões / regressão de contrato   Camada MDA: mecânica
- Gravidade: S2   Alcance: toda edição das fases do coop (rascunho, arquivo publicado, código SKS1) e o online coop junto com o OR2-02   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: o `int()` de `src/editor/sane.ts:21` exige `Number.isInteger`. O `seg` (`:63-67`) e o `spot` (`:47`)
  passam por ele, e os presentes do quebra-cabeça são obrigatórios: um presente inválido faz a fase inteira ser
  recusada (`sane.ts:109-111`). As fases do coop usam meias alturas e até quartos: presentes `[0,5,4.5]`,
  `[2,12,5.75]`, interruptor `[2,15,3.5]` (`src/game/coopLevels.ts:91`, `:97`, `:182`), chão `[8,12,3.5]` (`:61`)
  e plataformas `[4,3,3.5]` (`:46`, `:82`, `:240`). Medição com `editableOf`, nas 130 fases do `LEVELS` com o
  coop incluído: `saneEditable` devolve **null** para `coop_1`, `coop_2` e `coop_3`. No `coop_boss`, a plataforma
  `[8,4,3.5]` some. As outras 126 fases passam sem perder nada. O teste do O2 ("todas as LEVELS passam") não
  importa o `coopslot`, então não vê as fases do coop (`src/test/sane.test.ts:10-17`). O que isso causa:
  `applyEdits` (`src/editor/model.ts:484`) **ignora sem aviso** qualquer rascunho ou edição publicada dessas três
  fases. Na mesma sessão o level designer vê a edição funcionar e, ao recarregar, ela some. Com o `coop_boss` a
  edição entra, mas sem as plataformas de meia altura, o que muda a fase só naquele aparelho (e isso cai no OR2-02).
- Por quê: o pedido do O2 era barrar `1e9`, não meias alturas legítimas. A fase vem do próprio jogo e precisa
  sair do saneamento como entrou.
- Proposta: altura `h` finita, múltipla de 0,25, entre -2 e 9 (`Number.isFinite(h) && Number.isInteger(h * 4)`),
  só para alturas. Tile e comprimento continuam inteiros. A intenção do MPOA-01 se mantém. No `sane.test.ts`,
  importar `../game/coopslot` antes de varrer as `LEVELS`, e a condição de aceite passa a ser "130 de 130, sem perder
  nenhuma folha". Dono sugerido: mp-melhoria-oficina (`sane.ts`, `sane.test.ts`)

### OR2-04 — Coop online: quem entra com um jogo que não tem a fase pedida sai da sala calado
- Lente: Nielsen 9 / meta "mensagem clara em toda falha"   Camada MDA: estética
- Gravidade: S3   Alcance: salas coop entre versões diferentes (PWA com cache, `GAME_BUILD` `'dev'` nos testes) e qualquer fase nova do coop no futuro (`coop_4`)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `saneMode` (`src/net/match.ts:43-49`) transforma um coop com fase desconhecida em `{}`, e o jogo
  trata como Versus. Em seguida, `online.ts:50` vê que `m.level` (o índice do coop no aparelho de quem criou a
  sala) não está em `versusLevels()` e chama `leaveOnline`, que vai direto ao menu, sem texto nenhum. Quem criou a
  sala só vê "o amigo saiu". O `ARQUITETURA.md` §6.1 diz que "peer antigo ignora o campo → cai no versus".
  Na verdade, ele sai, porque o índice do coop nunca é uma fase do Versus. Ainda bem que não joga, mas fica sem
  explicação.
- Proposta: em vez de sair em silêncio, `bindOnline` manda `{t:'bye', why:'level'}` pelo `ctrl` e abre a
  `OnlineScene` com o texto que já existe em `OnlineScene.ts:515` ("Vocês estão com versões diferentes do jogo.
  Atualizem os dois."). Quem criou a sala, ao receber o `why`, mostra o mesmo texto. No ARQUITETURA, corrigir a
  frase para "cai fora com aviso de versão". Teste em `coopnet.test.ts`: um `start` coop com `level:'coop_9'` faz
  sair com `why:'level'`. Dono sugerido: mp-melhoria-versus (`online.ts`, `match.ts`), com `coop-programador-jogo`

### OR2-05 — Tamanho do código medido: o OR-05 exagerou; o risco de passar do Discord fica só nas fases enormes
- Lente: Transporte / fricção de compartilhar   Camada MDA: dinâmica
- Gravidade: S4 (o OR-05 da rodada 1 era S2)   Alcance: compartilhar fases muito grandes; mundo `SKW1-`; Oficina online no futuro   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência (medição com `encodeLevel` real):

  | Conjunto | Letras do SKS1 |
  |---|---|
  | 130 fases do jogo (história, Versus, coop) | mín. 281 · mediana 540 · p90 676 · máx. 1 099 (`coop_1`) |
  | 50 fases do Versus | 356 a 785 |
  | Oficina realista: cenários de `cave` repetidos com variação, 10 / 20 / 30 / 40 | 845 / 1 025 / 1 193 / 1 236 |
  | Pior caso permitido pelos tetos do O2: 40 cenários cheios ao acaso, 82 191 letras de JSON (< 96 KB) | **10 923** |

  A compressão rende cerca de 1,55× sobre o JSON nas fases reais, que são curtas. Em fases repetitivas rende bem
  mais. Uma fase feita à mão cabe folgada no limite de 2 000 do Discord. Só passa dele a fase gigante e sem
  repetição, ou o `SKW1-` com 5 fases dessas.
- Proposta: (a) teste com orçamento em `tools.test.ts`: fases do jogo ≤ 1 200, 40 cenários realistas ≤ 1 500,
  pior caso ≤ 12 000 (para perceber se o formato inchar); (b) o hub mostra "N letras" e, só acima de 1 900, avisa
  "Grande para o Discord: mande pelo WhatsApp ou como arquivo"; (c) no `SKW1-`, juntar as 5 fases num único
  deflate, porque a repetição entre elas comprime, e ficar com o mesmo teto de 96 KB para o conjunto.
  Dono sugerido: mp-verificador (teste), mp-melhoria-oficina (hub)

### OR2-06 — 60 fases do tamanho máximo não cabem na cota da origem; a Oficina disputa espaço com os saves da campanha e do coop
- Lente: Integridade de recurso / perda de progresso   Camada MDA: mecânica
- Gravidade: S3   Alcance: quem baixa muitas fases grandes (ou códigos feitos para encher); save do coop (chave nova `skullshift.coop.v1`)   Custo estimado: P
- Custo de desempenho: nenhum (um `length` ao gravar)
- Evidência: o O3 limita a **quantidade** de fases (`MAKER_MAX` 60, `src/maker/store.ts:45`, `:404`). O O2
  limita cada fase a 96 KB (`sane.ts:38`, `:213`). Não existe limite para o **total**. Pela medição, uma fase
  no pior caso tem 82 KB de JSON e o fantasma ocupa até 8 000 letras. 60 × ~90 K ≈ 5,4 milhões de letras, mais do
  que os ~5 M que o `localStorage` dá por origem (a mesma da campanha, dos mundos, das edições e agora do coop).
  O `coopsave` cai para a memória e avisa (`src/game/coopsave.ts:54-64`, `storageFailed`). A Oficina diz "não deu
  para salvar" (O3). Mesmo assim, o progresso do coop do dono da sala (ARQUITETURA §5) se perde ao recarregar, e o
  aviso não diz que foi a Oficina que encheu o espaço.
- Proposta: um orçamento de letras para a chave `skullshift.maker.v1` (por exemplo 2 M), conferido em
  `importMakerWhy`/`putMaker` com o `JSON.stringify` que já é feito na gravação. Acima dele, `err:'full'` com
  "Oficina cheia (espaço): apague alguma baixada". O fantasma é o primeiro a sair, como hoje. Teste: 25
  importações do pior caso → a 25ª é recusada e o save do coop continua gravando.
  Dono sugerido: mp-melhoria-oficina (`store.ts`)

### OR2-07 — A fase do coop só entra pelo id na sala, mas o `start` não confere a ordem de `COOP_LEVEL_IDS`
- Lente: Compatibilidade entre versões   Camada MDA: mecânica
- Gravidade: S4   Alcance: futuras versões que reordenem ou acrescentem fases do coop   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: o coop já resolve o índice local pelo id (`online.ts:51`, `coopIndex`), e isso está bom. Mas o
  `start` ainda leva o `level` numérico do coop (`OnlineScene.ts:523`, `coopIndex(this.coopLevel)`), que não serve
  para nada no coop e engana quem lê o registro (o `mp-verificador` compara resumos por índice). Também
  `COOP_START` depende da ordem de importação dos módulos (`src/game/coopslot.ts:40-46`): ela é estável num mesmo
  build, mas basta um `import` novo antes do `coopslot` para mudar o índice.
- Proposta: no coop, mandar `level: -1` e documentar que vale o `coop.level`. O `bindOnline` já usa o id. Somado
  ao `lv` do OR2-02, o par (id, assinatura) identifica a fase sem depender de índice. Dono sugerido: `coop-programador-jogo`

### OR2-08 — Código SKS1 de uma fase do coop (feito no editor) é recusado na Oficina com a mensagem errada
- Lente: Nielsen 9   Camada MDA: estética
- Gravidade: S3   Alcance: level designer e jogadores que testam as fases do coop pelo editor   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: o editor gera `encodeLevel(this.def.id, ed)` para qualquer fase da lista, as do coop inclusive
  (`src/editor/editor.ts:2580-2589`, "Copiado (N letras)"). Com o OR2-03, colar esse código em "Jogar código"
  chega a `saneEditable` → null (`src/scenes/MakerScene.ts:959`). A mensagem não fala do coop. Mesmo depois de
  corrigido o OR2-03, a fase entraria "sem prova" (O5) como fase de um jogador, sem Pico/Bolota e sem as regras da
  dupla.
- Proposta: corrigir o OR2-03. Em `decodeLevelWhy`/no hub, `id` em `COOP_LEVEL_IDS` → "Este é um código de fase do
  coop: abra pelo editor" (mesmo caminho do OR-12a para fases da campanha). Dono sugerido: mp-melhoria-oficina

### OR2-09 — Fase com a assinatura errada contamina a identidade compartilhada (soma do OR2-01 e do OR-04)
- Lente: STRIDE (Tampering) sem má intenção: corrupção no transporte   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Baixadas com `share`   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: o `shareEd` de uma baixada repassa o `ed` guardado com o mesmo `share {o,r}` (`store.ts:476-479`).
  Uma cópia que chegou estragada (OR2-01) ou podada (OR-04) segue adiante como se fosse a versão `r` do autor. Para
  quem recebe, `importCheck` responde `same`/`older` e a fase certa nunca entra.
- Proposta: guardar na baixada, ao importar, o selo do OR2-01 (`seal`) que veio no código. Ao repassar, só manter o
  `share` se o `ed` reproduzir o mesmo selo. Senão, repassar sem `share`, e a cópia entra como fase nova, sem
  contaminar ninguém. Dono sugerido: mp-melhoria-oficina (`store.ts`)

---

## O que está bom

- Corte de código detectado sempre: 60/60 cortes de 1 a 60 letras recusados com `why:'cut'`. O `decodeLevelWhy`
  acha `SKS1-` no meio do texto e junta pedaços quebrados por mensageiro (NBSP, largura zero, BOM), como pedia o OR-06.
- O O2 fez o que prometia nas fases da história e do Versus: 126 de 126 passam pelo `saneEditable` sem perder
  nenhuma folha. Os tetos seguram o pior caso em 82 KB de JSON (< 96 KB) e 10,9 K letras de código.
- Os códigos reais são pequenos: mediana de 540 letras. Qualquer fase do jogo cabe numa mensagem do Discord e num
  pacote `ctrl` (< 4 096). Isso abre o caminho barato do OR2-02(b), mandar a fase junto na sala.
- O coop online nasceu com a fase **pelo id** e não pelo índice (`online.ts:47-51`), com `saneMode` exigindo fase e
  dificuldade válidas, e os campos novos do `start` são aditivos. Esse desenho é o certo.
- O1 (fase recusada fica guardada, `.bak` do texto ilegível), O3 (teto de 60 na importação, código repetido abre a
  existente) e O5 (prova só da Oficina) estão no código e cobertos pelos 143 testes de `src/maker` + `src/editor`.
- O `coopsave` tem reserva em memória e aviso de espaço (`storageFailed`), no mesmo padrão do `progress.ts`.
