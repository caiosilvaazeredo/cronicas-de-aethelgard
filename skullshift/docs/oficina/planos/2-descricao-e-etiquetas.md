# Item 2 — Descrição e etiquetas; filtro no hub

**Objetivo:** cada fase tem descrição (até 140 letras) e até 2 etiquetas de uma lista fixa; o hub filtra por
etiqueta. As duas viajam no código SKS1 (em `props`).

## Dados (contrato pronto)
- `Editable.props.desc?: string` — `saneDesc`: espaços/quebras viram um espaço, pontas aparadas, até 140 letras
  (conta por caractere, emoji = 1), vazia → ausente. `DESC_MAX = 140`.
- `Editable.props.tags?: string[]` — `saneTags`: só ids de `MAKER_TAGS`, sem repetir, até `TAGS_MAX = 2`, vazia → ausente.
- `MAKER_TAGS` (id no código → texto do jogo): `curta` Curta · `longa` Longa · `enigma` Quebra-cabeça ·
  `combate` Combate · `voo` Voo · `plataforma` Plataforma · `dificil` Difícil · `iniciante` Iniciante. `tagText(id)`.
- `store.ts`: `setMakerInfo(uid, { desc?, tags? })` (limpa, grava, **não** pede nova prova; `''`/`[]` apagam),
  `makerDesc(lv)`, `makerTags(lv)`, `filterByTag(list, tag|null)`.

## Onde muda
### oficina-hub (só `src/scenes/MakerScene.ts`)
- Cartão: descrição (2 linhas, reticências) e as etiquetas em "pílulas" (`tr(tagText(id))`).
- Botão "Detalhes" nas Minhas fases: caixa com textarea (`maxlength=140` + contador `{0}/140`) e as 8 etiquetas
  marcáveis (no máximo 2; a terceira desmarca/bloqueia) → `setMakerInfo`.
- Barra de filtro acima da lista: "Todas" + 8 etiquetas, nas duas abas; filtro com `filterByTag` junto do filtro
  de estilo que já existe. Lista vazia pelo filtro → aviso.
### oficina-editor / oficina-jogo
- Nada (o editor preserva `desc`/`tags` porque estão em `PROP_KEYS`). Opcional depois: mostrar a descrição na
  abertura da fase.

## Textos novos do jogo
`Curta` · `Longa` · `Quebra-cabeça` · `Combate` · `Voo` · `Plataforma` · `Difícil` · `Iniciante` · `Detalhes` ·
`Descrição` · `Etiquetas (até 2)` · `Todas` · `{0}/140` · `Nenhuma fase com esta etiqueta.` · `Salvar` (deve existir).

## Testes
- Feito: `sane.test.ts` (limpeza de desc/tags), `store.test.ts` (setMakerInfo, filtro, importação mantém etiquetas).
- Hub: e2e do testador (marcar etiqueta, filtrar, compartilhar, baixar e ver etiqueta).

## Conferir na tela
Hub 1280×720 e 1080×1920: cartão com descrição longa (140) não estoura; 2 etiquetas cabem; filtro muda a lista.
