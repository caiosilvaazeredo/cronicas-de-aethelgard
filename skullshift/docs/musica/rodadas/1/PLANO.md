# Plano da rodada 1 de música

Meta: a trilha deixa de soar "certinha e igual em toda volta" e passa a respirar, conversar (ocarina e violão) e contar
a fase, sem perder os motivos que já funcionam. Achados em `achados/`. O motor já mudou (GUIA.md, "Recursos do motor").

## Todos os compositores
1. **Retoque, não refaça.** Nota 5 em `melodia.md` ou "já está ótimo" em `harmonia.md`: só os itens 2 e 3 abaixo.
2. **Volta ímpar diferente**: toda seção de melodia que volta muito (A, A2 e a seção própria da fase) ganha `leadAlt`: c1-2 iguais,
   o resto responde de outro jeito. É o item de maior alcance. Comece pelas 4 cópias do achado 13 de melodia.
3. **Respirar e entrar fora do 1**: por volta de 1 frase em cada 4 começa com pausa no 1 ou com 2 notinhas de chamada. Toda
   frase de 4 compassos acaba em pausa curta (o tocador liga o que se encosta: sem pausa não há respiro).
4. **Violão que conversa** (`gui`): em 1 de cada 2 ou 3 finais de frase, no buraco da ocarina; por mundo, pelo menos uma seção em
   que o violão canta a melodia e a ocarina só responde.
5. **Baixo que anda**: inversões (`1.3`, `5M.#7`, `5m.b7`) nas seções calmas; pedal de verdade (`2.1`) em ameaça.
6. **Harmonia**: aplicar as trocas prontas de `harmonia.md` do seu mundo. Uma surpresa por fase, não em toda seção. Um pouco de
   `7`, `7M`, `9` onde a cena é calma.
7. **Drama**: `dyn` em rampa antes do auge e na chegada; pelo menos uma seção baixa por forma.
8. Evite os três compassos que circulam entre mundos (melodia, 14). Nada de melodia conhecida: confira a sua contra o que você sabe.
9. Não mexa em tom, andamento ou modo, salvo onde este plano manda. O motivo do mundo continua reconhecível.
10. Gravar antes e depois com o MESMO tocador, para comparar só a composição (`gravar.cjs`, arquivos em
    `/tmp/claude-0/s/541257890113/scratchpad/mus/rodada1/<compositor>/`).

Aceite geral: tsc e os testes de música passam; nenhuma nota acima de Fá5 (77); nenhuma seção fica mais de 3 dB acima da
mais forte de antes; em cada fase, a volta ímpar difere da par em pelo menos 2 seções.

## História em duas ideias curtas
- **Xamã Hex** (`5 4 3 7,`): um aceno torto, `dyn` até 0.45, nos sonhos `p_*` (é ele quem guia). Um por fase.
- **Memória** (`5, 1 2 3`, sem resposta): em `vila` e numa fase calma por mundo. A frase inteira só no centro, no final e na memória.
  A descida nunca é `5 3 2 1` depois dela (achado 2 de melodia): use `6 5 3`.
- **Masmorra** (nove `dungeon`): o mesmo gesto de abertura em todas: salto para cima até o b6, cai no 5, e um compasso calado em que
  o violão responde. Na escala de cada mundo, com o ritmo que couber nele.

## mus-comp-comeco (mare, pradaria, lagoa)
- Melodia 11 (`hightide` Enche, `windmill` W2), 12 (`lizardking` K), 13 (`swampgun` S2, `sharkking` Rei2), 15 (`gun1`).
- Harmonia 12 (`deck`, `crabs`, `wreck`, `sharkking`), 13 (`Cardume` c5-8), 14 (`pradaria/B`, `road/R`, `mangrove/K`).
- `pradaria:caravan`: uma seção que não feche em `2M 1`. `mare:coop_boss`: 6 de 7 seções fecham iguais; mude duas.
- `mare:masts`: na emenda da volta ímpar há um salto de 17 semitons; o teto é 14.

## mus-comp-meio (teias, bosque, minas)
- Melodia 6 (três valsas), 7 (`key5`, `gnomevillage`, `mushrooms`), 10 (`logriver` R3, `bosque` D).
- Harmonia 7 (A2 das minas com outro fecho; `flooded` em 3/4 com seções próprias), 10 (`webgun` Onda), 12 (`teias/A2`, `eggs`), 13
  (`cavein/Queda` c5-8), 15 (as três raspas). Tons: `treasury` 2 -> 0, `gnomeking` -3 -> -4 (harmonia 4).
- Silêncio escrito (ref-melodia 7): `darkcave`, `darkmine`, `flooded`.

## mus-comp-fim (forja, ceu, reino, centro, final)
- **Forja é o pior mundo** (harmonia 1 e 3, melodia 4): nenhuma fase com mais da metade das seções em `2 1`, e uma seção aberta por
  fase. `obsidian` (nota 2) pode ter as seções próprias reescritas. Câmbio flamenco (ref-arranjo 4) cabe aqui.
- Harmonia 6 (reino), 9 (céu), 12 (`ceu/A2`, `key3`), 15 (`mausoleum/U`). Melodia 7 (`doors`, `wingkey`), 13 (`winds`).
- `reino:dungeon/X1` não pode ter os acordes de `emberclouds/N`. `firewinds`: uma seção com outro fecho.
- `final`: não mexer nas notas. `centro:finale`: só a ordem (arranjo 8).

## mus-comp-acao (flight, voo-*, boss, versus, world, story, memory; menu não)
- **Urgente**: melodia 1 ("Parabéns" nos chefes) e 2 (contorno do Condado em `memory` e `story`). A vinheta em `music.ts` já mudou: desce
  `6 5 3`. Não mexa em music.ts.
- Melodia 3 (três voos com a mesma abertura), 5 (célula `1 1 2 1` no máximo 6 vezes por etapa), 8 (triunfo só na etapa 5; aqui vale
  melodia.md, não harmonia.md), 9 (respiro nos voos, sem perder o impulso).
- Harmonia 4 (`boss:lizardking` transpose -1 -> 1), 5 (versus com mais de um fecho), 11 (chefes que abrem iguais; `sharkking` em 3/4 só
  se as seções próprias ficarem fortes).
- Pedal de verdade nos chefes, um recurso novo por etapa (ref-arranjo 10), `cerco` cantado e diferente em cada rei, com o motivo dele.
- O dono reclamou de voo anticlimático: depois da mudança, cada etapa tem de ficar mais forte que a anterior (medir).

## Arranjo e encaixe com a fase (entrou depois; `achados/arranjo.md`)
Vem ANTES do `leadAlt` nas fases de correr: uma fase dura uns 40 s, e a parte forte tem de começar antes de 45 s.
- **Todos**: as formas novas prontas e os itens "Também" de "Por compositor", no fim de `arranjo.md`. Fase de ação ou fuga sem introdução
  do mundo (`intro: []`). `leadAlt` rende em quebra-cabeça, vila, mapa, masmorra e luta longa: comece por aí. O `gui` entra
  primeiro no 4º compasso das levadas que fazem sempre o mesmo gesto (achado 13).
- **mus-comp-comeco**: 5, 9, 10, 12. **mus-comp-meio**: 5, 9, 10, 12. **mus-comp-fim**: 5, 8 (`centro:finale` em `H A T B`, notas iguais), 10
  (`chase`, a onda que freia e dispara), 14.
- **mus-comp-acao**: 2 e 3 (voos do tamanho que têm: 34 s; o hino precisa tocar inteiro e o chefe passar do auge), 4 (1,5 dB ou mais por
  etapa, medido com `--tenso`), 11 (três desenhos de energia), 15.
- **Motor, já feito**: a entrada do chefe toca cheia e a luta abre no c1 do tema (1); rasgueado tenso segue o `dyn`, e abaixo de 0.5 só marca
  o 1 (6); camada calma mais presente, com as notas longas da melodia no ar (7).

## Não tocar
Menu; os motivos dos mundos; a lista "já está ótimo" de `harmonia.md`, fora os itens 2 a 4 de "Todos".
