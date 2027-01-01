# Referências de melodia, motivo e forma (rodada 1)

**Como ler.** *Fonte*: o que a fonte citada diz. *Medido*: contei nas partituras. *Suponho*: leitura minha, a conferir
com o ouvido do dono. Não ouvi nenhuma trilha; nenhuma melodia alheia foi transcrita. Vários textos foram lidos por
resumo automático da página; os marcados † só pelo trecho que a busca mostrou: antes de citar fora daqui, abra o original.

## O que medi na trilha atual
468 melodias distintas de `src/game/themes` (sem `menu` e `versus`), lidas com o `parseLead` do jogo.

| Medida | Valor | Leitura |
|---|---|---|
| Seções em que **todo** compasso começa com nota no tempo 1 | 88% | o traço mais uniforme da trilha |
| Frases de 4 compassos que entram depois do 1 | 52 de 913 (6%) | quase nunca há síncope de entrada |
| Fins de frase com anacruse (1 a 3 notas curtas que empurram para a frase seguinte) | 31 de 908 (3%) | idem |
| Seções de 8 compassos | 91% | bom para encaixar, quadrado em excesso |
| Formas em que uma seção com melodia volta nota por nota na mesma volta | 139 de 203 | e na volta ímpar (`alts`) só o violão muda |
| Pausa dentro da seção (mediana) | 8% | 35% das seções têm menos de 5% |
| Notas repetidas em seguida (mediana) | 3% | quase tudo anda por grau ou salto |
| Ponto mais alto tocado uma vez só | 72% | bom, manter |
| Motivo dos voos (`1 5 1'`) fora dos voos | boss, céu, forja, reino, teias | leitmotiv já bem plantado |
| Motivo da memória (`5, 1 2 3`) e do Hex (`5 4 3 7,`) | memória: centro, final, epílogo e `minas:cavein`; Hex: centro, final | **nenhum sonho `p_*` prepara os dois** |

Motivos, contornos e picos estão bem. O ganho está em **onde a frase começa, no silêncio, na volta variada e em plantar os
dois leitmotivs da história**.

## As 12 técnicas
Os exemplos são originais e passaram pelo `compile`: somas certas, notas entre MIDI 53 e 74, tempos fortes em nota do acorde.
São demonstração de técnica: o compositor escreve os seus.

### 1. Entrar fora do tempo 1 · Super Mario Bros., tema de superfície
- **Por que funciona.** *Fonte*: a melodia sincopada em dois corre sobre tercinas da percussão, e daí vem o balanço [1]; para
  Kondo, música que não reflete o ritmo do jogo vira fundo [2]. *Suponho*: a anacruse, da mesma família, liga as frases e
  esconde a emenda do laço (não achei fonte que diga isso).
- **Escrever.** Pausa no 1 (`-:1`) na 1ª frase, ou 2 notas de `:1` no fim do compasso 4 ou 8 que apontam para a próxima. Uma ou
  duas vezes por seção; em estrada, mina, bosque, vila. O baixo do violão segura o 1.
- **Exemplo** (`pradaria`, `alternado`, dyn 0.55), acordes `1 4 7 1`:
  `-:1 5 3 5:2 3 1:2 | 4:5 - 1 2 | 4:1.5 5:0.5 4 2:3 7, 2 | 1:4 -:2 2 4`

### 2. Célula curta que volta logo, fora de ordem · Super Mario Bros.
- **Por que funciona.** *Fonte*: a forma medida é intro e A B B C A D D C D, não A B C D; dentro do B os compassos seguem
  a b a c a b d e; 72% do tema é repetição interna [3]†. Repetir exatamente dá mais vontade de cantar junto do que variar [4]†.
- **Escrever.** Na seção gancho, compasso 1 = compasso 3, com 2 e 4 diferentes. Na forma, `A B B2 C A`. Só no tema: se
  toda seção fizer isso, cansa. Alvo: 4 ou 5 ritmos diferentes em 8 compassos (41% das seções já repetem no 5 o ritmo do 1).
- **Exemplo** (`bosque`, `marcha`, dyn 0.5), `1 2 1 5`: `3 5:2 3 1:4 | 4 6:2 4 2:4 | 3 5:2 3 1:4 | 2:3 7, 5,:2 -:2`

### 3. Blocos que se ligam em qualquer ordem · Ocarina of Time, Hyrule Field
- **Por que funciona.** *Fonte*: Kondo não queria que o jogador voltasse da masmorra e achasse "the same song droning on"; fez
  cerca de 20 componentes de 8 compassos, sorteados, cada um acabando num acorde que leva a qualquer outro [5]. (Outro relato da
  palestra de 2007 fala em 12 frases para montar uma melodia de 8 [2].)
- **Escrever.** Toda seção do meio acaba em `5`, `5sus` ou `7`, com a melodia no 2, 4, 5 ou 7; só a última fecha no 1. Aí a volta
  ímpar pode ter outra ordem. **Pedido ao motor**: `formAlt?: string[]`, usada em `alts` (hoje `alts` repete a mesma ordem; confirmar
  se o laço aceita comprimentos diferentes: o mais simples é exigir o mesmo total de compassos). Ganham mais: mapa, vila, `emporio` e quebra-cabeças.
- **Exemplo**: o compasso 4 do exemplo 2 é esse fim aberto (`5`, melodia 2, 7 e 5 graves).

### 4. Motivo de poucas notas, que serve de molde · canções da ocarina; Hollow Knight
- **Por que funciona.** *Fonte*: para a ocarina, Kondo só tinha 5 notas, e disse que isso dificultou compor [6]; os motivos do
  jogo usam, na maioria, 5 notas ou menos [7]†. Larkin baseia tudo em "one or two very super simple themes", um molde melódico [8].
- **Escrever.** O motivo cabe em 1 compasso, com 3 ou 4 alturas e um ritmo próprio; os outros compassos o mudam de grau.
  Teste: escreva só o ritmo; se não reconhecer o mundo, refaça.
- **Exemplo** (`minas`, `arpejo`, dyn 0.45), `1 7 4 1`: `3:2 1 5:3 -:2 | 2:2 7, 4:3 -:2 | 4:2 1 6:3 5 4 | 3:2 2 1:3 -:2`

### 5. Plantar o tema aos pedaços e colher inteiro · Journey, Undertale, Ori
- **Por que funciona.** *Fonte*: "There is only one theme in Journey, and it evolves through the whole game" [9]†. Em Undertale,
  fragmentos escondidos antecipam ligações da história, e os temas se juntam no fim [10]. Em Ori 2 combinou-se guardar o tema
  principal para quando pesasse mais [11]†, e ele entra por cima na última arena de um chefe, avisando que está acabando [12].
- **Escrever.** 3 ou 4 notas na cauda de uma frase, `dyn` ≤ 0.45, no modo do mundo e sem resolver. **Proposta de mapa**: Hex
  (`5:3 4 3 7,:3`) torto nos sonhos `p_*`, que são guiados pelo Xamã; memória (`5, 1 2 3`) sem resposta em `vila` e numa fase
  calma por mundo; a frase inteira só no centro, no final e no epílogo. Um aceno por fase, não mais.
- **Exemplo** (`ceu:p_fogo`, `lento`, dyn 0.35; a memória passa no compasso 2), `4 7 3 1`:
  `6:3 5 4:4 | -:5 5 1' 2' | 3':6 -:2 | 5:1.5 4:0.5 2:2 1:4`

### 6. O mesmo contorno com outra roupa · Undertale (Asgore, Mettaton), Ori 2
- **Por que funciona.** *Fonte*: um motivo de Undertale muda de caráter quase só por ir de 6/8 a 4/4; outro volta com a melodia
  igual e harmonia mais cheia [10]; em "Waterfall" volta mais lento [13]. Em Ori 2 a mesma melodia é triste numa faixa e animada noutra [12].
- **Escrever.** Muda **uma ou duas** coisas: durações dobradas, `meter` 3 ou 4, acorde de partida (melodia no 1 sobre `6`, `4`,
  `b6M`), ou `mode`. Mantenha a ordem de sobe e desce. Mudar tudo apaga o parentesco.
- **Exemplo** (motivo da pradaria alargado e sobre o 6 menor, `lento`, dyn 0.35), `6 b3M 4 1`:
  `1:3 2 3:4 | 5:6 4:2 | 6:3 5 4:4 | 3:2 2:2 1:4`

### 7. Silêncio que fala · The Last of Us, Breath of the Wild
- **Por que funciona.** *Fonte*: Santaolalla fala em "eloquent silence", que puxa quem assiste e se liga às notas dos dois lados
  [14]; é trilha de ronroco, violão e banjo [15]†, perto da nossa. Em Breath of the Wild os vãos tiram a espera pela próxima nota, e a
  música não enjoa como um laço [16].
- **Escrever.** Em fase escura, água funda, quebra-cabeça e vila: **um compasso mudo inteiro** (`-:8`) a cada 4, `groove: 'respiro'`, e
  25% a 40% de pausa na seção. Não em fuga, tiro ou voo. Só 4% das seções têm compasso mudo hoje.
- **Exemplo** (`minas:darkmine`, `respiro`, dyn 0.25), `1 4 1 5m`: `5:3 4 3:2 -:2 | -:8 | 5:3 7 3:2 -:2 | -:5 2:3`

### 8. Contorno comum e uma esquisitice só · Banjo-Kazooie; estudo dos "earworms"
- **Por que funciona.** *Fonte*: músicas que grudam têm contorno geral comum (sobe numa frase, desce na outra) e, junto, saltos
  inesperados ou mais notas repetidas que o normal [17] (canções pop, não jogos). Kirkhope usou o trítono para opor Banjo e Kazooie,
  e sugere que melodia cantável libera a harmonia estranha [18].
- **Escrever.** Uma marca por mundo, sempre no mesmo lugar da célula, com passos em volta: lagoa tem a 6ª, minas o #4. Nota
  repetida é o recurso menos usado (3%): 3 iguais antes do salto, com articulação clara (`:1`, sem `^`).
- **Exemplo** (`forja`, `marcha`, dyn 0.65), `1 2 1 1`: `1 1 1 #4:2 3 1:2 | 2 2 2 5:2 4 2:2 | 3 3 3 6:2 5 3:2 | 1:1.5 2:0.5 1:4 -:2`

### 9. Seção B que muda o ritmo e esconde a tônica · Chrono Trigger, Secret of the Forest
- **Por que funciona.** *Fonte*: volta de 2:13 em intro, tema 1, tema 2, tema 1 e ponte, de 8 compassos cada (a ponte tem 2 a mais).
  O tema 2 cai como o 1, mas com ritmo contrastante; a tônica só aparece na ponte, que fecha o ciclo e prepara o próximo [19].
- **Escrever.** B sem nenhum acorde `1` (parta do `4`, `6`, `3` ou `b3M`), metade das notas por compasso de A e uma célula que A
  não tem. Se A tem pontuada, B não. Ponte de 2 compassos (`chords: '5sus 5'`) quebra o 8+8+8.
- **Exemplo** (`lagoa`, contra o A sincopado; `arpejo`, dyn 0.4), `4 5 3 7`:
  `6:5 1' 6:2 | 5:4 2:4 | 3:5 5 7:2 | 4:4 2:2 -:2`

### 10. Apertar a célula para acelerar sem mudar o andamento · Undertale (Run!, chefe Flowey)
- **Por que funciona.** *Fonte*: "Run!" agrupa 6+6+4 semicolcheias em 4/4, com sensação de compressão; o motivo mau de Flowey fica
  cada vez mais frenético, até o dobro da velocidade [10]. (6+6+4 semicolcheias é o nosso 3+3+2 em colcheias.)
- **Escrever.** Célula de 1 compasso, duas vezes; meio compasso, duas vezes; duas notas em alternância; então pausa ou nota longa
  no auge. `dyn` sobe entre seções. Para fuga, tiro e a troca de etapa do chefe.
- **Exemplo** (`forja:chase`, `galope`, dyn 0.85), `1 2 1/2 1/2`:
  `1:3 5:3 4:2 | 2:3 6:3 5:2 | 1:1.5 5:1.5 4 2:1.5 6:1.5 5 | 3 5 3 5 4 6 4 6`

### 11. Duas melodias feitas para tocar juntas · Undertale (faixa 071), Outer Wilds (Travelers)
- **Por que funciona.** *Fonte*: dois temas ouvidos separados aparecem juntos, como se "were always meant to sing together" [10]. Em
  Outer Wilds cada viajante toca parte da mesma canção, e no fim elas se juntam [20]†. *Suponho*: a recompensa vem de reconhecer.
- **Escrever.** `lead2` **escrita** (não `'tercas'`): uma voz segura notas longas quando a outra anda. Apresente cada uma sozinha
  antes. Candidatas: `finale`, última etapa do chefe do mundo, epílogo. Sem segundas acima de meia colcheia.
- **Exemplo** (`minas`, a memória por baixo; dyn 0.7), `1 4 7 1`: `1':4 5:4 | 6:4 4:4 | 7:4 2':4 | 1':6 -:2`
  com `lead2`: `-:4 5, 1 2 3 | 1:5 -:3 | -:4 4 2 7, 2 | 3:3 2 1:2 5,:2`

### 12. Volta com a cabeça igual e a cauda nova · Spore Hero
- **Por que funciona.** *Fonte*: a melodia de Spore Hero some e reaparece um pouco diferente, citada contra a "repetition fatigue"
  [21]†; do tema longo usa-se um fragmento de 5 notas, sempre reconhecível [22]. Um doutorado de 2025 conclui que a variação expressiva
  pesa na percepção de repetição, embora se note menos jogando [23]†. Há tensão com [4]: por isso o começo fica idêntico.
- **Escrever.** Compassos 1 e 2 intactos; muda 3 e 4 (e 7 e 8): a 1ª vez pergunta (para no 5), a 2ª responde (sobe e fecha no 1).
  Hoje: seção A e A2, sem A pura duas vezes na forma. **Pedido ao motor**: `leadAlt?: string` na `Section`, tocada em `alts`. É o
  menor código com o maior alcance, porque hoje a ocarina é idêntica em todas as voltas.
- **Exemplo** (`mare`, 3/4, `arpejo`, dyn 0.5). 1ª, `1 4 7 1`: `5:2 3 1:3 | 6:2 4 1:3 | 2 4 7:3 4 | 5:4 -:2`
  2ª, `1 4 3/5M 1`: `5:2 3 1:3 | 6:2 4 1:3 | 7:2 5 2':2 #7 | 1':4 -:2`

**Extra de plano, sem exemplo.** Em Super Mario Bros. 3, Fortress e Airship são da mesma família: abrem com o mesmo gesto (salto largo
para cima que resolve meio tom abaixo) e calam no fim da frase [24]. As nossas masmorras são 9, e as aberturas não têm gesto comum
(comparei as primeiras frases). Um salto ao b6 caindo no 5, seguido de um compasso mudo, daria o aviso "masmorra" em todos os mundos.

## Prioridade sugerida
1. `leadAlt` (12) e, se couber, `formAlt` (3): motor, antes dos compositores.
2. Anacruse ou pausa no 1 (1): meta de 1 frase em cada 4, contra 6% hoje.
3. Mapa dos leitmotivs (5): Hex nos sonhos, memória nas vilas e fases calmas.
4. Silêncio (7) nas fases escuras, de água e de quebra-cabeça.
5. Compressão (10) em fuga, tiro e chefe; ritmo contrastante em B (9) onde A e B têm a mesma célula.

**Não mexer**: a música da tela inicial, a região da ocarina, o pico único por frase e os motivos dos mundos.
**Limite do formato**: não há ligadura entre compassos; nota que atravessa a barra exigiria mudar o `parseLead`. Não é necessário para nada acima.

## Fontes
1. Slate, Schartmann sobre Super Mario Bros.: slate.com/articles/arts/culturebox/2015/06/koji_kondo_s_super_mario_bros_video_game_score_and_the_story_of_his_game.html
2. Game Developer, palestra de Kondo na GDC 2007: gamedeveloper.com/console/gdc-koji-kondo-s-interactive-musical-landscapes
3. † Trecho do livro de Schartmann (33 1/3), com análise de Collins: 333sound.com/koji-kondi-week-day-4-overworlds-and-underworlds/
4. † E. H. Margulis, estudo com rondós: blog.oup.com/2014/01/music-repetition-neuroscience/ e aeon.co/essays/why-repetition-can-turn-almost-anything-into-music (a busca juntou os dois)
5. Iwata Asks, Ocarina of Time 3D, Kondo: iwataasks.nintendo.com/interviews/3ds/zelda-ocarina-of-time/0/1
6. Entrevista de 1998 com Kondo, tradução de fã: glitterberri.com/ocarina-of-time/1101-interviews/playing-the-ocarina/
7. † NME: nme.com/features/koji-kondos-ocarina-of-time-soundtrack-is-a-hip-hop-album-3155454
8. Entrevista com Christopher Larkin: indiegamefans.com/?p=8352
9. † Entrevista de 2012 com Austin Wintory, provavelmente thesixthaxis.com/2012/03/15/interview-journey-composer-austin-wintory/ (a busca não ligou a frase ao endereço)
10. Game Developer, leitmotivs de Undertale, parte 2: gamedeveloper.com/audio/an-examination-of-leitmotifs-and-their-use-to-shape-narrative-in-undertale-part-2-of-2
11. † GameSpot, Ori 2: gamespot.com/articles/ori-and-the-will-of-the-wisps-spoiler-discussion-w/1100-6476577/ (ou outro dos 3 artigos do site na mesma busca)
12. Game Developer, Gareth Coker sobre Ori 2: gamedeveloper.com/audio/in-depth-crafting-the-score-for-i-ori-and-the-will-of-the-wisps-i-
13. Undertale, parte 1: mesmo endereço de 10, com `part-1-of-2`
14. Entrevista com Santaolalla (série The Last of Us): ca.news.yahoo.com/last-us-score-finds-meaning-140025489.html
15. † NME, Santaolalla: nme.com/features/gaming-features/the-last-of-us-soundtrack-composer-gustavo-santaolalla-interview-3756841
16. Game Developer, Breath of the Wild: gamedeveloper.com/audio/breaking-the-loop-a-look-at-the-cinematic-music-of-breath-of-the-wild
17. Jakubowski e outros, "Dissecting an Earworm", pelo comunicado: eurekalert.org/news-releases/555535
18. Composer Code, Grant Kirkhope: composercode.com/ep-16-the-inevitable-interview-with-grant-kirkhope-banjo-kazooie-goldeneye-007/
19. Game Developer, Secret of the Forest: gamedeveloper.com/audio/deconstructing-quot-secret-of-the-forest-quot-from-chrono-trigger
20. † SPIN, Andrew Prahlow: spinmagazine.com/2020/06/outer-wilds-andrew-prahlow/
21. † Trabalho de aluno que cita o livro de Winifred Phillips: intern.fh-wedel.de/fileadmin/mitarbeiter/iw/Lehrveranstaltungen/2019WS/Seminar/Ausarbeitung11_Stobbe.pdf
22. Game Developer, Winifred Phillips, parte 3: gamedeveloper.com/audio/variation-and-fragmentation-in-game-music-game-composers-and-the-importance-of-themes-pt-3-
23. † Kyle Worrall, tese, Universidade de York, 2025: etheses.whiterose.ac.uk/id/eprint/38684/
24. Andrew Head, Forbes & Fifth (Univ. de Pittsburgh), lido no PDF: archive.forbes5.pitt.edu/ojs/forbes5/article/view/34/32

Procurei e **não** achei análise melódica confiável de Donkey Kong Country 2, Celeste, Diablo (Tristram) e Shovel Knight; por isso não entram.
