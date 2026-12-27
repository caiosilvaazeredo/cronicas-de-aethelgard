# Rodada 2: mp-oficina-anticheat (anti-trapaça e abuso na Oficina, e o desenho do coop online)

Código: commit `7212a3c` (congelado). Nesta rodada não repito o que a rodada 1 já fechou (O2 limites de `seg`/tetos/
textos, O4 COLAR com motivo, O5 selo "Sem prova"). Também não repito o que está no backlog e fica como estava
(botão COLAR, código de mundo SKW1-, aviso de corte do MPOA-02). Onde o backlog toca a minha lente, dou só a
**regra de segurança** que a peça precisa ter quando for feita (MPOA2-08 e MPOA2-09).

Evidência de teste:
- `npx vitest run src/maker src/editor src/test/sane.test.ts`: 14 arquivos e 164 testes, todos passando (fuzz de
  5000 edições em 4,3 s).
- Sonda própria (`saneEditable` e `codeProven` empacotados com esbuild e rodados no node, fora do projeto), saída
  literal:
  ```
  gates [[0,10,0,1000000000,"g"]] trees [[0,3,0,10000000]] crabs [[0,4,0,1000000000]] foo 1000000000
  60 gates kept 60 json 1666
  lever ms -1000000000000000 door.to len 5000
  backdrop [{"k":"cloud","x":1e+300,"y":-1e+300,"f":0.5,"s":1000000000,"v":-1000000000}]
  enemies [[3,"skull"],[4,"villager"]]
  proven forged true
  name {"name":"a\n\n\nb","intro":"‮xxxxxxxxxx"}
  ```
- Não colei os códigos-bomba no jogo em http://localhost:5174: o MPOA2-01 travaria a aba de quem testa. A cadeia está
  conferida no código: `importMaker` → `saneEditable` → `officeStyle` (não mexe em `puzzle`) → `mountMaker` →
  `applyEditable` (`model.ts:455-457` copia `puzzle`) → `GameScene.ts:585` (`if (def.puzzle)` no modo história,
  que é o modo da Oficina).

Modelo de ameaça desta rodada: o código SKS1 continua sendo a única entrada da Oficina. O O2 fechou os números da
**primeira camada** (chão, peças, textos), mas os campos da **segunda camada** (4º campo em diante das tuplas do
quebra-cabeça, objetos da casa assombrada, fundo) ainda passam sem limite. A novidade é o coop online. Ele está
bem guardado contra mensagem forjada (`saneMode`), mas parte de uma premissa falsa: a de que "o mesmo build dá a
mesma fase".

---

### MPOA2-01: Portão do quebra-cabeça com altura gigante trava a aba (S1)
- Lente: Robustez / Confiança   Camada MDA: mecânica
- Gravidade: S1   Alcance: toda fase baixada (qualquer código com `puzzle`)   Custo: P   Custo de desempenho: nenhum (só no import)
- Evidência: `src/editor/sane.ts:41,47` (`tup(v,3)`/`spot` só conferem os **3 primeiros** números; o resto só precisa
  ser primitivo) e `sane.ts:112-113` (listas do quebra-cabeça: `spot` e até 60 itens). Em `src/game/puzzle.ts:181-187`,
  `for (const [sc, t, h, height, id] of def.gates)` → `for (let k = 0; k < height; k++) s.add.image(...)`. A sonda mostra
  que `[0,10,0,1e9,"g"]` passa (e que 60 portões assim passam juntos, em 1,6 KB de JSON: o teto de 96 KB não ajuda).
  O mesmo buraco existe em `trees[3]` (`len` vira `setScale`, `puzzle.ts:210-212`), `crabs[3]` (`range`), `ladders[3]`
  (`toH`, `puzzle.ts:140-144`), `blocks[3]` (cor que vira textura `block_${color}`) e `plates[3]`. Só o portão faz laço;
  os outros dão sprite gigante ou textura que não existe.
- Por quê: meta do PLANO "0 código SKS1 que trava". É o mesmo defeito do MPOA-01, só que um nível mais fundo.
- Proposta: em `puzzle()`, um esquema por lista em vez de `spot` genérico: `gates` = `[s,t,h, altura 1–9, id ID_RE]`,
  `ladders` = `[s,t,h, toH −2–9]`, `trees` = `[s,t,h, len 1–8]`, `crabs` = `[s,t,h, range 1–20]`,
  `blocks` = `[s,t,h, cor ∈ cores do jogo]`, `plates` = `[s,t,h, id ID_RE]`. O item fora do esquema sai. Regra geral
  barata para o resto: todo número depois do 3º tem de ser inteiro entre −2 e 40. Teste no `sane.test.ts`: portão
  `1e9` sai; **todas as `LEVELS` (inclusive as do coop, ver MPOA2-11) passam sem perder nada**.   Dono: melhoria-oficina

### MPOA2-02: Online usa o índice da fase, mas o conteúdo pode ser diferente nos dois aparelhos (S2)
- Lente: Justiça / Confiança (versus e coop online)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: toda partida online de quem já mexeu no editor ou ficou sem internet no boot   Custo: P   Custo de desempenho: por partida (um hash)
- Evidência: o `start` leva só `level` (índice) ou o id do coop (`src/net/online.ts:51`). A ARQUITETURA §4 e §6 diz
  que "como os dois rodam o mesmo build, o índice bate". Isso vale para o índice, mas não para o conteúdo. As fases
  em `LEVELS` são reescritas no boot por três camadas (`src/editor/store.ts:6-11,70-81`, `main.ts:47`):
  (1) `leveledits.json`; (2) as edições do GitHub, buscadas **depois** de o jogo abrir e só se houver rede
  (`main.ts:124`, `store.ts:88-96`), então um aparelho tem e o outro não; (3) os **rascunhos** deste navegador.
  O "EDITOR DE FASES" está no menu (`MenuScene.ts:27`) e lista **todas** as `LEVELS` (`editor.ts:1081`), inclusive as
  do versus e as do coop (`coopslot.ts` as empurra antes de `applyStoredEdits`, pela ordem dos imports em `main.ts:5`).
  O resumo do lockstep conta os inimigos (`GameScene.ts:4219`). Com um inimigo a mais num aparelho, o 1º resumo
  diverge e a partida termina "ANULADA", sem dizer por quê, **toda vez** naquela fase. Abuso: quem quer melar a
  partida só precisa de um rascunho (não ganha nada, mas o amigo também não joga).
- Proposta: ao criar o `start`, o anfitrião manda `sig = hashValues([JSON.stringify(LEVELS[level])])` (a função já
  existe em `net/hash.ts`). Quem entra compara com o seu antes de `begin`. Se for diferente, os dois veem "A fase
  está diferente nos dois aparelhos (foi mexida no editor ou o jogo não atualizou). Escolham outra fase." e a sala
  continua aberta. O mesmo `sig` pode ir no `room` (pré-visualização), para avisar antes do COMEÇAR. Campo opcional:
  peer antigo ignora. Teste no `match.test.ts`: `sig` diferente não chama `onStart`.   Dono: melhoria-versus (pedido
  junto ao `coop-programador-jogo`, porque o `start` do coop é dele)

### MPOA2-03: Coop online e Oficina: deixar escrito que a fase da Oficina nunca vai pelo índice (S3, desenho)
- Lente: Confiança / Robustez   Camada MDA: dinâmica
- Gravidade: S3 (preventivo)   Alcance: futuro "jogar a fase do amigo em dupla"   Custo: P (só documento agora)   Custo de desempenho: nenhum
- Evidência: hoje está fechado. `MAKER_SLOT` é `secret` (`maker/slot.ts:15`), então fica fora de `versusLevels`
  (`level.ts:5116-5120`); `online.ts:50` recusa a fase que não está ali; o coop só aceita `COOP_LEVEL_IDS`
  (`match.ts:44-49`); `makerUid` só existe no modo história (`GameScene.ts:402`). Mas o slot é **um lugar fixo com
  conteúdo local**. A ARQUITETURA §6 não fala da Oficina, e o pedido natural ("coop numa fase da Oficina") levaria a
  mandar `MAKER_SLOT`, com uma fase diferente em cada aparelho. Além disso, o canal `ctrl` corta mensagens acima de
  4096 letras (`match.ts:74,169`), e um código SKS1 médio passa disso.
- Proposta: acrescentar à §6 da ARQUITETURA: "Oficina fica fora do coop online v1. Quando entrar, o anfitrião manda o
  **código SKS1** em pedaços de até 3 KB pelo `ctrl` (no máximo 32 pedaços); quem entra passa o código por
  `decodeLevelWhy` → `saneEditable` → `officeStyle`, compara o `sig` (MPOA2-02), monta num slot só da partida e
  **não grava nada** (sem baixada, sem prova, sem recorde, sem fantasma)."   Dono: coop-arquiteto (documento)

### MPOA2-04: A prova de conclusão ainda é forjável com uma linha (S3)
- Lente: Justiça (PENS competência)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Baixadas e Desafio sem fim   Custo: P   Custo de desempenho: nenhum
- Evidência: `src/maker/store.ts:365-367`: `codeProven = id === 'maker' && !!ed.props?.share`. Os dois vêm do próprio
  código. A sonda dá `proven forged true` com `share:{o:'abcd',r:99999}`. Uma fase impossível montada à mão entra
  como provada e vai para o sorteio (`endless.ts:47-48`), onde custa vidas: PASSAR FASE custa 1 vida
  (`UIScene.ts:464`). O O5 tirou o código **acidental** (vindo do editor da campanha), mas não o **malicioso**.
- Proposta (sem servidor; é o que sobrou da sugestão (b) do MPOA-05): (a) no Desafio sem fim, PASSAR FASE sai de
  graça numa fase que ninguém venceu **neste navegador** (`lv.clears === 0`). Assim a fase forjada deixa de punir.
  (b) Mostrar no selo "Provada pelo autor", nunca "Provada", para não prometer mais do que dá. Teste no
  `endless.test.ts`: pular uma fase com `clears 0` não tira vida.   Dono: melhoria-oficina

### MPOA2-05: Versão falsa (`r = 99999`) continua envenenando a fase do amigo (S3, ainda aberto)
- Lente: Confiança   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Baixadas com `share`   Custo: P   Custo de desempenho: nenhum
- Evidência: `goals.ts:91-100` (aceita até 99999); `store.ts:514-515` compara só `r`. Mais um caso que a rodada 1
  não viu: um código com o **mesmo `r` e conteúdo diferente** dá `same` e abre a fase velha, ignorando a nova sem
  avisar. O diálogo `older`/`same` só oferece JOGAR A MINHA (`MakerScene.ts:1007-1010`); `mine` só oferece Fechar
  (`MakerScene.ts:984-987`).
- Proposta: o mesmo botão "GUARDAR COMO OUTRA FASE" (`importMaker` sem `share`) nos casos `older`, `mine` e
  "`same` com conteúdo diferente" (`sameCode` já sabe distinguir); e um aviso quando o salto de versão for maior que
  10 ("versão 3 → 99999: confira se veio do autor").   Dono: melhoria-oficina

### MPOA2-06: Texto com quebras, controles e inversão bidi passa no nome e na abertura; nenhum filtro (S3)
- Lente: Segurança social / Legibilidade   Camada MDA: estética
- Gravidade: S3   Alcance: hub, banner da fase, tela de vitória   Custo: P (limpeza) + M (filtro)   Custo de desempenho: nenhum
- Evidência: `sane.ts:194` só corta o tamanho (`cut`); `saneDesc` (`goals.ts:66-69`) junta os espaços, mas `name`,
  `intro`, `winText` e a placa não. A sonda: `name "a\n\n\nb"` e `intro` com U+202E (inverte o texto que vem depois:
  dá para escrever ao contrário ou fingir outra frase). `store.ts:269` corta o nome com `slice(0,40)` em UTF-16 e
  pode partir um emoji ao meio (sobra meio caractere). O filtro do MPOA-07 continua sem nada: uma busca em `src/`
  não acha lista de palavras nem a opção "Esconder textos".
- Proposta: uma função `cleanLine(s, n)` em `goals.ts` (a mesma do `saneDesc`): tira `\p{Cc}` e os bidi
  (U+200E/F, U+202A–202E, U+2066–2069), junta os espaços e corta por letra. Usar em `name`, `intro`, `winText`,
  placa e gatilho de placa, e trocar o `slice(0,40)` do `store.ts` por ela. Do MPOA-07, fazer só o mais barato: a
  opção "Esconder textos de fases baixadas" em Configurações (o nome vira "Fase de um amigo", os textos viram "…").
  Teste: `'\u202eabc\n\nx'` → `'abc x'`.   Dono: melhoria-oficina

### MPOA2-07: Números da casa assombrada e do fundo sem teto (S4)
- Lente: Robustez / Justiça   Camada MDA: mecânica
- Gravidade: S4   Alcance: fase baixada   Custo: P   Custo de desempenho: nenhum
- Evidência: `sane.ts:55` (`ms` de alavanca/vela: qualquer número finito). `haunt.ts:319` faz `until = time + l.ms`:
  com `−1e15` a ponte nunca aparece e a fase fica impossível (soma com o MPOA2-04); com `1e15` a ponte fica para
  sempre. No fundo, `sane.ts:186-187` aceita `x/y/s/v` sem limite; a sonda passa `s:1e9` e `x:1e300`, o que dá
  um sprite do tamanho da tela inteira desenhado a cada quadro. Chaves soltas do `puzzle`/`haunt` passam como vieram
  (`sane.ts:116,130`: `foo: 1e9`), e `doors[].to` aceita 5000 letras.
- Proposta: `ms` inteiro entre 500 e 30000; fundo com `s` 0,2–4, `v` −200–200, `x` 0–51200 e `y` −2000–2000;
  no `puzzle`/`haunt`, só as chaves primitivas conhecidas (ex.: `keyOnCrab`), e o resto sai; textos de id com
  `ID_RE`.   Dono: melhoria-oficina

### MPOA2-08: Código de mundo SKW1- (backlog): regras de segurança antes de existir (S3, desenho)
- Lente: Robustez / Confiança   Camada MDA: dinâmica
- Gravidade: S3 (preventivo)   Alcance: futura importação de mundos   Custo: P   Custo de desempenho: nenhum
- Evidência: `MAX_CODE_BYTES = 1 MB` (`tools.ts:203`) e `EDIT_MAX_CHARS = 96 KB` por fase (`sane.ts:37`); um mundo
  tem até 5 fases (`worlds.ts:15-17`). Um SKW1 ingênuo junta 5 importações sem passar por `importCheck` e pode lotar
  `MAKER_MAX` pela metade.
- Proposta (quando o SKW1 for feito): teto de 256 KB descomprimido no SKW1; cada fase passa pelo mesmo
  `importCheck` (cópia igual abre a existente, a "versão nova" pergunta, e a prova vem fase a fase); a importação é
  **atômica** (confere espaço e cota antes de gravar a primeira; se faltar, não grava nenhuma); o nome passa por
  `worldName`; o progresso `won` nunca vem do código. Teste: SKW1 com 6 fases fica com 5; SKW1 com a Oficina quase
  cheia não grava nada.   Dono: melhoria-oficina

### MPOA2-09: Fantasma do autor no código (backlog "maior valor"): não pode virar prova nem recorde (S3, desenho)
- Lente: Justiça / Confiança   Camada MDA: dinâmica
- Gravidade: S3 (preventivo)   Alcance: futura Oficina social   Custo: P   Custo de desempenho: nenhum (decodificar uma vez)
- Evidência: hoje o fantasma fica só no navegador (`ghost.ts:1-5`) e o decodificador já tem tetos (`ghost.ts:22-28`:
  8000 letras, 6000 amostras, `COORD_MAX`). O jogo local não usa passo fixo (ARQUITETURA §2), então um fantasma não
  dá para **reproduzir** e conferir: qualquer um desenha o caminho que quiser.
- Proposta: quando o fantasma viajar, ele entra só como "fantasma do autor", sem mudar `cleared`, `best` nem o
  recorde local; passa pelo mesmo `decodeGhost` com os mesmos tetos (código ruim = sem fantasma, a fase entra
  igual); e o tempo do autor aparece como "tempo do autor (não conferido)".   Dono: melhoria-oficina

### MPOA2-10: Herói e aldeão ainda podem nascer como inimigos (S4, ainda aberto)
- Lente: Coerência   Camada MDA: mecânica
- Gravidade: S4   Alcance: fase baixada   Custo: P   Custo de desempenho: nenhum
- Evidência: a sonda dá `enemies [[3,"skull"],[4,"villager"]]`; `GameScene.ts:837` só olha `CHARS`, enquanto
  `knownFoe` (`GameScene.ts:3719-3721`) já recusa os dois nos gatilhos e baús.
- Proposta: um `isFoeId` puro em `combos.ts` (a mesma regra do `knownFoe`) e usá-lo em `saneFoe` e no `knownFoe`.
  Dono: melhoria-oficina

### MPOA2-11: Faltam os testes de abuso da 2ª camada e as fases do coop na varredura (S3, qualidade)
- Lente: Verificação   Camada MDA: —
- Gravidade: S3   Alcance: todo o saneamento   Custo: P   Custo de desempenho: nenhum
- Evidência: `sane.test.ts:196-199` testa números estranhos só no 1º–3º campo do `puzzle` e no `n` da `haunt`; não há
  caso para `gates[3]`, fundo, `ms` nem bidi. A varredura de fases (`sane.test.ts:10,17`) importa só `game/level` e
  não `game/coopslot`, então as 4 fases do coop (cheias de quebra-cabeça) não passam por `editableOf`/`saneEditable`.
  Sem isso, os novos tetos do MPOA2-01 podem cortar uma fase do coop sem ninguém ver.
- Proposta: `src/test/sane-abuse.test.ts` (o MPOA-10 da rodada 1, ainda aberto) com os casos da sonda acima
  (o esperado é cada um sair, em menos de 50 ms), e `await import('../game/coopslot')` antes de montar `defs` na
  varredura.   Dono: verificador

---

## O que está bom
- O O2 fechou os números da 1ª camada como prometido: `seg`, peças, ganchos, vento, começo da história e do versus,
  textos com teto e `JSON` ≤ 96 KB, com teste (`sane.test.ts:165-199`).
- O coop online está bem guardado contra mensagem forjada: `saneMode` só aceita id de `COOP_LEVEL_IDS` e
  dificuldade conhecida (`match.ts:44-49`); o índice que vem no `start` do coop é **ignorado** e refeito pelo id
  (`online.ts:47-51`); o `start` só vale na sala ou na revanche que os dois pediram (`match.ts:210-211`); mensagem
  acima de 4 KB é descartada antes do `JSON.parse` (`match.ts:169`); só o assento 0 grava o save do coop
  (`online.ts:59`).
- A Oficina não entra no online por nenhum caminho: o `MAKER_SLOT` é `secret`, e `versusLevels` e o
  `online.ts:50` o recusam.
- `theme/tiles` presos aos estilos da Oficina (`officeStyle`, `store.ts:375-381`); o mesmo código colado duas vezes
  abre a fase que já está guardada (`sameCode`); o selo "Sem prova" aparece no hub (`MakerScene.ts:430`).
- A bomba de compressão continua contida (`tools.ts:203-224`), e todo texto vai para a tela por `textContent` ou
  Phaser Text: não há injeção de HTML.
- Nenhuma defesa proposta roda por quadro. Só o MPOA2-02 custa algo: um hash por partida, no começo.
