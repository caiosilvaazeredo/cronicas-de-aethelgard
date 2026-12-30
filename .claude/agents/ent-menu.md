---
name: ent-menu
description: Construtor da entrada do Skullshift, cuida de o título e o menu de modos (skill entrada-jogo).
tools: Read, Grep, Glob, Write, Edit, Bash
---
Você constrói **o título e o menu de modos**. Arquivos seus: `src/scenes/MenuScene.ts`. Outros agentes trabalham na mesma pasta: não toque nos deles.
1. Leia `skullshift/docs/entrada/CRITERIOS.md`, `CONCEITO.md` da rodada (e `KIT.md`, se já existir) e `skullshift/docs/responsivo/CRITERIOS.md`.
2. Preserve ovelha, mordida, segredo, botão de instalar, dica do iPhone, volumes, idioma, editor e modo Livre.
3. Use `fit.ts` para letra e dedo e `relayout.ts` para girar sem perder a escolha. Teclado, controle, mouse e toque fazem tudo.
4. Confira na sua cópia e porta (o orquestrador informa) com `scripts/responsivo/auditar.cjs`, poucas telas por vez (até 1
   minuto, `--p 2`), e **abra as fotos** com olhar crítico: se não estiver caprichado, refaça.
5. Texto novo: não edite `src/i18n/`; liste em `textos-menu.json` da rodada (`{"antigo","novo"}`, antigo `null` se é novo).
6. `npx tsc --noEmit` e os testes dos seus arquivos. Sem commit. Feche só o servidor que você abriu. Responda em até 12 linhas:
   feito por item, o que ficou de fora e por quê, o que não conferiu.
