# Item 14 — Favoritar e dar nota às baixadas; ordenar por nota

**Objetivo:** cada baixada pode ser favorita e receber nota própria de 1 a 3 caveiras; o hub ordena por nota e
filtra as favoritas. Tudo local (sem servidor, sem curtida global).

## Dados (contrato pronto, `src/maker/store.ts`)
- `MakerLevel.fav?: true`, `MakerLevel.stars?: 1 | 2 | 3` (outro valor → ausente no `saneMaker`). Locais: não
  vão no código SKS1. Ficam ao substituir a fase por versão nova (item 15).
- `setMakerFav(uid, on)`, `setMakerStars(uid, n)` (0/qualquer outro apaga), `sortMakers(list, 'recent'|'stars')`
  (`stars`: nota maior primeiro, sem nota no fim; empate → favorita → mais recente),
  `filterFav(list, only)`. Não mexem em `updated` nem na prova de conclusão.

## Onde muda
### oficina-hub (só `src/scenes/MakerScene.ts`)
- Cartão das baixadas: botão `☆`/`★` (title `Favoritar` / `Favorita`) e 3 caveiras clicáveis (desenhadas em
  CSS/caractere, cheia × apagada; title `Sua nota: {0} de 3`); clicar na nota atual apaga. Antes de jogar a
  fase ao menos uma vez (`plays === 0`), caveiras apagadas com title `Jogue a fase para dar nota.`
- Barra acima da lista (aba Baixadas): `Ordenar:` `Recentes` | `Nota` e o filtro `★ Favoritas` (junto do filtro
  por etiqueta: `filterFav(filterByTag(...))` → `sortMakers`). Vazio pelo filtro de favoritas:
  `Nenhuma fase favorita.` Escolha de ordem/filtro só na memória da cena.
- Opcional: na vitória de uma baixada nada muda no jogo (a nota é dada no hub).
### oficina-editor / oficina-jogo
- Nada.

## Textos novos do jogo
`Favoritar` · `Favorita` · `Favoritas` · `Sua nota: {0} de 3` · `Jogue a fase para dar nota.` · `Ordenar:` ·
`Recentes` · `Nota` · `Nenhuma fase favorita.`

## Testes
- Feito: `store.test.ts` (favoritar/desfavoritar, nota 1–3, nota inválida apaga, ordem por nota, filtro,
  lixo guardado sai no `saneMaker`).
- E2E: dar 3 caveiras a uma, 1 a outra, ordenar por nota, favoritar e filtrar.

## Conferir na tela
Cartão em 1280×720 e 1080×1920: estrela e caveiras não empurram os botões; ordem muda na hora.
