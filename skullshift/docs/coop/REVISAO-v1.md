# Modo Coop "O Elo Partido": revisão da v1 (commit 7d7e07c)

Documento do `coop-revisor` (dezembro de 2026). Revisei os docs de `docs/coop/` (GDD-COOP, HISTORIA, MECANICAS,
FASES, ARQUITETURA, TESTES-v1 com as voltas 1 e 2), o código do coop (`coop.ts`, `coopboss.ts`, `coopscene.ts`,
`coopslot.ts`, `coopsave.ts`, `coopLevels.ts`, `coopbalance.ts`, `coopart.ts`, `ui/coophud.ts`, `CoopScene.ts`,
`data/coop.ts`) e os ganchos em `GameScene`, `UIScene`, `MenuScene`, `puzzle.ts`, `field.ts`, `sea.ts`,
`net/match.ts` e `touch.ts`. Testei no jogo em http://localhost:5176 (cópia congelada `frozen2`, com os arquivos do
coop iguais aos de 7d7e07c). Os scripts e as capturas do revisor ficaram no rascunho da sessão, fora do repositório.
Não mudei nenhum arquivo do jogo.

## Veredito: **APROVADO** (com 5 ressalvas leves, nenhuma impede a v1)

## O que conferi

| Item | Resultado | Evidência |
|---|---|---|
| Compilação e testes | `tsc --noEmit` limpo; Vitest com **83 arquivos e 846 testes verdes** (inclui `coop*.test.ts`, `coophooks.test.ts` e o novo `coopbalance.test.ts`) | rodado no repositório |
| História intacta | Fase 1 da história: 1 jogador, `coop` indefinido, caixa de reserva ligada, 0 erros. Os ganchos só agem com a lista de jogadores do coop (`puzzle`/`field`/`sea`) ou com `mode === 'coop'` (`UIScene.addCoopHud`, layout `LANDSCAPE_COOP` do toque, `updateCheckpoint`). `this.coop?.dispose()` no `shutdown` não faz nada fora do coop | `telas.cjs historia` |
| Versus intacto | 2 caveiras, caos ligado, `coop` indefinido, 0 erros. `match.ts`: `saneMode` só aceita coop com fase e dificuldade válidas; qualquer outra coisa é Versus | `telas.cjs versus`, `match.ts:43` |
| Determinismo | Nenhum `Math.random`, `Date.now`, `performance.now` nem `Math.sqrt/sin` nas regras (`coop.ts`, `coopboss.ts`, `coopscene.ts`, `coopbalance.ts`, `data/coop.ts`). Os `Math.random` da `GameScene` são só de efeito visual e som, e já existiam antes do coop. O aviso `+N` da queda da dupla é só desenho (`popText`), não mexe no estado. `coopbalance` usa `SeededRng` e tem teste "mesma semente, mesma luta" | grep + testes |
| Chefe calibrado | A investida agora só acerta até 170 px do chão e só quem está à frente do centro (`coopboss.ts:315`), com teste. No jogo, um robô meu bem simples (o alvo fica a 300 px, o outro bate nas costas, os dois **pulam duas vezes no aviso laranja**, sem aparar, sem passe e sem fugir das pedras), **sem nenhuma ajuda**, levou o troll de **28 a 5 no Fácil** (na volta 2 os robôs paravam em 17). Os 15 pulos coincidiram com as 15 investidas. Perdeu por fim de jogo, o que bate com a tabela do MECANICAS §6.1 (Fácil: 2,4 tentativas em média, 17% vencem na 1ª) | `rev-chefe.cjs easy` |
| Degrau só no chão (S2-4) | `stepCheck` recusa a base no ar (`coop.ts:611`). O teste novo cobre o ar e o chão. O doc MECANICAS foi atualizado | `coop.test.ts` |
| Aviso da vida do troll (S3-6) | Numa queda da dupla, aparece `+N` e "queda da dupla" sobre o troll, e a barra sobe junto. O texto está em `strings.json` e nos 11 idiomas | `coopscene.ts:739` |
| Ajuda por aparelho (S3-5) | No PC aparece a ajuda de teclado, no celular em pé a de toque ("Toque em ◀ ▶…"). A do controle (Y troca, X dificuldade) bate com os `hotkey` (`PAD.Y` = trocar, `PAD.X` = dificuldade), e as setas do controle trocam o aparelho em `update()`. A ajuda acompanha o jeito de jogar enquanto se está na tela | `telas.cjs pc / em-pe` |
| Fala "ESTOU ESPERANDO. QUATRO… TRÊS…" (S4-1) | Virou "Pico! Estou te esperando aqui na frente.", que não confunde mais com a contagem da câmera | `data/coop.ts:250` |
| Fluxo do menu | COOP → abertura → dupla → mapa → fase, no PC e no celular em pé. 0 erros de página (fora o 404 conhecido do `leveledits.json` do GitHub) | `telas.cjs` |

## História paralela e cânone

Ela fica de pé ao lado do jogo principal:

- **Tempo**: a noite do prólogo e os mundos 1 e 2. Nesse tempo, o Rei Gnomo e o Rei Goblin da Tocha (`areas.ts`)
  ainda estão vivos, então os dois "reis querem o elo" sem que ninguém mude de destino. A "tocha só minha" de Pico
  é uma boa piscadela para o Rei Goblin da Tocha.
- **O elo** é um pedaço das correntes que partem no mapa do mundo. O texto nunca diz o que ele é nem que os reis
  são selos (`grep` em `data/coop.ts`: nenhum "selo", "coroa", "fragmento" nem "memória"). O estalo do final casa
  com a queda de um rei (o Rei Gnoll, pela linha do tempo) sem dizer qual.
- **O Xamã e Ossian** aparecem uma vez, mudos e de longe (`'v'` em `coop_3`). Pico e Bolota conversam entre si,
  o que o GDD-COOP §3 permite como exceção dentro do coop. O troll fala como chefe, igual aos chefes da história.
- **O dom das formas** vir "junto com o elo" é coerente com o segredo do jogo principal: a força vaza da prisão do
  Xamã, e nada confirma isso em texto.
- A ludonarrativa funciona: o elo é leve para dois e pesado para um, e o chefe diz "só passa um" e perde por causa
  dessa regra.

## Ressalvas (não bloqueiam; vão para a v1.1)

| # | Problema | Dono |
|---|---|---|
| R1 | **Geografia da visão do Xamã.** A fronteira goblin/gnomo fica a leste no mapa do mundo (Minas 1100,255; Bosque 1085,455), e Ossian, nos mundos 1 e 2, está a oeste (Maré 210,490; Pradaria 170,300). Ver "uma caveira pequena" ao lado do Xamã dali é forçado. Dá para manter como ambiguidade de propósito (o `lore.ts` fala de outros "Ossians" antes dele), mas isso precisa ficar escrito no HISTORIA §6. Outra saída é a legenda dizer "lá no meio da ilha" | roteirista |
| R2 | **Bolota sai com dois gêneros.** A `CoopScene` diz "Gnoma de funda" e as falas usam "presa", mas o GDD e o HISTORIA dizem "gnomo de funda". Basta alinhar os docs (feminino) | diretor / roteirista |
| R3 | **Falta a volta 3 dos testes com o 7d7e07c.** Ainda não houve: o chefe com o robô que pula no aviso laranja até vencer (no Fácil e no Padrão), a volta do `coop_2` c2 (passe do lagarto sobre a água) com passe de verdade, e a captura do aviso `+N`. Com esse robô, os robôs da volta 2 também não fecham a `coop_2`, porque não passam a forma | testador |
| R4 | **A simulação de equilíbrio usa corpo 40×60** (`coopbalance.ts`), e no jogo o corpo é 30×50 (`Fighter.ts`). Isso é conservador (deixa a luta um pouco mais difícil do que no jogo), mas o MECANICAS §6.1 deve dizer isso, para ninguém recalibrar em cima do número errado | mecânicas / programador-jogo |
| R5 | **Detalhes de código**: o comentário "Sem gestos…" ficou solto em cima do `TEAM_HINT` e o `COOP_DEVICES` perdeu o dele (`CoopScene.ts:85`); o `airStepUsed` sobrou no estado e no hash (está documentado, então é inofensivo) | programador-ui / programador-jogo |
