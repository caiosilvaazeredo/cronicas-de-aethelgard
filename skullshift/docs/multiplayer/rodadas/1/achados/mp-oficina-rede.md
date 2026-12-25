# mp-oficina-rede — rodada 1

Foco: transporte e integridade das fases compartilhadas (códigos SKS1, tamanho, carregamento, versões,
armazenamento). Sem rodar o jogo; leitura de código + `npx vitest run src/maker src/editor`
(13 arquivos, 133 testes, todos passam, 3,6 s; o teste mais lento é a bomba de compressão, 1,4 s).

Resumo: S1 ×1 · S2 ×4 · S3 ×5 · S4 ×2.

---

### OR-01 — Fase guardada que o saneamento novo recusa some para sempre na próxima gravação
- Lente: Confiança / Perda de progresso   Camada MDA: dinâmica
- Gravidade: S1   Alcance: todas as fases da Oficina (Minhas e Baixadas), a cada atualização do jogo   Custo estimado: P
- Custo de desempenho: nenhum (só na leitura/gravação, que já existem)
- Evidência: `src/maker/store.ts:60-68` — `read()` faz `v.map(saneMaker).filter(...)` e, se o `JSON.parse`
  falhar, devolve `[]`; `putMaker` (`store.ts:130-134`) grava `read()` filtrado. Ou seja: se uma versão nova do
  jogo deixar `saneEditable` mais rígido (`src/editor/sane.ts:102-105`, `:73`, `:76` recusam a fase inteira), ou
  se o texto guardado corromper, a primeira jogada/morte/favorita (`diedMaker`, `playedMaker`, `setMakerFav`)
  regrava a lista **sem** a fase — sem aviso. O mesmo vale para os mundos (`src/maker/worlds.ts:52`, `exists`
  tira a fase do mundo e recua `won`). Nenhum teste cobre "fase antiga recusada continua guardada".
- Por quê: GDD — progresso do jogador é sagrado; uma fase autoral de horas some por causa de um patch.
- Proposta: em `read()`, separar o que falhou no saneamento e **regravar intacto** (cru) em `write()`
  (ex.: manter `raw[]` dos itens recusados e concatenar na gravação), ou mover para
  `skullshift.maker.quarentena.v1`; se o `JSON.parse` falhar, copiar o texto para `skullshift.maker.v1.bak`
  antes de qualquer gravação e nunca gravar por cima de um texto que não deu para ler. Teste: lista com 1 fase
  válida + 1 inválida → `playedMaker(valida)` → a inválida continua no texto guardado.
  Dono sugerido: mp-melhoria-oficina (`store.ts`)

### OR-02 — Armazenamento cheio na importação aparece como "Código inválido"
- Lente: Heurística de Nielsen 9 (ajudar a reconhecer e recuperar erros)   Camada MDA: estética
- Gravidade: S2   Alcance: "Jogar código" (hub)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `src/scenes/MakerScene.ts:912-917` — `const lv = got && chk ? importMaker(got.ed) : null;
  if (!lv) note.textContent = tr('Código inválido. Confira se copiou tudo.')`. `importMaker` devolve null
  também quando `putMaker` falha por cota (`src/maker/store.ts:302`). O jogador recebe o código de novo do
  amigo, tenta de novo, e falha igual.
- Por quê: o erro manda o jogador corrigir a coisa errada; quebra a confiança no compartilhamento.
- Proposta: distinguir os três casos: `!got` → "Código inválido…"; `got && !chk` → "Código de fase com
  defeito"; `importMaker` null com `got && chk` → reaproveitar o texto que já existe
  "Não deu para salvar neste navegador (armazenamento cheio ou bloqueado)." + botão "Jogar sem guardar"
  (montar o slot com `got.ed` sem `putMaker`). Dono sugerido: mp-melhoria-oficina (`MakerScene.ts`)

### OR-03 — Limite de 60 fases só vale para criar; importar não tem teto
- Lente: Integridade de recurso / Cota   Camada MDA: mecânica
- Gravidade: S2   Alcance: Baixadas, e o save do jogo inteiro (mesma origem, mesma cota)   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `MAKER_MAX` só é conferido em `createDialog` (`src/scenes/MakerScene.ts:761`); `importMaker`
  (`src/maker/store.ts:295-303`) e `putMaker` não conferem. Código sem `share` (fases antigas, ou o mesmo
  código colado duas vezes) entra sempre como fase nova (`importCheck` → `new`, `store.ts:391`), criando
  duplicatas. Cada fase pode ter até `MAX_CODE_BYTES` = 1 MB descomprimido (`src/editor/tools.ts:203`) e o
  saneamento não limita `props.name/intro/winText` (`src/editor/sane.ts:56-65, 155`). O `localStorage`
  (~5 MB por origem) é dividido com o save da campanha, a bolsa, os mundos, o fantasma (até 8000 letras × 60).
  Encher a Oficina pode fazer o **save da campanha** falhar.
- Por quê: o modo criação não pode pôr em risco o progresso do modo principal.
- Proposta: (a) `importMaker` recusa com `makerLevels().length >= MAKER_MAX` e o hub mostra o mesmo
  "Oficina cheia… apague alguma"; (b) teto por fase no saneamento: `JSON.stringify(ed).length <= 96 KB`
  (as fases do jogo têm < 30 KB) e textos de props cortados (nome 40, intro/winText 280); (c) importar um código
  idêntico (mesma assinatura `sig` do `ed`) a uma baixada existente abre a baixada em vez de duplicar.
  Dono sugerido: mp-melhoria-oficina (`store.ts`, `sane.ts`)

### OR-04 — Código de versão mais nova do jogo perde peças em silêncio e ainda assim entra como "vencida"; repassada, ela contamina a identidade
- Lente: Compatibilidade entre versões   Camada MDA: dinâmica
- Gravidade: S2   Alcance: todo código trocado entre jogadores com versões diferentes (jogo web com cache)   Custo estimado: M
- Custo de desempenho: nenhum (contagem só ao importar)
- Evidência: o payload é só `{ id, ed }` (`src/editor/tools.ts:228`), sem versão de formato nem do jogo.
  `saneEditable` descarta chaves de topo desconhecidas (`sane.ts:106-171` só copia as conhecidas) e itens de
  lista com formato novo; o jogo pula inimigo desconhecido (`src/scenes/GameScene.ts:500-501`); `tiles`/`theme`
  não são conferidos contra lista conhecida (`sane.ts:56-65`). Mesmo assim `importMaker` marca `cleared: true`
  (`store.ts:301`) — a fase pode ficar impossível (ex.: meta "derrotar N" com inimigo que sumiu; ponte de
  gatilho novo). Pior: `shareEd` de baixada repassa o `ed` já podado com o **mesmo** `share {o,r}`
  (`store.ts:366`); quem recebe essa cópia e depois a original vê `same` (`store.ts:398`) e nunca recebe as peças.
- Por quê: "prova de conclusão" promete que dá para vencer; aqui a promessa é falsa sem aviso.
- Proposta: `encodeLevel` grava `{ v: 1, g: <versão do jogo>, id, ed }`; `decodeLevel` devolve também
  `dropped` (quantas peças/chaves o saneamento tirou: comparar contagens antes/depois) e `newer` (`v` maior
  que o conhecido). O hub avisa "Esta fase foi feita numa versão mais nova do jogo; N peças não aparecem.
  Atualize a página (Ctrl+F5)". Com `dropped > 0`, a baixada entra com `cleared: false` e **sem** `share`
  (ou com marca `pruned`), para não repassar cópia podada como se fosse a mesma versão. Tests em
  `src/editor/tools.test.ts`. Dono sugerido: mp-melhoria-oficina (`tools.ts`, `store.ts`, `MakerScene.ts`)

### OR-05 — Tamanho do código nunca é medido; risco alto em Discord (2000 letras) e mensagens curtas
- Lente: Transporte / Fricção de compartilhar   Camada MDA: dinâmica
- Gravidade: S2   Alcance: compartilhar qualquer fase média ou grande   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: nenhum teste em `src/editor/tools.test.ts:119-139` nem nos e2e (`scripts/oficina/e2e-onda*.cjs`)
  mede o comprimento do SKS1 de uma fase real; o único número é "bomba < 200 000 letras". O editor mostra
  `code.length` (`src/editor/editor.ts:2337`), o hub não (`src/scenes/MakerScene.ts:993-1003`). Estimativa por
  leitura: JSON de fase de 10–40 cenários = 8–30 KB → deflate ~4–6× → base64 ×1,33 ≈ 2 000–10 000 letras.
  Discord corta em 2 000 (4 000 com Nitro); SMS/Twitter muito menos; WhatsApp aceita (65 k).
- Por quê: o amigo recebe a fase quebrada em duas mensagens e o código "não funciona".
- Proposta: (a) teste que gera fases de 3, 10, 20 e 40 cenários cheios e registra o comprimento, com orçamento
  (ex.: 10 cenários ≤ 3 000 letras); (b) o hub mostra "N letras" e, acima de 1 900, avisa "Grande para
  Discord: envie como arquivo .txt" com botão "Baixar .txt" (Blob, sem servidor) — e "Jogar código" aceita
  soltar/abrir o .txt; (c) ganho barato de tamanho: chaves curtas não existem para trocar, mas `JSON.stringify`
  de números já é compacto; testar `deflate` com dicionário (`CompressionStream` não aceita) → deixar para depois.
  Dono sugerido: mp-melhoria-oficina (`MakerScene.ts`), verificador (teste de tamanho)

### OR-06 — Código truncado, com lixo ou de outro tipo dá sempre a mesma mensagem
- Lente: Nielsen 9 / PLAY (feedback)   Camada MDA: estética
- Gravidade: S3   Alcance: "Jogar código"   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `decodeLevel` (`src/editor/tools.ts:233-243`) devolve só `null` para: sem prefixo `SKS1-`,
  base64 com caractere estranho (ex.: "…" que o celular insere ao cortar), deflate truncado, bomba
  (> 1 MB), JSON sem `screens`. O hub sempre diz "Código inválido. Confira se copiou tudo." (`MakerScene.ts:915`).
  Espaços e quebras de linha são aceitos (o `atob` ignora espaço ASCII), mas espaço não ASCII (NBSP, zero-width)
  quebra. O prefixo só é aceito no começo (`c.startsWith`) — colar "olha minha fase: SKS1-…" falha.
- Por quê: o jogador não sabe se o amigo mandou errado ou se ele copiou pela metade.
- Proposta: `decodeLevel` devolve `{ ok:false, why:'prefix'|'cut'|'big'|'format' }` (variante nova, a antiga
  fica para o editor); achar `SKS1-` em qualquer ponto do texto (`/SKS1-[A-Za-z0-9_-]+/`) e remover `\s`,
  `\u00a0`, `\u200b-\u200d`, `\ufeff` antes do base64. Mensagens: "Parece cortado: faltou o fim do código";
  "Grande demais"; "Não é um código de fase". Dono sugerido: mp-melhoria-oficina (`tools.ts`, `MakerScene.ts`)

### OR-07 — Cada morte/jogada relê, saneia e regrava a Oficina inteira
- Lente: Game Feel / Desempenho   Camada MDA: mecânica
- Gravidade: S3   Alcance: toda partida da Oficina com muitas fases guardadas   Custo estimado: M
- Custo de desempenho: por evento (morte, jogada, vitória) — hoje O(tamanho total da Oficina)
- Evidência: `diedMaker` (`src/maker/store.ts:249-257`) → `getMaker` (`read()`: `JSON.parse` + `saneMaker`
  → `saneEditable` de **todas** as fases) → `putMaker` (`read()` de novo + `JSON.stringify` da lista toda +
  `setItem`). Com 60 fases grandes (MBs), são dois parse+saneamento completos e uma escrita síncrona de MBs no
  quadro da morte — risco de engasgo de 10–50 ms justamente no momento de reação/renascer.
- Por quê: o pilar de controle firme / "morrer e tentar de novo rápido" sofre com travada na morte.
- Proposta: cache em memória da lista saneada (invalidado no evento `storage` de outra aba); `diedMaker`
  acumula na sessão da partida e grava uma vez no fim (vitória, sair, desafio), como já é feito com o rastro.
  Dono sugerido: mp-melhoria-oficina (`store.ts`, `GameScene.ts` só a chamada)

### OR-08 — Duas abas abertas sobrescrevem a Oficina uma da outra
- Lente: Integridade de dados   Camada MDA: dinâmica
- Gravidade: S3   Alcance: quem testa no editor numa aba e joga na outra   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: o hub e o editor guardam objetos `MakerLevel` já lidos (ex.: `share(lv)` em
  `MakerScene.ts:974-1040`, `this.render()` com a lista); `putMaker` regrava a lista inteira a partir da leitura
  do momento, mas `editMaker`/`setMakerInfo` mutam `lv` vindo de `getMaker` — ok — porém a tela de outra aba
  continua mostrando a lista velha e, ao importar/compartilhar nela, os dados mostrados divergem. Não há ouvinte
  de `storage` em `src/maker/` (`grep "addEventListener('storage'"` vazio).
- Por quê: versão e código curto mostrados podem não ser os gravados.
- Proposta: `window.addEventListener('storage', e => e.key === MAKER_KEY && this.render())` no hub
  (e invalidar o cache do OR-07). Dono sugerido: mp-melhoria-oficina (`MakerScene.ts`)

### OR-09 — Identidade `share.o` forjável substitui a baixada de outra pessoa
- Lente: STRIDE (Spoofing) — integridade de versão   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Baixadas com `share`   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `saneShare` aceita qualquer `o` `^[a-z0-9]{4,40}$` e `r` até 99999 (`src/editor/goals.ts:93-101`);
  `importCheck` só compara `o` e `r` (`src/maker/store.ts:395-398`). Quem souber o uid de uma fase famosa (ele
  vai no próprio código) faz um código com o mesmo `o` e `r: 99999`: todo mundo que colar recebe "Versão nova"
  e, ao aceitar, perde a original (o `SHARE_REV_MAX` também trava o autor real: ele nunca passa de 99999).
  (Cruzar com `mp-oficina-anticheat`.)
- Por quê: atualização deveria vir só do autor.
- Proposta barata sem servidor: o diálogo "Versão nova" mostra o salto (`r 3 → 99999`) e, se o salto for > 50
  ou o nome mudou, avisa "Versão muito diferente; pode não ser do mesmo autor" e oferece "GUARDAR COMO OUTRA"
  (importar com `share` removido) além de SUBSTITUIR. Manter a versão anterior por um dia como "desfazer".
  Dono sugerido: mp-melhoria-oficina (`MakerScene.ts`, `store.ts`)

### OR-10 — Código curto não viaja: risco de o jogador mandá-lo ao amigo
- Lente: Nielsen 2 (correspondência com o mundo real) / Benchmark SMM2   Camada MDA: estética
- Gravidade: S3   Alcance: diálogo Compartilhar   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `src/maker/shortcode.ts:1-12` (apelido local); no diálogo o código curto aparece **grande**
  (`mk-big`, `MakerScene.ts:1003-1011`) e o longo numa caixa de texto comum — a hierarquia visual convida a
  mandar o curto, que no Super Mario Maker 2 (mesmo formato XXX-XXX-XXX) funciona em qualquer console. O aviso
  vem depois, em letra pequena (`:1016-1018`).
- Por quê: frustração certa na primeira troca entre amigos.
- Proposta: inverter a hierarquia: o botão principal é "⎘ COPIAR CÓDIGO PARA O AMIGO" (longo); o curto vai
  para uma linha menor "Apelido neste navegador: KXP-4M2-9QA". Sem custo de rede. Dono sugerido: mp-melhoria-oficina

### OR-11 — Copiar falha em silêncio (ou diz "Copiado" sem ter copiado)
- Lente: Feedback / PLAY   Camada MDA: estética
- Gravidade: S4   Alcance: compartilhar no hub e no editor   Custo estimado: P
- Custo de desempenho: nenhum
- Evidência: `MakerScene.ts:1014` e `:1035` — `navigator.clipboard?.writeText(...).then(...)`: sem
  `navigator.clipboard` (página aberta por IP da rede local em http, contexto não seguro) o encadeamento opcional
  pula tudo, inclusive o `execCommand('copy')` de reserva; o curto nem tem reserva. No editor,
  `src/editor/editor.ts:2333-2337` diz "Copiado (N letras)" antes de saber se copiou.
- Proposta: função única `copyText(ta)`: tenta `navigator.clipboard`, senão `ta.select(); document.execCommand('copy')`,
  e só então mostra "✓ COPIADO" ou "Selecione e use Ctrl+C". Dono sugerido: mp-melhoria-oficina

### OR-12 — Mundos e o desafio não podem ser compartilhados; código de fase da campanha entra na Oficina
- Lente: Benchmark (SMM2 "Super Worlds", LBP "playlists")   Camada MDA: dinâmica
- Gravidade: S4   Alcance: Mundos, "Jogar código"   Custo estimado: M
- Custo de desempenho: nenhum
- Evidência: `src/maker/worlds.ts:4` ("fica só aqui… sem código"). `decodeLevel` não confere `id`
  (`tools.ts:239`) e o hub não olha `got.id` (`MakerScene.ts:907-913`): um SKS1 do editor da campanha
  (`encodeLevel(this.def.id, ed)`, `editor.ts:2580`) vira baixada "vencida".
- Proposta: (a) `id !== 'maker'` → aviso "Este é um código do editor da campanha; jogue pelo editor" (ou
  importar com `cleared:false`); (b) depois: código de mundo `SKW1-` = lista de até 5 `ed` num só payload
  comprimido (repetição entre fases comprime bem), com o mesmo saneamento e o teto do OR-03.
  Dono sugerido: mp-melhoria-oficina

---

## O que está bom

- Bomba de compressão contida: `pipe` para em `MAX_CODE_BYTES` = 1 MB e cancela o leitor
  (`src/editor/tools.ts:205-224`), com teste (`tools.test.ts:130-139`, passa em 1,4 s).
- Todo caminho de entrada passa por `saneEditable` (importar, substituir, ler do armazenamento), com regra clara
  "item ruim sai, estrutura essencial ruim recusa" (`src/editor/sane.ts:1-8`); `storyStart` fora da fase volta ao
  começo; inimigo desconhecido é pulado em vez de derrubar a cena (`GameScene.ts:500-501`).
- base64 url-safe sem `=` (cola bem em URL e chat); `deflate-raw` nativo do navegador, sem biblioteca nem custo
  por quadro; espaços e quebras de linha no meio do código são tolerados pelo `atob`.
- Versão da fase (`share {o,r}`) bem pensada: a versão só sobe quando a fase muda (`sig`, `store.ts:363-378`),
  substituir mantém uid, nota, favorita, jogadas; código antigo sem `share` continua entrando.
- Fantasma, nota e favorita ficam fora do SKS1 (código menor e sem dados pessoais).
- Gravações tratam cota cheia sem exceção (`write()` devolve false) e o fantasma é o primeiro a sair
  (`clearMaker`, `store.ts:233-237`).
- 133 testes de `src/maker` + `src/editor` passando em 3,6 s.
