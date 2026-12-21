# Item 11 — Peças recentes e favoritas na paleta; atalhos

**Objetivo:** as peças mais usadas ficam no topo da paleta (recentes automáticas + favoritas fixadas) e as 9
primeiras dessa faixa têm atalho de teclado.

## Dados
- Nada no `Editable` (preferência do editor, não da fase). Guardar no navegador em
  `skullshift.editor.palette.v1` = `{ fav: string[]; recent: string[] }` (chave = `kind` ou `kind:variante`,
  até 9 favoritas e 9 recentes), lido com try/catch e limpo (só textos, sem repetir, teto 9).
- Sem mudança de contrato.

## Teclas (conflitos)
- Hoje: `1`–`6` = altura do pincel, `0` = enquadrar, `+`/`-` zoom, letras das ferramentas, `F` busca, `T` testar,
  `P` foto, `?` ajuda, Ctrl+Z/Y/C/X/V/D/A/S, `Delete`, `PageUp/Down`, `Esc`, espaço.
- Decisão: atalhos das peças = **Shift+1 … Shift+9** lidos por `ev.code` (`Digit1`–`Digit9`), porque `ev.key`
  com Shift muda por teclado (`!`, `@`...). `1`–`6` continuam no pincel. Escolher a peça = mesmo efeito de clicar
  nela na paleta (fica pronta para colocar onde o mouse estiver / no próximo clique).

## Onde muda
### oficina-editor
- `src/editor/tools.ts` (puro, com teste em `tools.test.ts`): `paletteUse(state, key)` (põe no topo das recentes,
  teto 9), `paletteToggleFav(state, key)`, `paletteTop(state): string[]` (favoritas, depois recentes sem
  repetir, até 9), `sanePalette(v)`.
- `src/editor/editor.ts`: faixa "Favoritas e recentes" no topo da paleta com número 1–9 em cada peça; estrela
  (clique direito ou botão) para fixar; usar uma peça chama `paletteUse`; handler de teclado com `ev.shiftKey &&
  /^Digit[1-9]$/.test(ev.code)` antes do ramo `/^[1-6]$/`; `?` (ajuda) lista os atalhos novos. Só peças que
  `creatable(def)` aceita para a fase aberta aparecem.

## Textos novos
Nenhum do jogo (o editor é ferramenta, fica em PT): "Favoritas e recentes", "Fixar", "Desafixar", "Shift+1–9: peças do topo".

## Testes
`tools.test.ts`: ordem favoritas/recentes, teto 9, sem repetir, lixo guardado vira vazio.

## Conferir na tela
Colocar 3 peças diferentes → aparecem no topo em ordem; fixar uma → fica primeiro; Shift+2 pega a segunda;
`3` continua mudando a altura do pincel. Fase de quebra-cabeça não mostra peças que ela não aceita.
