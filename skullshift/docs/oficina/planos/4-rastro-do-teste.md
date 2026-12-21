# Item 4 — Rastro do último teste no editor

**Objetivo:** ao voltar do "Testar" para o editor, aparece por onde o herói passou (linha pontilhada) e onde
morreu (marcas), como guia para ajustar a fase. Vale para qualquer fase do editor, inclusive a Oficina.

## Dados (contrato pronto, `src/editor/trail.ts`, módulo puro)
- Não vai no código SKS1 nem no `localStorage`: memória + cópia em `sessionStorage` (`skullshift.trail.v1`,
  um rastro só; sobrevive a recarregar a aba). `saneTrail` limpa o que for lido de lá.
- `TestTrail = { key, runs: number[][], deaths: number[], end: 'win'|'fail'|'quit'|null }`. Posições do mundo em
  px inteiros (x desde o começo da fase, y para baixo), listas planas `[x0,y0,x1,y1,...]`.
- Um rastro por teste (de "Testar" até voltar). Cada reinício da fase (`trailBegin`) e cada morte começam um
  **traço** novo (a linha não pula até o ponto de controle). Tetos: 1500 pontos somando tudo (o traço mais
  longo fica com um sim um não; o último ponto fica), 12 traços (os mais recentes), 60 mortes.
  Amostra a cada 100 ms e só se andou 12 px.
- Chave: `trailKey(def.id, makerUid)` → `maker:<uid>` na Oficina, senão o id da fase.
- `trailGrid(x, y)` → `{ g, h }` na grade do editor (g em tiles desde o início; h em tiles acima do chão).

## Onde muda
### oficina-editor (só `src/editor/editor.ts`)
- `test(here)`: antes de iniciar, `trailArm(trailKey(this.def.id, this.maker))`.
- Ao abrir o editor (`openEditor` / volta de `backToEditor`): `trailDisarm()`, depois
  `lastTrail(trailKey(def.id, maker))` e desenhar numa camada por cima do mapa e abaixo das peças
  (`pointer-events:none`): SVG com uma polyline por traço (`stroke-dasharray`, branco com contorno escuro;
  traços anteriores mais apagados, o último forte), uma marca ✖ vermelha em cada morte (title "Morreu aqui"),
  bandeirinha no último ponto se `end === 'win'`. Converter com `trailGrid` + `tp()` (mesma conta de x/altura
  das peças). Redesenhar no zoom.
- Menu Exibir: "Rastro do último teste" (liga/desliga; ligado por padrão quando há rastro; sem rastro, item
  apagado com dica). Inserir, apagar ou trocar cenários → `clearTrail()` (o rastro ficaria fora do lugar).
### oficina-jogo (só `src/scenes/GameScene.ts`)
- No começo da partida (perto de onde `makerUid` é definido): se `mode === 'story'` e
  `trailArmed() === trailKey(LEVELS[i].id, this.makerUid)`, `trailBegin(chave)` e marcar `this.trailOn = true`.
- `update`: com `trailOn`, `trailSample(p0.x, p0.y, time)` do jogador 0 (vivo).
- Morte do jogador 0 (onde hoje chama `diedMaker`, mas também fora da Oficina): `trailDeath(x, y)`.
- Vitória (`storyWin`): `trailEnd('win')`; falha da condição (`makerFail`): `trailEnd('fail')`;
  `shutdown` da cena: `trailEnd('quit')` (não faz nada se já acabou).
### oficina-hub
- Nada.

## Textos novos do jogo
Nenhum (o editor é ferramenta, em português): "Rastro do último teste", "Morreu aqui",
"Sem rastro: teste a fase (T) para ver por onde o herói passou."

## Testes
- Feito: `src/editor/trail.test.ts` (armar/desarmar, intervalo e distância, traço novo na morte e no reinício,
  tetos, lixo no sessionStorage, conversão para a grade).
- Testador (e2e): testar uma fase, andar, morrer, F2 → existe `.ed-trail` com polyline e marca de morte.

## Conferir na tela
Editor 1280×720 e 1080×1920: rastro alinhado com o chão (pular num vão e morrer → ✖ no vão); zoom mantém o
alinhamento; desligar no menu some.
