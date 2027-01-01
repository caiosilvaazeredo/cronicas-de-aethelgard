# Rodada 6: INTERFACE

Medido em cópia congelada, Chromium sem placa de vídeo, antes e depois, em 1280x720 e 390x844.

| Item | Estado | O que mudou | Antes | Depois |
|---|---|---|---|---|
| QI5-02 | feito | `UIScene`: BLUR/HIDDEN abrem a pausa, sem som; ouvintes saem no `shutdown` | não pausava | pausa e o relógio da fase para; online não abre nada; funciona depois do giro |
| A11Y5-01 | feito | `game/assist.ts`; duas linhas na aba AJUDA | não existia | ver abaixo |
| A11Y5-02 | feito (resto) | raio do mapa não é criado; `warnMark` fica acesa e parada | alfa 0,1 a 1 piscando | alfa fixo, mesma duração |
| A11Y5-04 | feito | `speechMs`: lento 1,6; normal 1; rápido e instantâneo 0,85 | 4767 ms | 7617 ms no lento |
| A11Y5-07 | feito | `readable` (fit.ts) clareia o nome do HUD até 4,5:1; anel do balão `0x8a98a8` | ver abaixo | ver abaixo |
| A11Y5-10, QI5-06 | quase tudo já feito | RESERVA e CORRER (o pique) já tinham cartão e tecla; entrou a frase do passe | sem o passe | frase em MAIS GOLPES |
| VIS-05 | feito | figurantes atrás das placas, mais apagados, sem azul, a 150 px ou mais de uma placa | cobria "[Q] BLOQUEIA." | placa inteira |
| VIS-04, QI5-10 | já estava resolvido | anel na profundidade 10,5 (outra rodada) | placa legível | igual |
| VIS-21 | feito | teia atrás de quem está preso, alfa 0,6, escala 2 | cobria o corpo todo | pose visível |
| VIS-10 | feito | fundo escuro (alfa 0,6) atrás dos pontos de cenário, só deitado | sem fundo | com fundo |
| QI5-05 | feito | `Boss.calmFor`: o Tubarão só deixa falar na maré alta, o Minotauro não quando está tonto; "Mundo 1/9" | fala inteira na maré baixa (4862 ms) | 0 ms no normal |

## Ajudas (A11Y5-01)
- Rede de segurança: a 1ª queda de cada ponto de volta (água, lava, céu) devolve à última borda firme e seca.
- Escudo de osso: o 1º golpe de cada ponto de volta empurra e não derruba (inclui a ferida do mar e do caranguejo).
- Recarregam no ponto de volta seguinte e ao renascer. Desligadas por padrão.
- Só na história a pé: fora do voo, vila, dungeon, prova, Oficina, sem fim, Versus, coop e online.
- Ligou em qualquer momento da partida: não grava tempo, medalha nem fantasma, e a vitória diz isso.
- Medido em `shore`: sem ajuda a queda mata; com a rede, 0 mortes na 1ª queda e morte na 2ª seguida;
  com o escudo, o 1º golpe não derruba e o 2º derruba.
- NÃO medido: a meta do achado (robô agressivo com 2 mortes ou menos em `shore` e `floodgates`).

## Contraste (A11Y5-07, sobre o contorno)
Azul de 4,27 para 4,59; vermelho de 4,02 para 4,53. Anel apagado de 2,22 para 5,78.
(A mudança do azul é pequena aos olhos: ele já estava perto do limite.)

## Coop e determinismo (A11Y5-04)
- `coopscene.ts` e `coop.ts` não mudaram. O tempo a mais é só do balão, na GameScene, e acaba assim que outra fala chega.
- Balão em `coop_1`: 4717 ms no normal, 7533 no lento, 4000 no rápido.
- Falas que faltavam e posições iguais nas três velocidades. O resumo (hash) NÃO foi comparado quadro a quadro.

## Auditoria (10 aparelhos, 8 telas, pt-BR)
- As opções novas cabem deitado e em pé, sem achado nenhum na aba AJUDA.
- Sobraram 6 letras pequenas em MAIS GOLPES com dois jogadores e 2 colisões na aba JOGO: as mesmas de antes.

## Ficou de fora
- Tubarão no texto lento: a fala passa 1,2 s para dentro da maré baixa (ela dura mais que a maré alta).
- Mapa em pé: nomes da direita continuam saindo da tela até o mapa rolar. Com zoom 1 as placas se encavalam.
- Relâmpago do casarão (`level.ts`) ainda não lê "Clarões na tela": arquivo de outro agente.
- A placa do lagarto (`level.ts`) diz "Pique"; Como jogar diz "CORRER". Vale unificar.
- Idiomas: só pt-BR foi visto; os textos novos ainda não têm tradução.
