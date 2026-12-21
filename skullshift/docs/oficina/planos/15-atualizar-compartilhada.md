# Item 15 — Atualizar fase compartilhada mantendo a identidade

**Objetivo:** o autor melhora a fase e manda um código novo; quem já tinha a fase baixada é avisado e a antiga
é substituída (mesmo uid local, nota e favorita ficam). Sem servidor: a identidade viaja dentro do código.

## Decisão
- O código SKS1 não tinha identidade. Agora leva `ed.props.share = { o, r }`: `o` = uid da fase no navegador
  do autor (`mk…`, 4–40 letras minúsculas/números), `r` = versão (inteiro 1–99999). Malformado → ausente
  (`saneShare` em `src/editor/goals.ts`, usado pelo `saneEditable`). Está em `PROP_KEYS` (o editor preserva).
- A identidade **só** existe no código e nas baixadas; a fase do autor não guarda `share` (o `shareEd` põe na
  hora). `share` não conta para a prova de conclusão (`gameplayKey`).
- A versão sobe quando o autor compartilha depois de mudar qualquer coisa que vai no código (fase, nome,
  descrição, etiquetas): `MakerLevel.rev?` + `MakerLevel.sharedSig?` (assinatura FNV de 32 bits).
- Códigos antigos (sem `share`) continuam entrando como fase nova, como hoje. Não há proteção contra alguém
  forjar `o` (sem servidor); por isso sempre há aviso antes de substituir.

## Dados / API (contrato pronto, `src/maker/store.ts`)
- `shareEd(uid)`: o `Editable` que vai para `encodeLevel('maker', …)` (com nome e `share`); null sem prova.
  Baixada passada adiante mantém a identidade de origem.
- `importCheck(ed)` → `{kind:'new'}` | `{kind:'mine'|'update'|'same'|'older', lv}` | null (inválido).
- `replaceMaker(uid, ed)`: troca a baixada mantendo uid, `fav`, `stars`, jogadas, vitórias e `created`; recorde
  e mortes por cenário saem.

## Onde muda
### oficina-hub (só `src/scenes/MakerScene.ts`)
- `share(lv)`: usar `shareEd(lv.uid)` no lugar de montar o `ed` à mão. Se `rev > 1`, nota:
  `Versão {0}: quem já tem esta fase recebe o aviso para trocar pela nova.`
- `codeDialog`: depois de `decodeLevel`, `importCheck(got.ed)`:
  - `new` → `importMaker` e jogar (como hoje);
  - `update` → caixa `Versão nova` com `Você já tem "{0}" (versão {1}). Este código traz a versão {2}.` e
    `A antiga será substituída: o recorde sai; a nota e a favorita ficam.` → `SUBSTITUIR E JOGAR`
    (`replaceMaker`) / `Cancelar`;
  - `same` → `Você já tem esta versão de "{0}".` → `JOGAR` a guardada;
  - `older` → `Este código é de uma versão mais antiga de "{0}" do que a que você tem.` → `JOGAR A MINHA`;
  - `mine` → `Esta fase é sua: ela está em Minhas fases.` → `Fechar`.
- Cartão: chip `v{0}` quando `rev`/`share.r` > 1 (opcional, pequeno).
### oficina-editor (só `src/editor/editor.ts`)
- Botão "Compartilhar (código)" da Oficina (`encodeLevel('maker', { ...lv.ed, props: { ..., name } })`, perto
  da linha 2042): trocar por `shareEd(uid)` (null → o fluxo de "faça a prova" que já existe). Texto do editor
  (PT, sem tradução): `Versão {n}: quem já tem a fase recebe o aviso para trocar.`
### oficina-jogo
- Nada.

## Textos novos do jogo
`Versão nova` · `Você já tem "{0}" (versão {1}). Este código traz a versão {2}.` ·
`A antiga será substituída: o recorde sai; a nota e a favorita ficam.` · `SUBSTITUIR E JOGAR` ·
`Você já tem esta versão de "{0}".` · `Este código é de uma versão mais antiga de "{0}" do que a que você tem.` ·
`JOGAR A MINHA` · `Esta fase é sua: ela está em Minhas fases.` ·
`Versão {0}: quem já tem esta fase recebe o aviso para trocar pela nova.` · `v{0}` · (`JOGAR`, `Cancelar`,
`Fechar` já existem).

## Testes
- Feito: `src/test/sane.test.ts` (share limpo/malformado), `store.test.ts` (versão sobe só com mudança, autor
  não guarda share, mine/new/same/update/older, substituir mantém uid/nota/favorita e tira recorde/mortes,
  código antigo = new, share não derruba a prova).
- E2E: autor compartilha v1, "outro navegador" (limpar storage) baixa, autor muda e compartilha v2, baixar v2
  → aviso → substituir → uma só baixada, com a nota mantida.

## Conferir na tela
Caixa de aviso em 1280×720 e 1080×1920 (nome longo de 40 letras cabe).
