# Rodada 3: mp-oficina-anticheat (anti-trapaça e abuso na Oficina, sem servidor)

Código: o que está no ar em http://localhost:5182 (religado no meio da rodada com código recente) e a árvore de
`skullshift/src` lida em 2026-12-28. Capturas: `validacao/multiplayer/rodada-3/capturas/telas` (36 telas, 1 erro
distinto: um 404 de recurso; nenhuma tela da Oficina mostra defeito da minha lente).

Evidência de teste:
- `npx vitest run src/maker src/editor src/test/sane.test.ts src/test/sane-abuse.test.ts --no-file-parallelism`
  no código atual: **18 arquivos, 191 testes, todos passando**.
- Na 1ª corrida (19:34, antes do servidor ser religado), a varredura falhou: `expected [ 'coop_2' ] to deeply equal []`.
  Uma sonda mostrou o motivo: três placas do `coop_2` tinham mais de 80 letras e o `cleanLine` cortava no meio da
  palavra (`"...Depois troquem de lado."` → `"...Depois"`, `"...PASSE a\nforma para quem ficou."` → `"...forma par"`).
  No código atual passa. Ver MPOA3-06.
- Sonda própria (arquivo de teste temporário, apagado depois), saída literal:
  ```
  PROBE accepted true json 54623 segs 2400 tiles 96000 foes 960 codeLen 743 sane ms 30.8 import ok cleared=true
  ```
- Medida no navegador (Playwright na 5182): **não concluída**. Primeiro o `tests/e2e/harness.cjs` quebrou (MPOA3-02).
  Depois, com `STUB=0`, a cena do jogo não chegou a abrir nem a fase pequena de controle (ficou em `fade`). O problema
  era o meu jeito de abrir a fase, não a fase. O custo do MPOA3-01 abaixo é contado no código, não cronometrado.

Fechado desde a rodada 2 (conferido no código, sem repetir): MPOA2-01 (esquema por lista no quebra-cabeça,
`sane.ts:77-88`), MPOA2-02 (`sig` da fase no `start` e no `room`, `online.ts:47-50`, `match.ts:290,382-384`),
MPOA2-06 (`cleanLine` em nome, abertura, vitória e placas, `sane.ts:147,237,258`), MPOA2-07 (`ms` 500–30000,
fundo com teto, chaves soltas saem, `sane.ts:58-59,89-132`) e MPOA2-11 (`sane-abuse.test.ts` e coop na varredura,
`sane.test.ts:12`). Fechado em parte: MPOA2-04 (a prova podada não vale, `store.ts:540`; pular a fase sai de graça
se ninguém morreu nela ainda, `endless.ts:117-121`).

---

### MPOA3-01: "Bomba de peças": um código de 743 letras monta 96 000 tiles e 960 inimigos (S2)
- Lente: Robustez / Confiança   Camada MDA: mecânica
- Gravidade: S2   Alcance: toda fase baixada e o Desafio sem fim   Custo: P   Custo de desempenho: nenhum (só no import)
- Evidência: o saneamento limita **quantos** trechos há por cenário (`SCREEN_CAPS.segments/floats = 30`,
  `sane.ts:41`) e o comprimento de cada um (`seg`: 1–40, `sane.ts:66-70`). Ele não olha **quanto chão os trechos
  cobrem** e não impede que se sobreponham. Um trecho `[0,40,9]` repetido 30 vezes em 40 cenários passa. O
  `buildTerrain` junta só trechos **encostados** (`level.ts:4544-4548`), então cada trecho sobreposto é desenhado de
  novo, com 2 ou mais imagens por tile (`level.ts:4586-4592`) e uma zona de física estática (`addSolid`,
  `level.ts:4691-4698`). Pela sonda: 2400 trechos, 96 000 tiles, 960 inimigos com IA. São mais de 190 mil imagens
  na cena (os desenhos fora da tela também ficam na lista de exibição). O JSON tem 54 KB, abaixo do teto de 96 KB,
  e o código SKS1 tem **743 letras**, porque a repetição comprime muito. Com `share` e `id 'maker'` a fase entra
  como `cleared=true` e vai para o sorteio do Desafio sem fim (`endless.ts`), onde trava a aba de quem joga.
- Por quê: meta do PLANO "0 código SKS1 que trava o jogo". A fase de milhares de peças é uma das ameaças da lista.
- Proposta (a mais barata): no `screen()` do `sane.ts`, depois do `list`, **tirar a sobreposição**: unir os trechos
  por altura e cortar o que passa do fim da fase. O total de tiles cobertos por cenário fica ≤ 40 no chão e ≤ 40 nas
  plataformas (o editor nunca cobre mais que isso). Também um teto de fase: no máximo 200 inimigos e 40 por cenário
  somando baús e gatilhos. O mais simples é um `count` no fim de `saneEditable` que recusa a fase inteira acima do
  teto, como já faz o `EDIT_MAX_CHARS`. Teste no `sane-abuse.test.ts`: a bomba acima sai com ≤ 1600 tiles e ≤ 200
  inimigos em menos de 50 ms, e **todas as `LEVELS` continuam passando sem mudar nada** (a varredura do
  `sane.test.ts:25` já faz essa conferência).   Dono: melhoria-oficina

### MPOA3-02: `tests/e2e/harness.cjs` quebra todo e2e que precise de sprite de reserva (S3, verificação)
- Lente: Verificação   Camada MDA: —
- Gravidade: S3   Alcance: todo teste de navegador numa máquina sem os sprites do Tiny Swords (nuvem, CI)   Custo: P   Custo de desempenho: nenhum
- Evidência: `harness.cjs:17` declara `const URL = process.env.URL || ...`, e essa constante esconde a classe global
  `URL`. Em `harness.cjs:174` o código chama `new URL(route.request().url())` e dá
  `TypeError: URL is not a constructor` (saída literal da minha corrida) no primeiro `.png` pedido. Só passa com
  `STUB=0`, mas aí faltam texturas.
- Proposta: trocar o nome da constante (`BASE_URL`) ou usar `new globalThis.URL(...)` na linha 174.
  Dono: verificador

### MPOA3-03: A prova de conclusão ainda vem do próprio código (S3, ainda aberto em parte)
- Lente: Justiça (PENS competência)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Baixadas e Desafio sem fim   Custo: P   Custo de desempenho: nenhum
- Evidência: `store.ts:466-468`: `codeProven = id === 'maker' && !!ed.props?.share`, e a sonda dá `cleared=true`
  numa fase montada à mão. Com o pulo grátis enquanto ninguém morreu (`endless.ts:117-121`), a fase impossível
  ficou mais barata. Mas a morte nela ainda custa vida (`GameScene.ts:2444`, `endlessCost('death')`) e ela continua
  no sorteio. Somada ao MPOA3-01, a fase forjada também entra no sorteio e trava a aba.
- Proposta: o selo diz "Provada pelo autor", nunca só "Provada", e no Desafio sem fim a 1ª morte numa baixada com
  `clears === 0` não tira vida. Teste no `endless.test.ts`.   Dono: melhoria-oficina

### MPOA3-04: Versão falsa (`r` alto) continua prendendo a fase do amigo (S3, ainda aberto)
- Lente: Confiança   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Baixadas com `share`   Custo: P   Custo de desempenho: nenhum
- Evidência: `goals.ts:112-122` aceita `r` até 99999. `store.ts:560` (`importCheck`) compara só `r`: um código com o
  mesmo `o` e `r = 99999` faz toda versão verdadeira do autor cair em `older`. Nos casos `older` e `same`, o diálogo
  só oferece JOGAR A MINHA ou JOGAR, e no caso `mine` só oferece Fechar (`MakerScene.ts:1122-1146`).
- Proposta: o botão "GUARDAR COMO OUTRA FASE" (`importMaker` sem `share`) em `older`, `mine` e "`same` com conteúdo
  diferente", e um aviso quando a versão salta mais de 10 de uma vez.   Dono: melhoria-oficina

### MPOA3-05: Caveira e aldeão ainda nascem como inimigos comuns (S4, ainda aberto)
- Lente: Coerência   Camada MDA: mecânica
- Gravidade: S4   Alcance: fase baixada   Custo: P   Custo de desempenho: nenhum
- Evidência: `GameScene.ts:846` só confere `CHARS[char]`, mas `knownFoe` (`GameScene.ts:3835-3837`) e a paleta do
  editor (`editor.ts:83`) recusam `skull` e `villager`. O `saneFoe` (`combos.ts:59-65`) não olha o id.
- Proposta: um `isFoeId` puro em `combos.ts`, usado em `saneFoe` (o item sai), no `spawnStoryFoes` e no `knownFoe`.
  Dono: melhoria-oficina

### MPOA3-06: Texto das fases do coop acima do teto da placa: falta o aviso na hora de escrever (S4, regressão evitada)
- Lente: Verificação / Legibilidade   Camada MDA: estética
- Gravidade: S4   Alcance: quem exporta ou edita uma fase do coop e o `sig` do online (fase podada = "fase diferente")   Custo: P   Custo de desempenho: nenhum
- Evidência: na corrida das 19:34, a varredura (`sane.test.ts:25`) falhou com as placas do `coop_2` cortadas no meio
  da palavra (ver o topo). Agora passa. Quem pegou o erro foi um teste da Oficina, não um teste do coop. O
  `cleanLine` corta por letra, sem procurar o fim da palavra.
- Proposta: no teste de dados do coop, conferir que toda placa tem ≤ `TEXT_MAX.sign` letras e ≤ `SIGN_LINES` linhas,
  com mensagem que nomeia a fase e o cenário. No `cleanLine`, cortar no último espaço quando ele estiver nos 12
  finais e pôr "…".   Dono: coop-roteirista (texto) / verificador (teste)

### MPOA3-07: Filtro de texto ofensivo: nem a opção mais barata existe (S4, ainda aberto)
- Lente: Segurança social   Camada MDA: estética
- Gravidade: S4   Alcance: hub, banner, vitória, placas de fases baixadas   Custo: P   Custo de desempenho: nenhum
- Evidência: uma busca em `src/` por "Esconder textos" e "hideTexts" não acha nada. O `cleanLine` limpa a forma do
  texto, não o conteúdo.
- Proposta: a opção "Esconder textos de fases baixadas" em Configurações: o nome vira "Fase de um amigo" e os
  textos viram "…", só quando `from === 'code'`.   Dono: melhoria-oficina

---

## O que está bom
- A 2ª camada do SKS1 foi fechada com esquema por lista e tem teste de abuso (`sane-abuse.test.ts`, 7 casos). A
  varredura agora inclui as 4 fases do coop. O fuzz de 5000 edições continua passando (3,6 s).
- O online confere a **fase inteira**, não só o índice: `levelSig` faz o hash do `LevelDef` (no coop, pelo id) e o
  manda no `room` e no `start`; quem entra recusa com `nope` (`match.ts:290-291,318-321`). Isso fecha o MPOA2-02 e
  também cobre uma fase do coop podada no editor.
- O coop online v1.2 segue bem guardado: `saneMode` só aceita ids de `COOP_LEVEL_IDS` e dificuldades conhecidas; o
  índice que vem no `start` é refeito pelo id (`online.ts:62-63`); cada assento grava só o próprio save do coop
  (`coopsave.ts:14`); a Oficina continua fora do online (`MAKER_SLOT` secreto).
- A prova não sobrevive à poda (`cleared: codeProven(...) && !('pruned' in seal)`, `store.ts:540`), e o pulo no
  Desafio sem fim sai de graça enquanto ninguém morreu na fase.
- Nenhuma defesa proposta roda por quadro: todas são feitas uma vez, no import ou no começo da partida.
