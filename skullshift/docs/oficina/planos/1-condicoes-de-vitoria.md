# Item 1 — Condições de vitória opcionais

**Objetivo:** o criador escolhe uma condição (sem morrer, sem pular, derrotar N, pegar N moedas,
tempo limite) e a fase vira um desafio. Sem condição, vale só chegar ao fim (como hoje).

## Dados (contrato pronto)

- `Editable.props.goal?: LevelGoal` = `{ k: GoalKind; n?: number }` (`src/editor/goals.ts`, reexportado em `model.ts`).
- `GoalKind`: `nodeath` | `nojump` | `kills` (n 1–99, inicial 5) | `coins` (n 1–999, inicial 10) | `time` (n 10–600 s, inicial 60).
- Tabela `GOALS` (texto com `{0}`, `min`, `max`, `def`) e `GOAL_KINDS` (ordem do editor).
- `saneGoal` (em `sane.ts`): tipo desconhecido → ausente; `n` arredondado e preso nos limites; `n` ausente → `def`; `nodeath`/`nojump` sem `n`.
- `goal` está em `PROP_KEYS`: viaja no SKS1, `applyEditable` copia para a fase, `mountMaker` (slot.ts) limpa antes de montar.
- Mudar a condição muda o jogo: `editMaker` pede nova prova (testado).
- Condição só vale na Oficina (`GameScene.makerUid`); nas fases da campanha editadas ela é ignorada.

## Onde muda

### oficina-jogo
- `src/maker/rules.ts` (novo, puro) + `rules.test.ts`:
  `goalStart(goal?, nowMs)`, `goalEvent(st, 'death'|'jump'|'kill'|'coin', n=1)`, `goalTick(st, nowMs)`,
  `goalFailed(st): string|null` (motivo), `goalOk(st)` (chamar na chegada), `goalProgress(st): {have, need}|null`,
  `goalLeft(st, nowMs)` (segundos restantes no `time`).
- `src/scenes/GameScene.ts`: em `init`, `goalStart(LEVELS[idx].goal)` se `makerUid`. Eventos: morte do jogador
  (perto do `deaths++`), pulo (o `Fighter` toca `sfx('jump')`; ler pelo `jumps`/estado do jogador 0 no `update`, sem
  mexer em `Fighter.ts`, ou expor um contador em `src/game/Fighter.ts` — dono jogo), inimigo morto pelo jogador 0
  (onde já faz `stat('kills')`), moeda (onde chama `addCoins`; na Oficina contar sem dar ouro).
  `nodeath`/`nojump`/`time` quebrados → falha imediata: banner e reinício da fase em ~2 s.
  Na chegada (`clearMaker`): `kills`/`coins` sem o número → falha (ver item 16).
- `src/scenes/UIScene.ts`: linha do desafio no alto (texto do objetivo + progresso `{0}/{1}` ou segundos restantes);
  banner de falha.

### oficina-editor
- `src/editor/editor.ts` → `renderProps` (só com `this.maker`): seletor "Condição de vitória" (Nenhuma + `GOALS`) e,
  para `kills`/`coins`/`time`, campo numérico com `min`/`max`. Gravar com `setProp('goal', saneGoal(...))`
  (`undefined` = nenhuma). O editor é ferramenta: rótulo em PT, mas as opções usam `tr(GOALS[k].text)` igual ao jogo.

### oficina-hub
- `src/scenes/MakerScene.ts` → cartão: ícone/linha com `trf(GOALS[g.k].text, g.n ?? 0)` de `makerGoal(lv)`.

## Textos novos do jogo (PT-BR)
`Vença sem morrer` · `Vença sem pular` · `Derrote {0} inimigos` · `Pegue {0} moedas` · `Vença em até {0} segundos` ·
`Desafio: {0}` · `{0}/{1}` (já pode existir) · `DESAFIO PERDIDO` · `Você morreu.` · `Você pulou.` · `O tempo acabou.` ·
`Faltaram {0} inimigos.` · `Faltaram {0} moedas.` · `Sem condição (só chegar ao fim)`.

## Testes
- Feito: `src/test/sane.test.ts` (limpeza e ida/volta pela fase), `src/maker/store.test.ts` (condição pede prova).
- Jogo: `rules.test.ts` — cada condição: cumpre, quebra, limites; sem condição sempre ok.

## Conferir na tela
Criar fase → propriedades → "Derrote 3 inimigos" → testar: HUD mostra 0/3; chegar ao fim com 1 → desafio perdido;
com 3 → vitória. "Sem pular": pular → banner e reinício. Compartilhar e baixar: o cartão mostra a condição.
