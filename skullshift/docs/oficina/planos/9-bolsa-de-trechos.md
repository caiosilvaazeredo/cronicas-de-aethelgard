# Item 9 — Bolsa de trechos

**Objetivo:** guardar com nome um trecho selecionado no editor e colar em qualquer fase, em outro dia.
Só neste navegador (não vai no código da fase).

## O que já existe
- Copiar/colar (`copyEls` / `pasteEls` em `src/editor/tools.ts`, formato `Clip`), já guardado em `localStorage`
  (`skullshift.editor.clip`) — um item só, sem nome.

## Dados (contrato pronto, `src/editor/bag.ts`)
- `skullshift.editor.bag.v1` = `BagItem[]` = `{ id, name (≤24), at, clip: Clip }`; até `BAG_MAX = 12` trechos,
  `BAG_ITEMS_MAX = 200` peças por trecho, bolsa inteira ≤ 120 KB em JSON.
- `saneBag` / `saneClip`: só peças conhecidas (nunca os inícios da fase), dado simples (número, tupla, objeto raso),
  `dg` 0–799, `h` −2..9, `len` 1–20. Lixo → vazio.
- API: `bagAdd(bag, name, clip, now)` → `{ ok, bag, item }` ou `{ ok:false, reason: 'empty'|'full'|'big' }`, `bagRemove`,
  `bagRename`, `clipWidth`, `loadBag`, `saveBag`.
- Colar = `pasteEls` de sempre (dentro da fase, sem placa repetida/segundo secreto). Peças sem sistema na fase de destino
  (quebra-cabeça, casa assombrada) somem ao gravar; tudo passa por `saneEditable` ao guardar a fase.
- Gatilhos (item 10) entram na bolsa com o alvo junto (alvo é relativo).

## Onde muda
### oficina-editor (`src/editor/editor.ts`)
- Seleção com peças: botão `🎒 Guardar na bolsa` (e atalho `B`): pede o nome (prompt do editor), `bagAdd` + `saveBag`;
  `full` → "A bolsa está cheia (12). Apague um trecho."; `big` → "Trecho grande demais para a bolsa."
- Painel/aba `Bolsa` na paleta: lista dos trechos (nome, nº de peças, miniatura simples com `clipWidth`), clicar escolhe e o
  próximo clique no mapa cola ali (mesmo fluxo de "clicar na peça e depois no mapa"; Esc cancela); ✎ renomear, 🗑 apagar.
- Mensagens (`flash`): "Trecho guardado na bolsa.", "{n} peça(s) coladas.", "Algumas peças não cabem nesta fase."
  (quando `ids.length < clip.items.length`).
### oficina-jogo / oficina-hub
- Nada.

## Textos novos do jogo (PT-BR)
Nenhum (só editor, que é ferramenta em PT).

## Testes
- Feito: `src/editor/bag.test.ts` (topo, nome, cheia/vazia/grande, ids, apagar/renomear, lixo, gatilho na bolsa).
- Editor (se mexer em lógica): colar da bolsa numa fase com menos cenários não quebra (`pasteEls` já testado em tools.test).
- E2E: selecionar 3 peças → guardar → abrir outra fase → colar → as 3 aparecem.

## Conferir na tela
Painel da bolsa com 0 e 3 trechos (editor em 1280×720).
