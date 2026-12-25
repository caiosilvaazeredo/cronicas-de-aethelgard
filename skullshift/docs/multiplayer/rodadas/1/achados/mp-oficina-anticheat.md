# Rodada 1 — mp-oficina-anticheat (anti-trapaça e abuso na Oficina)

Modelo de ameaça (STRIDE simples, sem servidor): o único canal de entrada é o **código SKS1 colado**
(`decodeLevel` → `importCheck` → `importMaker`/`replaceMaker`, todos passam por `saneEditable`). Recorde,
fantasma, nota e favorita são só locais (não viajam), então forjá-los só engana o próprio jogador.
O risco real está em **DoS por volume/números** (código pequeno que trava a aba), **identidade de versão**
(`share`) e **texto**.

Evidência de teste: `npx vitest run src/maker src/editor src/test/sane.test.ts` → 14 arquivos, 148 testes,
todos passando (fuzz de 5000 edições em 4,2 s). Os buracos abaixo são o que os testes **não** cobrem
(o fuzz só verifica `Number.isFinite`, nunca limites; `1e9` está no lixo do fuzz e passa).

### MPOA-01 — Chão/plataforma com comprimento ou altura gigante trava a aba (S1)
- Lente: Robustez / Confiança   Camada MDA: mecânica
- Gravidade: S1   Alcance: toda fase baixada   Custo estimado: P   Custo de desempenho: nenhum (só no import)
- Evidência: `src/editor/sane.ts:33` (`seg` aceita qualquer número finito: `[0, 1e9, 0]` passa) →
  `src/game/level.ts:4446-4451` junta e desenha `for (let i = 0; i < n; i++) s.add.image(...)` (laços por
  tile em `level.ts:4462-4465`, `4473+`; no tema casarão o laço `r <= h + 1` também vai a 1e9). Um código de
  poucas centenas de bytes congela o navegador de quem cola. O fuzz (`src/test/sane.test.ts:148-186`) só
  confere `isFinite`.
- Por quê: P "a Oficina funciona sem rede e nunca quebra"; meta do PLANO "0 código SKS1 que trava".
- Proposta: em `seg`, exigir inteiros e limitar `0 ≤ tile ≤ 19`, `1 ≤ n ≤ 20 - tile` (ou ≤ 40 se o modelo
  permitir atravessar cenário), `-2 ≤ h ≤ 9` (mesmos limites de `triggers.ts`/`combos.ts`); fora disso o item
  sai. Mesmo `clamp` para o 1º campo de `tup`/`named` (tile de inimigo, enfeite, item, placa) e para
  `storyStart`/`versusStart`/`winds`. Teste: `[0,1e9,0]`, `[0,20,1e9]`, `[-5e8,3]` saem.   Dono: melhoria-oficina

### MPOA-02 — Sem teto de peças por cenário: "fase-bomba" de milhares de inimigos (S1)
- Lente: Robustez   Camada MDA: dinâmica
- Gravidade: S1   Alcance: toda fase baixada   Custo: P   Custo de desempenho: nenhum
- Evidência: `src/editor/sane.ts:41-51` (`segments`, `floats`, `deco`, `enemies`, `storyItems`, `hangers`
  sem limite de tamanho); `MAX_CODE_BYTES = 1 MB` (`src/editor/tools.ts:203`) deixa ~75 mil `[3,"goblin"]`
  (≈13 bytes cada, e repetição comprime para poucos KB). Cada um vira `Fighter` + colisor + `EnemyAI`
  (`src/scenes/GameScene.ts:496-512`). Gatilhos e baús já têm teto (12) — só as listas antigas não.
- Proposta: tetos no `screen()`: 30 trechos de chão, 30 plataformas, 40 enfeites, 24 inimigos, 24 itens,
  12 ganchos por cenário (acima do maior cenário do jogo — conferir com um teste que roda `editableOf` em
  todas as `LEVELS` e falha se alguma bater o teto). Excesso sai silenciosamente, e o hub mostra
  "parte da fase foi cortada". Opcional: teto global de 600 peças.   Dono: melhoria-oficina

### MPOA-03 — Textos sem limite (intro, vitória, placas) e ids livres (S2)
- Lente: Robustez / Legibilidade   Camada MDA: estética
- Gravidade: S2   Alcance: banner, placa, tela de vitória   Custo: P   Custo de desempenho: nenhum
- Evidência: `src/editor/sane.ts:56-65,155` (`name/intro/winText/theme/tiles` só checam `typeof`);
  `sane.ts:51` (`sign` texto livre); `named` (`sane.ts:23`) aceita qualquer string em id de enfeite/item;
  `GameScene.ts:704` põe `def.intro` no banner (texto Phaser: 100 mil letras = textura além do limite do
  WebGL). Contraste: descrição (140), placa de gatilho (80) e nome no hub (40) já são limitados.
- Proposta: reaproveitar a limpeza de `saneDesc` (sem quebras, `Array.from` por letra): `name` 40,
  `intro` 120, `winText` 80, texto de placa 80; ids `^[a-z][a-z0-9_]{1,23}$` (mesmo `ID_RE` de `combos.ts`).
  Teste com `'💀'.repeat(10000)`.   Dono: melhoria-oficina

### MPOA-04 — `theme`/`tiles` livres no código podem mudar regras da fase (S2, a provar)
- Lente: Justiça / Robustez   Camada MDA: mecânica
- Gravidade: S2   Alcance: toda fase baixada   Custo: P   Custo de desempenho: nenhum
- Evidência: `src/maker/slot.ts:25-33` faz `applyEditable` depois de pôr `shore/tilemap`, então `props.theme`
  e `props.tiles` do código vencem. O hub só oferece `MAKER_STYLES` (`store.ts:48-58`), mas o código pode
  trazer `haunted`/`sky` (regras próprias em `level.ts:3652-3653,3761,4455-4470`) ou uma textura que não
  existe (`level.ts:3776` usa a chave direto em `cliffFrames`). Não rodei o jogo: o travamento com textura
  inexistente é hipótese.
- Proposta: no import da Oficina, aceitar só pares `theme/tiles` de `MAKER_STYLES` (senão, o estilo
  `campo`); fora da Oficina nada muda. Teste unitário em `store.test.ts`.   Dono: melhoria-oficina

### MPOA-05 — "Prova de conclusão" não viaja: código forjado entra como vencido (S3)
- Lente: Confiança / Justiça (PENS competência)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Baixadas, Desafio sem fim, Mundos   Custo: P   Custo de desempenho: nenhum
- Evidência: `src/maker/store.ts:295-302` `importMaker` grava `cleared: true` para **qualquer** código; a
  prova só é cobrada na UI do autor (`shareEd`, `store.ts:363-367`; texto em `MakerScene.ts:980`). Quem
  monta o JSON à mão (ou edita o código) distribui fase impossível. No desafio sem fim ela custa vidas.
- Por quê: o texto promete "todo mundo sabe que dá para chegar ao fim".
- Proposta (sem servidor, a mais barata): selo honesto — baixada nasce "não verificada aqui" até quem baixou
  vencer; o desafio sem fim deixa PASSAR FASE de graça numa fase que ninguém aqui venceu (ou só sorteia
  fases com `clears ≥ 1` quando houver 3+). Prova forte (replay de entradas determinístico no código,
  verificado ao importar) fica para depois: custo G e exige simulação determinística fora do Phaser.
  Dono: melhoria-oficina

### MPOA-06 — Versão falsa `r = 99999` "envenena" a fase do amigo (S3)
- Lente: Confiança   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Baixadas com `share`   Custo: P   Custo de desempenho: nenhum
- Evidência: `src/editor/goals.ts:93-101` aceita qualquer `r` até 99999; o `o` é visível no próprio código.
  `importCheck` (`store.ts:387-399`) compara só `r`: um código com o mesmo `o` e `r: 99999` aparece como
  "Versão nova" e, se aceito, as versões legítimas seguintes viram `older` e só oferecem JOGAR A MINHA
  (`MakerScene.ts:966-969`). Também dá para pôr `o` = uid de uma fase do amigo e o código vira "Esta fase
  é sua" (não joga).
- Proposta: (a) no diálogo "Versão nova", mostrar o que muda (nome antigo → novo, nº de cenários) e avisar
  quando o salto de versão for > 10; (b) no caso `older`, oferecer também "GUARDAR COMO OUTRA FASE"
  (importa sem `share`), saída para o envenenamento; (c) no caso `mine` com conteúdo diferente, importar como
  fase nova. Sem criptografia: assinar sem servidor não prova autor.   Dono: melhoria-oficina

### MPOA-07 — Nenhum filtro para texto ofensivo (S3)
- Lente: Segurança social / PENS relação   Camada MDA: estética
- Gravidade: S3   Alcance: nome, descrição, placas, gatilho de placa, intro, vitória   Custo: M
- Evidência: busca por filtro/lista de palavras em `src/` não acha nada; todos os textos do código vão
  direto para a tela (ainda bem que por `textContent`/Phaser Text, sem HTML).
- Proposta barata, local e só no import (custo por fase, não por quadro): (a) opção "Esconder textos de
  fases baixadas" em Configurações (mostra "…" e o nome vira "Fase de um amigo"); (b) lista curta de
  palavras por idioma em `src/maker/words.ts`, comparação normalizada (minúsculas, sem acento, `0→o`,
  `1→i`, `@→a`) que troca por •••; (c) prévia dos textos antes de JOGAR no diálogo do código. Sem
  bloquear o jogo nem enviar nada para fora.   Dono: melhoria-oficina

### MPOA-08 — Fase grande lota o `localStorage` e trava os saves do próprio jogador (S3)
- Lente: Robustez   Camada MDA: dinâmica
- Gravidade: S3   Alcance: hub e editor   Custo: P   Custo de desempenho: nenhum
- Evidência: até 1 MB por código (`tools.ts:203`) × 60 fases (`store.ts:45`) contra ~5 MB de
  `localStorage`; `write` (`store.ts:69-76`) só devolve `false`. Uma baixada inchada faz `editMaker` das
  Minhas fases falhar depois. A mensagem existe (`MakerScene.ts:958`), mas só na troca de versão.
- Proposta: teto de 64 KB por fase no `importMaker`/`replaceMaker` (`JSON.stringify(sane).length`; as fases
  do jogo têm < 30 KB) com mensagem "fase grande demais"; reduzir `MAX_CODE_BYTES` para 256 KB. Com
  MPOA-01/02 o tamanho real cai sozinho.   Dono: melhoria-oficina

### MPOA-09 — `skull`/`villager` podem nascer como inimigo pelos cenários (S4)
- Lente: Coerência   Camada MDA: mecânica
- Gravidade: S4   Alcance: fase baixada   Custo: P
- Evidência: `GameScene.ts:496-501` aceita qualquer id em `CHARS`; `knownFoe` (`GameScene.ts:3415-3418`),
  usado por gatilho e baú, já recusa `skull` e `villager`. O código pode pôr o herói como inimigo.
- Proposta: usar `knownFoe` (ou um `isFoeId` puro em `combos.ts`) também no `saneFoe`, trocando por
  `goblin` ou tirando.   Dono: melhoria-oficina

### MPOA-10 — Falta teste de "código malicioso" com limites (S3, qualidade)
- Lente: Verificação   Camada MDA: —
- Gravidade: S3   Alcance: todo o saneamento   Custo: P   Custo de desempenho: nenhum
- Evidência: o fuzz de `sane.test.ts:148-186` confere tipo e finitude; não há casos de volume, número
  extremo nem texto longo (só `desc` em `sane.test.ts:68-69`).
- Proposta: `src/test/sane-abuse.test.ts` com: 1e9 em cada campo numérico, 10 mil peças num cenário, 40
  cenários cheios, textos de 100 mil letras, `theme/tiles` estranhos, `share.r` 99999; esperado: passa
  limpo em < 50 ms e `JSON.stringify` < 64 KB.   Dono: verificador

## O que está bom
- Bomba de compressão contida (`tools.ts:203-224`, teste em `tools.test.ts:130`): para de ler em 1 MB.
- Tudo de fora passa por `saneEditable`, inclusive o que vem do `localStorage` (`store.ts:60-68`, `saneMaker`)
  e o que o jogo lê de novo (`levelTriggers`/`levelChests`: "o jogo nunca confia").
- Gatilhos, baús, metas, descrição, etiquetas, música, luz, fantasma, mundos e código curto já têm tetos e
  limpeza por campo, com teste.
- Recorde, fantasma, nota e favorita não viajam no código: não há placar para forjar; trapaça local só
  engana quem trapaceia.
- Sem `innerHTML` com texto da fase (só constantes), então não há injeção de HTML pelo código.
- Baixadas não abrem no editor (`MakerScene.ts:455`), o que evita "republicar como meu" dentro do jogo.
- Nenhuma defesa proposta roda por quadro: tudo é no import, então quem joga honesto não sente nada.
