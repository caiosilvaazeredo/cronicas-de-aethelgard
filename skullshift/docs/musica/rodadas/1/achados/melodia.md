# Achados de melodia, rodada 1

Revisei as 470 seções com melodia do jogo (17 temas e 131 fases), em graus, ritmo e semitons.

**O que é medida e o que é suposição.** Contagens, tempos, notas e repetições foram medidos nas partituras. As melodias conhecidas
do achado 1 e do achado 2 foram escritas de memória e comparadas por intervalo; o "soa como" é suposição, e vale
alguém ouvir. Todo o resto sobre como o jogador sente também é suposição.

**As propostas** usam o formato de `score.ts` e já passaram pelo compilador: compassos fechados, primeira nota no acorde e nada acima
de Fá5. Ninguém as ouviu. "c3" quer dizer compasso 3 da seção.

**Cruzamento com os outros achados.** Não repito aqui o que já está em `ref-melodia.md` (entrada fora do tempo 1, silêncio, `leadAlt`, mapa dos
leitmotivs) nem em `harmonia.md`. Concordo com as prioridades dos dois; onde discordo, está dito no achado.

## Resumo

1. Os chefes têm trechos com as notas exatas de "Parabéns pra você". É o conserto mais urgente.
2. O tema da memória tem o contorno do tema do Condado, de O Senhor dos Anéis. Ele aparece na história, nos créditos e numa vinheta.
3. Três dos cinco voos usados no jogo abrem com as mesmas 8 notas, e a música de vitória toca antes de o chefe cair.
4. Na Forja, a melodia fecha do mesmo jeito (2 e depois 1) em 17 de 39 seções, além do fecho de acordes que a harmonia já apontou.
5. Não há agudo estridente: nenhuma nota da ocarina passa de Fá5.

## Achados, do mais grave ao menos

### 1. Chefes: notas de "Parabéns pra você" (grave)
- **Onde:** `boss`. Com os intervalos exatos: seção E c1 (tema, queen, gnollking, lizardking), `sharkking` arpao c1 e c2 e mordida c1,
  `treasury` saco c3 e c5. Com o mesmo contorno em outra escala: D c3 e `goblinking` incendio c1.
- **Evidência:** em `treasury`, saco c3 é Lá Lá Si Lá Ré Dó#, igual ao primeiro verso. Em `sharkking`, arpao c1 é Lá Lá Si Lá Mi Ré, igual
  ao segundo verso, e o c2 é Dó Dó Ré Dó Fá Mi, igual ao primeiro. O ritmo é outro (quatro colcheias iguais).
- **Por que incomoda:** todo mundo conhece essa música. Se o jogador reconhecer, o chefe vira piada. Também fere a regra de não ter
  trecho reconhecível.
- **Proposta:** manter a célula `1 1 2 1` e mudar só a saída dela, sem o salto de quarta ou quinta seguido de um passo para baixo.
  - E c1: `4 4 5 4 6:3 1'`
  - D c3: `5 5 6 5 1':2 5 1'`
  - arpao c1 e c2: `1 1 2 1 5:2 3 5 | 6 6 7 6 1':3 6`
  - mordida c1: `1' 1' 2' 1' 5':2 3' 1'`
  - saco c3: `6 6 7 6 4:3 2`; saco c5: `4 4 5 4 6:3 1'`
  - incendio c1: `5 5 6 5 3:3 5`
- A, chifres, pechincha e ouro têm o mesmo desenho, mas com o 2 abaixado os intervalos já não batem. Podem ficar.

### 2. Memória e história: contorno do tema do Condado (grave)
- **Onde:** `memory` A c1-2, C c1-4 e Z c1-2 (A2 c1-2 quase igual), `story` O e O2 c1-2, e a vinheta `MEMORY_THEME` em `src/game/music.ts`.
- **Evidência:** depois da nota de entrada, a frase é dó ré mi sol mi ré dó, sete notas com os mesmos intervalos, em maior e devagar.
- **Por que incomoda:** é uma das melodias mais conhecidas da fantasia, e flauta doce ou ocarina em andamento calmo aumenta a semelhança.
- **Proposta:** guardar a cabeça `5, 1 2 3 5`, que liga a memória à luta final, e mudar a descida.
  - `memory` A c2 e Z c2: `6 5 3:6`; A2 c2: `7 5 3:6`
  - `memory` C c2: `4 5 2:4 -:2`; C c4: `5 6 3:4 -:2`
  - `story` O e O2 c2: `1' 7 5:4 -:2`
  - Plantar a memória nas vilas (técnica 5 da referência) continua valendo, desde que só com a cabeça `5, 1 2 3`.
  - A vinheta precisa da mesma mudança. Ela fica fora de `themes/`, então o coordenador tem de dizer quem mexe.

### 3. Voos: a mesma abertura em três fases (grave)
- **Onde:** `flight:skyroute` A c1-2, `flight:flight` cavalga c1-2, `flight:duskflight` asas c1-2.
- **Evidência:** as três começam com `1:3 5:3 1':2 | 2':1.5 1':1.5 5:5`, as mesmas 8 notas e durações. O gesto 1-5-1' nesse ritmo aparece em
  31 compassos de 18 seções, também em `ceu` C, `reino` C, `forja` A2, `teias` e `boss:princes`. O motivo comum é intencional, mas
  hoje ele volta sem mudança.
- **Por que incomoda:** mudam o tom e a escala, não a melodia. O jogador sente que o voo novo é o anterior.
- **Proposta:** deixar o motivo inteiro com `skyroute`. Nos outros, o salto fica e o ritmo muda.
  - cavalga c1-2: `1:1.5 5:1.5 1':3 7:2 | 2':3 7:1 5:4`; c5: `1:1.5 5:1.5 1':3 3':2`
  - asas c1-2: `1:4 5:4 | 2':3 7:1 1':4`

### 4. Forja: a melodia também fecha sempre igual (grave)
- **Onde:** o mundo `forja` inteiro. Os acordes estão no achado 1 de `harmonia.md`; concordo. Aqui fica só a melodia.
- **Evidência:** em 17 das 39 seções de 8 compassos, a ocarina acaba o c7 no 2 e pousa no 1 no c8.
- **Por que incomoda:** se só o acorde do c7 mudar, a melodia continua dizendo "acabou" no mesmo lugar.
- **Proposta:** a harmonia pede uma seção aberta por fase, com outro fim de melodia. Dois fins prontos:
  - B em aberto, acordes `4 4 7 7 6M b3M 7 2`, c7-8: `7:3 6 4:2 2:2 | 2:5 -:3`. Esta versão substitui o `4/7` de lá.
  - `forgegate` P fechando por `7 1`, acordes `1 2 1 1 4 7 7 1`, c7-8: `7:3 6 4:2 2:2 | 1:6 -:2`. É alternativa ao `4/7`: escolher uma.

### 5. Chefes: a célula `1 1 2 1` cansa (médio)
- **Onde:** `boss`, pior em `coop_boss` (14 vezes em 61 s na última etapa), `treasury` (12 em 60 s) e `gnollking` (12 em 56 s).
- **Evidência:** ela aparece 61 vezes, em 30 das 45 seções. Além disso, `cerco` tem a mesma melodia nos dez chefes.
- **Por que incomoda:** ajuda a unir os chefes, mas em luta repetida vira martelo e apaga o motivo próprio de cada um.
- **Proposta:** no máximo 6 por etapa. Em investida c3, c5 e c6, trocar parte das células pelo passo do troll (`1:2 1:2 2:2 1:2`), que é
  dele. Dar a cada chefe um `cerco` com o próprio motivo nos c1 e c3 e manter a subida do c4.

### 6. Bosque: três valsas com a mesma abertura (médio)
- **Onde:** `mushrooms` M1 c1, `key5` E3 c1, `gnomevillage` P4 c1.
- **Evidência:** as três, em 3/4, abrem com `5:1.5 4:0.5 5 3 1:2`. Em `key5`, E1 e E3 usam um só ritmo em 10 de 16 compassos, e a primeira
  frase de E3 bate no ponto mais alto 5 vezes.
- **Por que incomoda:** são fases do mesmo mundo e perdem a cara própria. Em `key5` o jogador para para pensar e ouve isso muitas vezes.
- **Proposta:** a abertura fica com `mushrooms`.
  - E3 c1-4: `3:2 5:3 1' | 6:2 4:3 2 | 1:2 3:3 5 | 2':2 7:3 -`
  - P4 c1: `3:1.5 4:0.5 5 1' 5:2`; P4 c5: `3:1.5 4:0.5 5 3' 1':2`

### 7. Fases de pensar com volta curta (médio)
- **Onde:** `bosque:key5` (74 s), `centro:doors` (71 s), `bosque:gnomevillage` (71 s), `bosque:mushrooms` (73 s), `reino:wingkey` (86 s, mas só 58 s diferentes).
- **Evidência:** em cinco minutos, `key5` e `doors` dão cerca de quatro voltas. Em `doors`, P e P2 têm os c1, c3 e c4 iguais, e P2 toca duas vezes.
  Em `mushrooms`, M1 volta aos 31 s, a repetição mais cedo do jogo. Todas passam do mínimo de 60 s do guia.
- **Por que incomoda:** quebra-cabeça é onde se fica mais tempo parado.
- **Proposta:**
  - `doors` P2 c1: `1':2 b7 6 5:2`; c3: `4 5 6:2 1':2`. Somar uma seção só de violão antes da última P2.
  - `key5`: uma seção nova em notas longas entre E4 e a volta de E1.
  - `mushrooms`, forma: `M1 M2 M5 M3 M1 M4 M2` (M1 volta aos 41 s, e a emenda da volta não o repete).
  - `wingkey`: uma quinta seção no lugar da segunda W1.

### 8. Voos: a vitória toca cedo demais (médio)
- **Onde:** `flight:plane`, etapas 3, 4 e 5 (`vitoria`); `flight:flight`, etapas 3, 4 e 5 (`aurora`).
- **Evidência:** essas etapas são as três partes da vida do chefe. A seção de triunfo está em todas, desde a primeira.
- **Por que incomoda:** quando o jogador vence, o triunfo já tocou várias vezes. O dono já tinha reclamado de voo anticlimático.
- **Proposta:** guardar o triunfo para a etapa 5.
  - `plane`: etapa 3 `diabrete investida`, etapa 4 `incendio investida`.
  - `flight`: etapa 3 `rei constelacao`, etapa 4 `duelo gloria`. A etapa 5 fica como está.
- Discordo de `harmonia.md` num ponto: lá consta que a vitória em maior só chega no fim; pelas etapas, ela toca desde a primeira parte da vida.

### 9. Voos: a ocarina não respira (médio)
- **Onde:** `flight:plane` (35 s sem pausa, desde `vitoria`), `skyroute` (31 s, desde T), `stormflight` (29 s), `duskflight` (26 s).
- **Evidência:** as pausas são 1% do tempo em `flight`, contra 7% a 16% nos mundos. Há notas longas, mas ligadas à seguinte.
- **Por que incomoda:** sem silêncio, o auge não se destaca e o ouvido cansa.
- **Proposta:** a referência tira os voos da técnica do compasso mudo; concordo. Basta uma pausa curta no fim de cada frase de 4 compassos, com resposta do violão.
  - vitoria c4: `#2' b3' #2' 4':3 -:2`
  - `skyroute` S c4: `3':1.5 2':1.5 5:3 -:2`

### 10. Rio de troncos: a melodia bate no teto (médio)
- **Onde:** `bosque:logriver` R3 c1-4; em menor grau, `bosque` D c1-4.
- **Evidência:** em R3, a primeira frase toca o 1' quatro vezes, e 6 de 8 compassos têm o mesmo ritmo. Em D são três toques e 14 colcheias seguidas.
- **Por que incomoda:** sem um ponto mais alto único, a seção mais forte soa plana.
- **Proposta:** R3 c1: `5 5 3 5 4:1.5 3:0.5 1:2`. O 1' passa a chegar só no c3, e o c5 vira a volta forte.

### 11. Trechos que soam como exercício (médio)
- **Onde:** `mare:hightide` Enche, `pradaria:windmill` W2, `forja:chase` F5 c1-4, `forja:geysers` E2 c1-3.
- **Evidência:** Enche e W2 têm 7 de 8 compassos no mesmo ritmo. F5 são 4 compassos de acorde quebrado. E2 repete um grupo de três notas descendo.
- **Por que incomoda:** a ideia combina com cada fase (maré, pás do moinho), mas a melodia vira escala de estudo.
- **Proposta:** quebrar o padrão uma vez por frase. `harmonia.md` elogia os acordes de Enche e F5; concordo, e eles não mudam.
  - Enche c4: `1':5 -`; c6: `4':4 3' 2'`
  - W2 c4: `4:3 7:5`; c6: `1':4 6:2 4':2`
  - F5 c2: `6:3 4:3 2:2`; c4: `1':3 6:3 4:2`

### 12. Rei Lagarto: o auge vem na primeira nota (leve)
- **Onde:** `lagoa:lizardking` K c1 e c5, os começos das duas frases.
- **Evidência:** cada frase começa na nota mais alta e a toca três vezes. No jogo todo, 339 de 920 frases têm o auge no primeiro
  quarto e 362 depois do meio; o guia pede depois do meio.
- **Por que incomoda:** a fúria começa no máximo e só desce.
- **Proposta:** K c1: `3':3 2' 1':1.5 5:1.5 1'`. O 5' fica para o c3.

### 13. Voltas quase iguais dentro da mesma fase (leve)
- **Onde:** `ceu:winds` V e Vb (49 notas seguidas iguais), `lagoa:swampgun` S e S2 (30), `mare:sharkking` Rei e Rei2 (26), `versus` A e A2 (24).
- **Por que incomoda:** mudam o violão e o fim; a ocarina diz a mesma coisa.
- **Proposta:** concordo com a técnica 12 de `ref-melodia.md`: c1-2 intactos, c3-4 novos. Em Vb, c3: `1' 7 1' 4':3`. Com `leadAlt` no motor,
  estas quatro são as primeiras da fila.

### 14. Compassos prontos que circulam entre os mundos (leve)
- **Onde:** nove mundos ou temas.
- **Evidência:** `2':3 1' 7:2 4:2` aparece 9 vezes, em 9 temas. `6:3 5 4:2 2:2` aparece 11 vezes, em 7. O ritmo `3 1 2 2` está em 264 de 3680
  compassos, em 16 dos 17 temas.
- **Por que incomoda:** sozinho, ninguém nota. Somado, dá um sotaque igual a tudo.
- **Proposta:** não refazer nada por isso. Em seção nova ou mexida, evitar esses três e usar o ritmo do motivo do mundo.

### 15. Fases de ação apoiadas em nota repetida (leve)
- **Onde:** `pradaria:gun1` G c1, c3 e c5; `forja:magma` H1 c1, c3 e c5.
- **Evidência:** a cada dois compassos a frase recomeça com a nota repetida, em outro grau. `gun1` ainda usa a melodia T, que toca em outras
  seis fases. Em `magma`, o motivo do mundo só aparece invertido (H2).
- **Por que incomoda:** a ação fica clara, mas sobra pouco para cantarolar. O recurso é bom (técnica 8 da referência); falta contraste.
- **Proposta:** em `gun1`, trocar um dos dois G da forma por uma seção nova que cante o motivo pontuado em galope. Em `magma`, abrir H3 com o
  motivo da Forja no agudo.

## Notas por tema e fase

5 é ótimo, 4 é bom, 3 pede retoque, 2 pede mudança. A nota é opinião minha, apoiada nas medidas. "Música diferente" conta cada
seção uma vez só. Em voos, chefes e luta final, a volta é por etapa.

| Tema | Fase | Nota | Volta (s) | Música diferente (s) | Comentário |
|---|---|---|---|---|---|
| menu | (tela inicial) | aprovada | | | Já aprovada pelo dono; não avaliada aqui. |
| world | (tema) | 4 | 108 | 108 | Motivo de salto e volta claro, oito melodias, respiro; G e Z são quase só violão |
| mare | (tema) | 4 | 83 | 69 | Motivo de quinta claro; D guarda o auge |
| mare | shore | 4 | 97 | 83 | O chamado 5 5-6 5 3 é fácil de lembrar |
| mare | crabs | 5 | 85 | 49 | Pausas que "beliscam", ritmo só dela |
| mare | hightide | 3 | 114 | 86 | Enche: 7 de 8 compassos no mesmo ritmo (achado 11) |
| mare | wreck | 4 | 93 | 80 | Lamento e Tábuas contrastam bem |
| mare | deck | 4 | 87 | 74 | Giga e canhão com pausa; Giga2 é quase cópia |
| mare | undersea | 4 | 109 | 87 | Notas longas e silêncio; cara própria |
| mare | floodgates | 4 | 118 | 88 | Alavanca: 6 de 8 iguais, mas com pausa que mexe; serve ao quebra-cabeça |
| mare | masts | 4 | 103 | 77 | A melodia sobe com o jogador |
| mare | reef | 4 | 95 | 82 | B6 dá cor; motivo de A aparece pouco |
| mare | sharkking | 4 | 112 | 80 | Rei marcante; Rei2 repete 26 notas |
| mare | p_mare | 4 | 110 | 78 | Sonho calmo, pausas certas |
| mare | coop_boss | 4 | 103 | 88 | Pergunta e resposta vazias para a dupla |
| mare | dungeon | 4 | 114 | 88 | Porão com pausas; volta longa |
| pradaria | (tema) | 5 | 80 | 80 | Motivo pontuado forte, auge no 4' depois do meio |
| pradaria | road | 5 | 116 | 98 | Melhor desenvolvimento do motivo |
| pradaria | key1 | 4 | 107 | 68 | Engrenagem com pausas, não cansa |
| pradaria | stampede | 4 | 83 | 68 | E0 longe, E1 perto: conta a fase |
| pradaria | gun1 | 3 | 93 | 62 | Repetição de notas em G e mesmo T de outras fases |
| pradaria | boneyard | 4 | 119 | 79 | Motivo invertido, sombrio |
| pradaria | farm | 5 | 89 | 59 | Motivo em valsa, quatro melodias próprias |
| pradaria | tallgrass | 5 | 123 | 92 | Frases que param de repente; o silêncio é o susto |
| pradaria | caravan | 4 | 93 | 62 | Q1 usa o ritmo inteiro de A, salvo pelo modo |
| pradaria | windmill | 3 | 107 | 89 | W2: 7 de 8 compassos em 3+3+2, só arpejo (achado 11) |
| pradaria | gnollking | 4 | 91 | 60 | Oitavas quebradas com cara de rei |
| pradaria | p_vila | 4 | 123 | 82 | Passos que tropeçam |
| pradaria | p_pradaria | 4 | 109 | 89 | Arpejo de Z é leve, mas canta no c3 |
| pradaria | vila | 4 | 123 | 82 | Canção simples e boa |
| pradaria | emporio | 4 | 96 | 77 | Gingado próprio |
| pradaria | dungeon | 4 | 120 | 69 | J e J2 contrastam bem |
| lagoa | (tema) | 5 | 125 | 104 | Síncope 1,5+1,5+1 dá identidade única |
| lagoa | swampedge | 5 | 125 | 125 | Apresenta o motivo e varia |
| lagoa | lilypads | 4 | 92 | 65 | Valsa lídia, leve |
| lagoa | swamptide | 4 | 107 | 75 | Maré em quatro retratos |
| lagoa | poisonmarsh | 5 | 112 | 89 | B5 venenoso e a resposta vazia |
| lagoa | fisherman | 4 | 125 | 83 | Canta bem; D tem 14 colcheias sem descanso |
| lagoa | deeplagoon | 4 | 98 | 98 | Pouca nota, muito espaço |
| lagoa | swampgun | 3 | 87 | 70 | S2 repete 30 notas de S e começa com corrida |
| lagoa | mangrove | 4 | 118 | 98 | Contorno bom |
| lagoa | lizardvillage | 4 | 93 | 75 | Dança; volta de 93 s com três melodias |
| lagoa | lizardking | 3 | 88 | 70 | K começa cada frase no ponto mais alto (achado 12) |
| lagoa | p_lagoa | 4 | 81 | 63 | Arrancada surpreende |
| lagoa | coop_2 | 4 | 119 | 99 | Eco escrito para dois |
| lagoa | dungeon | 4 | 93 | 56 | Boa cor eólia |
| teias | (tema) | 4 | 80 | 80 | Motivo sinuoso 1 7 1 b2; C só de violão |
| teias | cave | 4 | 100 | 100 | Gota com eco |
| teias | nest | 4 | 111 | 92 | Patinhas em meia colcheia, muito próprio |
| teias | webbridge | 4 | 107 | 89 | Fio: 6 de 8 iguais, com pausa no meio |
| teias | key2 | 4 | 107 | 85 | Troca e Pensar: pergunta e solução |
| teias | darkcave | 5 | 82 | 82 | Silêncio de verdade; melodia rara |
| teias | cocoons | 4 | 80 | 80 | Embalo; 30 notas repetem dentro da volta |
| teias | webgun | 4 | 109 | 75 | Tiro em três notas |
| teias | princes | 4 | 88 | 88 | Zumbido da abelha inconfundível |
| teias | eggs | 4 | 89 | 89 | Casca com pausas; Mãe é o A em outra cor |
| teias | queen | 5 | 103 | 103 | Trono e Coroada com auge tardio |
| teias | p_teias | 4 | 69 | 69 | Sonho com buracos |
| teias | dungeon | 3 | 77 | 77 | Só uma seção própria com melodia; 75 por cento é o tema |
| forja | (tema) | 3 | 98 | 81 | Bom motivo, mas os finais se repetem no mundo inteiro (achado 4) |
| forja | forgegate | 4 | 122 | 87 | Marcha que abre o portão em G2 |
| forja | chase | 3 | 95 | 81 | F5 é arpejo de estudo; finais iguais |
| forja | key3 | 4 | 115 | 72 | Quatro melodias próprias em 3/4 |
| forja | lavatide | 4 | 122 | 87 | L1 sobe, L3 baixa: conta a maré |
| forja | geysers | 3 | 125 | 94 | E2 é sequência de três notas; finais iguais |
| forja | forgegun | 4 | 99 | 71 | Rajada com pausa |
| forja | obsidian | 5 | 127 | 91 | Notas soltas e silêncio, leve para pensar |
| forja | anvil | 4 | 120 | 86 | Martelada clara |
| forja | magma | 3 | 108 | 77 | Motivo do mundo fica apagado; finais iguais |
| forja | volcano | 4 | 118 | 84 | V3 respira antes de V2 |
| forja | p_forja | 4 | 115 | 77 | Sonho com espaço |
| forja | dungeon | 4 | 96 | 80 | Síncope própria em U1 |
| bosque | (tema) | 4 | 83 | 83 | Motivo dançante; D martela o 1' três vezes |
| bosque | woods | 4 | 102 | 85 | Entrada simpática |
| bosque | key4 | 5 | 113 | 94 | Notas com pausas, leve, 94 s de música diferente |
| bosque | mushrooms | 3 | 73 | 52 | Volta de 73 s; M1 volta aos 31 s (achados 6 e 7) |
| bosque | treetops | 5 | 105 | 87 | Nota de 6 tempos e sequência que sobe |
| bosque | key5 | 2 | 74 | 61 | Quebra-cabeça com volta de 74 s, 10 de 16 compassos no mesmo ritmo, auge batido 5 vezes |
| bosque | logriver | 3 | 87 | 72 | R3 bate no 1' quatro vezes em quatro compassos |
| bosque | acorngun | 4 | 84 | 70 | Noz em meia colcheia; região alta |
| bosque | moss | 4 | 87 | 68 | S2 com pausas; S2 ocupa 44 por cento |
| bosque | gnomevillage | 3 | 71 | 47 | 71 s de volta, abertura igual à de mushrooms e key5 |
| bosque | gnomeking | 4 | 106 | 88 | Rei pomposo; Q2 com #5 |
| bosque | p_bosque | 4 | 97 | 78 | Eco e empréstimos |
| bosque | dungeon | 4 | 92 | 77 | X1 X2 bons |
| minas | (tema) | 5 | 111 | 74 | Motivo com pausa no meio, reconhecível na hora |
| minas | mineentry | 4 | 148 | 111 | Poeira desce, Boca respira |
| minas | gun2 | 4 | 125 | 94 | Tiro com pausa; Rajada canta |
| minas | cavein | 4 | 124 | 91 | Queda desce, Corre sobe |
| minas | darkmine | 5 | 120 | 76 | Escuro de verdade; Chama devolve o motivo |
| minas | goldvein | 4 | 130 | 90 | Veio abre no 7, cor própria |
| minas | dynamite | 5 | 122 | 105 | Pavio: tensão e silêncio depois do estouro |
| minas | flooded | 4 | 143 | 102 | Onda larga |
| minas | bluefire | 4 | 98 | 62 | Volta de 98 s, Azul aos 0 e 36 s |
| minas | treasury | 4 | 129 | 111 | Moedas; Sombra é ótimo susto |
| minas | goblinking | 5 | 143 | 123 | Conta: a contagem das pepitas é ideia única |
| minas | p_minas | 3 | 78 | 47 | 78 s, três melodias curtas |
| minas | coop_1 | 4 | 115 | 96 | Degraus com pergunta e resposta |
| minas | coop_3 | 4 | 120 | 86 | Teia com buracos para a dupla |
| minas | dungeon | 4 | 129 | 111 | #4 dá o perigo |
| ceu | (tema) | 4 | 80 | 80 | Chamado 5 4 5 1' claro e com auge tardio |
| ceu | sky | 4 | 102 | 85 | Abre com calma |
| ceu | emberclouds | 4 | 89 | 74 | Notas soltas em N |
| ceu | winds | 3 | 90 | 90 | V e Vb têm 49 notas seguidas iguais (achado 13) |
| ceu | meteor | 4 | 107 | 76 | M2 com espaço para os impactos |
| ceu | embergun | 4 | 82 | 69 | Motivo em rajada |
| ceu | firewinds | 4 | 73 | 73 | F3 pergunta com silêncio |
| ceu | cloudcastle | 4 | 103 | 103 | Marcha nobre |
| ceu | skykey | 4 | 113 | 94 | Calmo, não cansa |
| ceu | emberbees | 4 | 85 | 71 | Zumbido com #4 |
| ceu | p_fogo | 4 | 94 | 94 | Degraus longos |
| ceu | dungeon | 4 | 103 | 86 | Tenso e contido |
| reino | (tema) | 4 | 99 | 99 | Corte e voo bem apresentados |
| reino | wingsgate | 5 | 99 | 99 | Fanfarra e S com apojaturas |
| reino | wingcastle | 4 | 94 | 79 | K com auge em 4' |
| reino | wingkey | 3 | 86 | 58 | Volta de 86 s, só 58 s diferentes |
| reino | wingwinds | 4 | 97 | 81 | Notas longas que planam |
| reino | winggun | 4 | 92 | 64 | Variação boa em três andares |
| reino | wingguard | 4 | 107 | 71 | G2 cresce até 4' |
| reino | p_asas | 4 | 94 | 56 | Motivo devolvido em dórico |
| reino | dungeon | 4 | 86 | 69 | X1 com soluço rítmico |
| centro | (tema) | 5 | 87 | 87 | Motivo do Hex que cai, sombrio e claro |
| centro | stairs | 4 | 91 | 72 | Cada compasso sobe um degrau |
| centro | mausoleum | 4 | 121 | 81 | Marcha fúnebre própria |
| centro | doors | 3 | 71 | 57 | 71 s; P e P2 têm três compassos iguais (achado 7) |
| centro | library | 4 | 119 | 95 | Sussurro de E e silêncio no fim |
| centro | dark | 5 | 102 | 77 | O mais corajoso em silêncio |
| centro | finale | 5 | 87 | 87 | Hex em maior: conta a história |
| boss | (tema) | 3 | 45/52/58 | 117 | Célula forte, mas lembra "Parabéns" em E e cansa (achados 1 e 5) |
| boss | volcano | 4 | 54/54/61 | 129 | Martelo próprio; chifres ok |
| boss | queen | 4 | 52/52/58 | 123 | Patas com b5 |
| boss | princes | 4 | 43/49/55 | 110 | Asas 1-5-1'; pausas do duelo |
| boss | sharkking | 2 | 45/52/58 | 116 | Arpao e mordida têm as notas de "Parabéns" |
| boss | gnollking | 4 | 50/50/56 | 118 | Uivo com apojatura, próprio; osso bate no 2' |
| boss | gnomeking | 4 | 45/51/57 | 114 | Gorro dançante |
| boss | treasury | 2 | 47/53/60 | 120 | Saco tem dois compassos de "Parabéns"; célula 12 vezes em 60 s |
| boss | goblinking | 3 | 44/51/57 | 114 | Incendio abre com o contorno de "Parabéns" |
| boss | lizardking | 4 | 53/53/60 | 126 | Estalos com pausa |
| boss | coop_boss | 3 | 54/54/61 | 128 | Célula 14 vezes em 61 s na última etapa |
| final | (tema) | 5 | 53/53/53 | 160 | O duelo dos dois motivos é o ponto alto da trilha |
| memory | (tema) | 3 | 126 | 126 | Linda, mas os dois primeiros compassos são o contorno do Condado (achado 2) |
| story | (tema) | 3 | 132 | 132 | H e P ótimos; O herda o achado 2 |
| versus | (tema) | 4 | 80 | 80 | Chamada e resposta; A e A2 muito iguais |
| flight | (tema) | 4 | 12/25/25/25 | 86 | Motivo comum bem definido (esta versão não toca em fase nenhuma) |
| flight | plane | 3 | 12/23/23/23/23/35 | 94 | Vitória tocada antes da vitória; 35 s sem pausa |
| flight | skyroute | 4 | 12/25/25/31 | 80 | A dona natural do motivo |
| flight | stormflight | 4 | 12/23/23/29 | 76 | Ostinato de trovão; 29 s sem pausa |
| flight | duskflight | 4 | 13/26/26/32 | 97 | Hino e adeus bonitos; abertura repetida |
| flight | flight | 3 | 12/24/24/24/24/36 | 95 | Abertura igual à do skyroute; aurora cedo |

## O que já está ótimo e não deve ser tocado

- **Menu:** aprovado pelo dono.
- **`final`:** o duelo dos dois motivos (DU) e a virada para maior (TR). O achado 2 não mexe na cabeça do motivo, para não quebrar isso.
- **`centro`:** A, `dark` e `finale`. O motivo do Hex que cai e o silêncio da casa escura.
- **`minas`:** o motivo com pausa no meio, a contagem das pepitas em `goblinking` (Conta), o Pavio de `dynamite` e a fase escura `darkmine`.
- **`pradaria`:** A e A2, `road`, `farm` e `tallgrass`, onde a frase para de repente.
- **`lagoa`:** a síncope do motivo, `swampedge` e `poisonmarsh`.
- **`teias`:** `darkcave`, `queen` e o zumbido da abelha em `princes`.
- **`mare:crabs`**, **`forja:obsidian`**, **`bosque:treetops`**, **`bosque:key4`** e **`reino:wingsgate`**: cada um tem um ritmo que é só seu.
- **Região da ocarina:** nenhuma melodia passa de Fá5. Qualquer mudança deve manter isso.
