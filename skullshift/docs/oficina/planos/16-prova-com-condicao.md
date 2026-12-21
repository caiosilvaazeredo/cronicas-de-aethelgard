# Item 16 — Prova de conclusão só com a condição cumprida

**Objetivo:** só libera compartilhar quem venceu cumprindo a condição de vitória; chegar ao fim sem ela
não conta vitória, recorde nem prova.

## Dados (contrato pronto)
- `clearMaker(uid, ms, goalOk = true)` em `src/maker/store.ts`: com `goalOk === false` devolve
  `{ first: false, record: false }` e não grava nada (testado).
- `editMaker` compara a fase sem `name`/`desc`/`tags`: mudar a condição (ou qualquer peça) zera `cleared`;
  mudar nome/descrição/etiquetas não (testado).
- Fases baixadas continuam `cleared: true` (o autor já provou com a condição, que vem no código).

## Onde muda
### oficina-jogo
- `src/scenes/GameScene.ts` → bloco `if (this.makerUid)` da vitória: `const ok = goalOk(st)`;
  `clearMaker(uid, runMs, ok)`. Se `!ok`: tela de falha (não `victory`), com o motivo (`Faltaram {0} ...`) e voltar/repetir.
- Prova feita com condição: o selo já existente `Prova de conclusão feita: já dá para compartilhar!` ganha a
  condição embaixo (`Desafio: {0}`).
- Teste do editor ("Testar daqui", começando no meio) não deve valer prova: hoje a vitória chama `clearMaker`
  igual; conferir com `setMakerReturn` e só passar `goalOk` verdadeiro quando o teste começou do início
  (anotar se já é assim).
### oficina-hub
- Nada novo além do item 1: o botão Compartilhar já depende de `cleared`.
### oficina-editor
- Nada.

## Textos novos do jogo
`DESAFIO NÃO CUMPRIDO` · `A prova de conclusão pede a condição cumprida.` (mais os do item 1).

## Testes
- Feito: `store.test.ts` ("condição não cumprida não conta vitória, recorde nem prova"; "a condição de vitória pede").
- Jogo: `rules.test.ts` → `goalOk` falso para `kills`/`coins` abaixo de `n` e depois de falha.

## Conferir na tela
Fase com "Pegue 5 moedas": chegar com 2 → tela de falha, hub continua sem Compartilhar; com 5 → selo de prova.
Mudar a condição no editor → hub volta a pedir a prova.
