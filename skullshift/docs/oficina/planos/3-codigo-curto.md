# Item 3 — Código curto de 9 caracteres

**Objetivo:** um apelido curto e legível (`KXP-4M2-9QA`) para abrir uma fase guardada **neste navegador**
(ditar em voz alta, anotar, trocar de perfil no Versus local). O código longo `SKS1-` continua para outro computador.

**Limite (sem servidor):** o código curto é só um índice local (`localStorage`). Em outro navegador, aba anônima
ou computador ele **não existe**. Isso precisa estar escrito na tela, ao lado do código curto e no erro de leitura.

## Dados (contrato pronto, `src/maker/shortcode.ts`, módulo puro + armazenamento)
- Índice `skullshift.maker.short.v1` = `[{ s, u, at }]` (s = 9 símbolos sem hífen, u = uid, até 120; lixo → vazio;
  código ou uid repetido sai).
- Alfabeto `SHORT_ALPHABET` (32 símbolos, sem 0/O/1/I). `shortFrom(longCode, salt)` = 45 bits de dois FNV-1a.
- Uma fase tem **um** código (pedir de novo devolve o mesmo, mesmo depois de editar: aponta para a fase, não para a versão).
- API: `shortFor(uid, longCode)` (cria/grava; null se o armazenamento recusou), `shortOf(uid)`, `resolveShort(input, exists)`
  (uid ou null; limpa entradas de fases apagadas), `parseShort`, `looksShort`, `formatShort`.
- Não muda `Editable` nem o SKS1. Nenhum campo novo no `MakerLevel`.

## Onde muda
### oficina-hub (só `src/scenes/MakerScene.ts`)
- `shareDialog` (onde faz `encodeLevel('maker', ed)`): depois do código longo, bloco "código curto":
  `formatShort(shortFor(lv.uid, code))` em letra grande + botão `⎘ COPIAR` próprio + nota de limite (texto abaixo).
  Vale para minhas fases e baixadas (as duas têm uid local).
- `codeDialog`: aceitar os dois. Se `looksShort(ta.value)`: `resolveShort(v, (u) => !!getMaker(u))` → `play(getMaker(uid))`;
  sem resultado → nota de erro do código curto. Senão, o fluxo de hoje (`decodeLevel`). Placeholder `SKS1-… ou ABC-DEF-GHJ`.
- Cartão: se `shortOf(uid)` existe, mostrar pequeno (`#KXP-4M2-9QA`) — opcional, só se couber em 1080×1920.
### oficina-editor / oficina-jogo
- Nada.

## Textos novos do jogo (PT-BR)
`Código curto` · `Este código curto só funciona neste navegador. Para levar a fase a outro computador, use o código longo.` ·
`Cole o código de um amigo (SKS1-…) ou digite um código curto deste navegador.` (troca o texto atual do `codeDialog`) ·
`Código curto não encontrado neste navegador. Ele só vale onde foi criado; de outro computador, use o código longo (SKS1-).`

## Testes
- Feito: `src/maker/shortcode.test.ts` (alfabeto, estável, salt, formatar/ler, uma fase um código, colisão, fase apagada, lixo).
- E2E: criar fase → vencer → compartilhar → anotar o curto → "Jogar código" com o curto em minúsculas → joga a fase.
  Código curto inventado → mensagem de erro.

## Conferir na tela
Diálogo de compartilhar com os dois códigos (1280×720 e 1080×1920); erro do curto.
