# Referências de harmonia, arranjo e música que reage (rodada 1)

Agente `mus-ref-arranjo`. Ninguém aqui ouviu nada. **[M]** = medido nas partituras compiladas; **[F]** = está na fonte;
**[S]** = suposição minha, a confirmar com o ouvido do dono. Os exemplos são originais e passaram pelo `compile` (soma do compasso,
região da ocarina, apoio do 1º tempo em 100%). Nenhuma melodia das obras citadas foi transcrita.

## Retrato da trilha hoje [M]
Base: as 671 seções escritas (5.100 compassos; repetição que só troca a levada conta de novo), fora o menu.

| O que | Valor | O que quer dizer |
|---|---|---|
| Baixo do 1º tempo na fundamental | 7.812 de 7.836 compassos tocados | o baixo nunca canta: só pula de fundamental em fundamental |
| Acordes com sétima | 4 de 5.336 | cor quase só de tríade, embora `5M7` já funcione |
| Compassos com dois acordes (`1/4`) | 236 (5%) | ritmo harmônico quase sempre de um por compasso |
| Compassos que terminam parados (nota ou pausa de meio compasso ou mais) | 1.945 (38%) | lugar da resposta do violão; hoje a levada só segue |
| Seções só de violão | 62 | são acordes: o violão não tem como tocar uma melodia escrita |
| Compassos de `pedal` fora do acorde 1 | 227 de 372 | o "pedal" anda com o acorde, então não é pedal |
| Golpe da camada tensa nos chefes | 2.792 de 2.940 caem em cima de um golpe já escrito | a tensão dobra a mesma batida em vez de somar outra |
| Energia nos chefes, última etapa ÷ primeira | 1,62 a 1,94 no papel; **1,46 a 1,70** com a camada tensa | o rasgueado fixo achata a subida |

## As 12 técnicas

### 1. O violão responde nos buracos da melodia (baixaria)
**Obra:** choros de Pixinguinha e Benedito Lacerda, e o sete cordas de Dino. **Por que funciona:** o baixo anda quando a melodia está em
pausa, nota longa ou troca de parte; isso mantém o movimento sem disputar atenção. Saber esperar conta mais que encher de notas [F1].
**Como escrever hoje:** dois acordes no compasso da nota longa, com fundamentais que caminham. Com a mudança A, uma linha escrita.
```
// hoje (DORIAN, 4/4)
chords '1/3 4/2 1/3 5m/7'   lead "5:2 3 4 5:4 | 6:2 5 4 1:4 | 3:2 4 5 1':4 | 7:3 5 2:4"   groove 'arpejo'
// com a mudança A: mesma melodia, chords '1 4 1 5m'
gui "-:4 1 2 3 #3 | -:4 4 3 2 7, | -:4 1 3 4 #4 | -:4 5 4 3 2"
```
Use em 1 de cada 2 ou 4 finais de frase; em todos, vira tique [S].

### 2. Baixo que desce por grau, com inversões
**Obras:** tema do mundo de Zelda (baixo desce de tom em tom, dando sensação de afundar [F2]); *Histoire du Tango* (baixo cromático
descendente, tipo passacalha [F3]); no choro, condução do baixo com inversões, sem ficar mais de dois tempos na mesma nota [F1].
**Por que funciona:** uma linha simples no grave liga acordes distantes. **Hoje:** só quando as fundamentais já descem.
```
// hoje (AEOLIAN, 3/4): Lá Sol Fá Mi no baixo
chords '1 7 6 5M'   lead "5:3 3:2 1 | 2:3 4:3 | 3:2 4 1:3 | 2:3 #7,:3"   groove 'valsa'
// com a mudança B (.n = grau no baixo): Lá Sol# Sol Fá#
chords '1 5M.#7 5m.7 4M.#6'   lead "5:3 3:2 1 | 2:3 5:3 | 2:2 4 5:3 | 4:3 1:3"
```

### 3. O 3+3+2 entra como acontecimento
**Obra:** *Bordel 1900*, de Piazzolla, para flauta e violão, a formação mais próxima da nossa: acentos nos tempos 1, 4 e 7 e golpes no
corpo do violão imitando tambor [F3]. **Por que funciona [S]:** quando voz, acorde e tampo só às vezes acentuam juntos, o encontro vira
chegada. Hoje `X..x..x.` é o desenho de golpe mais usado e a camada tensa repete o mesmo. **Hoje dá:** golpe reto na pergunta, 3+3+2 na resposta.
```
// PHRYGIAN, 4/4
chords '1 1 2 1'   lead "1:2 3:4 2:2 | 5:2 4:4 3:2 | 4:3 6:3 5:2 | 5:3 3:3 1:2"
groove ['marcha','marcha','rasgueado','rasgueado']   golpe 'X...x... X...x... X..x..x. X..X..X.'   dyn 0.75
```

### 4. Câmbio flamenco: a luz antes da queda
**Obra:** soleares e bulerías. No ponto alto do verso (em geral a penúltima linha) o violão interrompe a descida iv-III-II-I e vai de III a VI,
e só então cai [F4]. **Por que funciona:** adia uma cadência que o ouvido já espera. **Hoje dá**, e já com a 7ª do III. Serve a forja, minas,
Rei da Tocha e mercador. Em `PHRYG_DOM` escreva `b3M` e `6M`, porque `3` e `6` puros saem diminuto e aumentado.
```
// PHRYG_DOM, 4/4
chords '4 b3M7/6M 4/b3M 2/1'   lead "4:2 6 4 1':4 | 7:3 5 6:2 1':2 | 6:3 4 b3:2 5:2 | 4:3 2 1:4"
groove ['sincopa','sincopa','rasgueado','respiro']   dyn 0.65
```

### 5. Mesmo desenho, de menor para maior
**Obras:** *Recuerdos de la Alhambra* (A em Lá menor, B em Lá maior [F5]); *Nightclub 1960* contrasta Lá menor e Lá maior na parte cantada [F3].
**Por que funciona:** a tônica não muda, só a luz; não precisa modular. **Hoje dá** com `1M`, `4M` e `#3` na melodia. Serve a fim de
mundo, chave, vitória e `reino`. Uma vez por fase, no fim da forma [S].
```
// AEOLIAN, 4/4
chords '1 5M 1M 5M7/1M'   lead "5:2 3:2 1:4 | 2:3 4 #7,:4 | 5:2 #3:2 1:4 | 2:2 4:2 #3:4"
groove ['tremolo','tremolo','arpejo','arpejo']   dyn 0.5
```

### 6. Cadência heroica b6, b7, 1 maior
**Obras:** Super Mario Bros. e três músicas de *Ocarina of Time* [F6]. **Por que funciona:** o b7 guarda o movimento 4→3 da dominante
sem a sensível, e a chegada soa larga em vez de escolar [F6]. Aqui há 13 seções com `6 7 1` em tom menor e só 2 com `b6M b7M 1` [M].
**Hoje dá:** em menor, `6 7 1M`; em maior ou mixolídio, `b6M b7M 1`. Guarde para castelo, voo e fim de mundo.
```
// AEOLIAN, 4/4: a melodia fica na tônica e o violão traz a terça maior
chords '1 6 7 1M'   lead "1:3 2 3:2 5:2 | 6:3 5 3:2 1:2 | 4:3 5 7:2 2':2 | 1':6 -:2"
groove ['alternado','alternado','galope','rasgueado']   dyn 0.8
```

### 7. Pedal de verdade: os acordes andam e o baixo não
**Obra:** prelúdios de Villa-Lobos: uma forma de acorde desliza pelo braço sobre cordas soltas, que seguram a tônica enquanto a harmonia fica
cromática [F7]. **Por que funciona:** a dissonância vem com chão, e isso é ameaça. Serve a chefes e fugas. **Hoje:** deixe o acorde em `1`
e mova só a melodia. Com a mudança B, `2.1` é o acorde 2 com a tônica no baixo.
```
// hoje (PHRYGIAN, 4/4)
chords '1 1 1 1'        lead "5:3 3 1:4 | 5:3 6 4:4 | 1':3 7 5:4 | 3:2 4:2 2:2 1:2"   groove 'pedal'
// com a mudança B
chords '1 2.1 3.1 2.1'  lead "5:3 3 1:4 | 6:3 4 2:4 | 7:3 5 3:4 | 6:2 4:2 2:2 1:2"   groove 'pedal'
```

### 8. O violão canta e a ocarina responde
**Obra:** *Prelúdio nº 1* de Villa-Lobos: o acompanhamento toca entre as notas da melodia ou enquanto ela se sustenta, com a mesma figura e
quase sem trocar de inversão, para o contorno aparecer [F7]. No *Café 1930* o violão apresenta e depois dialoga com a flauta [F3].
**Por que funciona:** trocar quem canta é o maior contraste possível com dois instrumentos [S]. **Hoje não dá**: o paliativo é a ocarina
na oitava grave com `respiro`. Com a mudança A, parte das 62 seções sem melodia vira solo.
```
// hoje (AEOLIAN, 4/4)
chords '1 1 4 5M'   lead "1 2 3:4 2:2 | 1:3 2 3:4 | 4 3 1:4 6,:2 | #7,:4 2:4"   groove 'respiro'   dyn 0.45
// com a mudança A
gui  "5, 1 3:4 2:2 | 1:3 2 3:4 | 4 5 6:4 4:2 | 5:4 #7,:2 2:2"
lead "-:8 | -:6 5:2 | -:8 | -:4 5:4"   groove 'respiro'
```

### 9. Silêncio escrito
**Obra:** *The Last of Us*. Santaolalla diz que o silêncio às vezes soa mais forte que a nota e puxa a pessoa para a tela [F8].
**Hoje dá quase tudo:** um compasso de pausa na ocarina com `respiro`. O violão nunca se cala por inteiro: toda levada toca em todo compasso,
e o teste exige mais de 2 eventos em cada um. `respiro` basta. Serve a casa escura, mausoléu e memória.
```
// DORIAN, 4/4
chords '1 4 1 1'   lead "-:2 5:4 3:2 | 1:6 -:2 | -:8 | -:4 2:2 1:2"   groove ['respiro','respiro','lento','respiro']   dyn 0.2
```

### 10. Um estado do jogo = uma voz nova, não tudo mais forte
**Obras:** *Transistor* (três faixas correndo juntas; a voz liga só no modo de planejamento [F9]); Super Mario World (a percussão entra ao montar no
Yoshi [F10]); *Red Dead Redemption* (trilha gravada a 130 bpm em Lá menor [F11]: um só tom e andamento facilita combinar pedaços [S]).
**Por que funciona:** o jogador percebe a diferença sem a música trocar. **Hoje dá**, em `stages`: guarde um recurso para cada etapa.
Mesma melodia: etapa 0 `lento`, sem golpe; etapa 1 `alternado` e golpe; etapa 2 mais 2ª ocarina.
```
// AEOLIAN, 4/4, versão da etapa 2
chords '1 6 7 1'   lead "1:2 3:2 5:3 4 | 3:2 1:2 6,:4 | 7,:2 2:2 4:3 2 | 1:6 -:2"
lead2 "-:8 | -:4 1 6, 1:2 | -:4 7,:2 2:2 | 3:2 2:2 1:2 -:2"   groove 'alternado'   golpe 'X...x...'   dyn 0.7
```
Chefe: em *Hollow Knight* a luta vai com tudo, mas a melancolia continua audível [F12]. Aqui o lugar dela é `cerco`, o fôlego da fúria, hoje feito
do motivo martelado (dyn 0.78): uma frase cantada do tema do rei ali daria alma e faria a volta parecer maior [S].

### 11. Blocos que encaixam em qualquer ordem
**Obra:** campo de Hyrule em *Ocarina of Time*: cerca de 20 blocos de 8 compassos em ordem sorteada, cada um terminando num acorde que leva bem a
qualquer outro [F13]. **Por que funciona:** a fase longa não decora a ordem. **Hoje:** escreva as seções do meio já com essa regra
(começa em 1, 4 ou 6; termina em `5M` ou `5sus/5M`, com a melodia no 5, 2 ou #7). A ordem só varia com a mudança F.
```
// AEOLIAN, 4/4: últimos 4 compassos de um bloco
chords '4 2 5sus 5M'   lead "6:3 4 1':4 | 6:2 4:2 2:4 | 1':3 7 5:4 | #7:2 5:2 2:4"   groove 'arpejo'   dyn 0.5
```

### 12. A virada: dois compassos que anunciam a etapa
**Obras:** chefe de *Sackboy*, em três blocos cada vez mais dramáticos com as emendas escondidas [F14]; as "chamadas" do choro entre partes [F1].
**Por que funciona:** a troca parece escrita. **Hoje:** ponha a virada como PRIMEIRA seção de cada etapa; ela toca na entrada e volta a
cada volta, como respiro. Com a mudança E, toca só na troca; com A e C, sobe em escala e cresce.
```
// hoje (PHRYGIAN, 4/4)
chords '2 7'   lead ''   groove ['rasgueado','tremolo']   golpe 'X...X... X.X.xXxX'   dyn 0.75
// com A e C
gui "-:8 | -:2 7, 1 2 4 5 7"   groove 'rasgueado'   dyn [0.55, 1]
```

## O que o formato não consegue, e a mudança mínima
Testei A, B, C e D numa cópia de `score.ts` no rascunho (`/tmp/claude-0/s/541257890113/scratchpad/refarr/score-proposta.diff`). As 148 músicas
(temas e fases) saem **idênticas**, fora o golpe repetido que D tira de propósito [M]. O menu não passa por `compile`. E e F não foram testadas.

| | Mudança | Onde | Abre | Vale? |
|---|---|---|---|---|
| **A** | `gui?: string` na seção: voz escrita do violão, na mesma escrita de `lead`, com o grau 1 na tônica do baixo (`root`). Enquanto canta, cala o baixo da levada (linha grave) ou os dedos (linha aguda); compasso só de pausa fica automático | `sectionBars` | 1, 8, 12 | **Sim, a primeira** |
| **B** | Acorde com baixo (`5M.#7`, `2.1`), `7M`, `9` e diminuto `o`. Hoje `7` é sempre sétima menor e `#7`, no menor natural, não dá o diminuto da sensível | `parseChord`; `strumOn` e a camada calma usam `ch.bass` | 2, 7 | **Sim** |
| **C** | `dyn: number \| [de, até]`: cresce ou cai dentro da seção | `force` por compasso | 12, finais | **Sim**, barata |
| **D** | Golpe tenso não repete casa já batida. Falta decidir se o rasgueado tenso sai onde a levada já é `rasgueado` (não testei) | `sectionBars` | 3, 10 | **Sim** |
| **E** | `turn?: string[]` no tema: seção tocada uma vez ao entrar na etapa n | `Compiled`, `schedule` e `barOf` | 12 | Sim, se sobrar tempo |
| **F** | `form2?: string[]`: ordem das voltas ímpares. `alts` já existe e só troca a posição dos dedos. Atenção: `barOf` supõe que as duas voltas têm o mesmo tamanho | `compile` e `barOf` | 11 | Talvez |

Cuidados: as amostras já cobrem toda a região do violão e da ocarina, então a voz escrita não pede arquivo novo. Mas cada amostra
foi cortada em 2,5 s, sumindo a partir de 2,1 s: nota mais longa que isso morre antes do fim (a 76 bpm, mais de 5 colcheias). `analisar.mjs` e o
teste de etapas ignoram a camada tensa, então mostram uma curva de chefe melhor que a tocada. A troca de etapa espera só um par de
compassos e pode cortar a frase no meio: outro motivo para a virada.

## Por onde eu começaria
1. Motor: A, B, C e D. 2. Começo e meio: baixaria (1) em metade dos finais de frase e uma seção de violão cantando (8) por mundo.
3. Ação: pedal de verdade (7), um recurso novo por etapa (10) e `cerco` cantado. 4. Uma surpresa harmônica por fase, não todas: câmbio (4),
menor para maior (5) ou cadência heroica (6).

## Fontes
- F1 Rafael Meire, *O sax de Pixinguinha e o violão de 7 cordas*, monografia, UNIRIO, 2006, citando Luiz Otávio Braga: https://www.unirio.br/cla/ivl/cursos/rafaelmeire.pdf
- F2 Splice, harmonia do tema de Zelda: https://splice.com/blog/legend-of-zelda-overworld-harmony/
- F3 Filatova e Ivannikov, *Piazzolla's "History of Tango"*, Studia UBB Musica: https://studia.reviste.ubbcluj.ro/index.php/subbmusica/article/download/9918/9565/31327
- F4 Moore (UC San Diego), *The Flamenco Key*: https://pages.ucsd.edu/~moore/solbul.pdf
- F5 https://en.wikipedia.org/wiki/Recuerdos_de_la_Alhambra
- F6 *Mario Cadence* (blog de teoria, cita Björnberg): https://gamemusictheory.blogspot.com/2011/04/mario-cadence.html
- F7 J. Huether, dissertação sobre os *Cinq Préludes*, Univ. de Oregon: https://scholarsbank.uoregon.edu/xmlui/bitstream/handle/1794/11515/Huether_Joy_ma2011sp.pdf
- F8 NBC News, entrevista com Santaolalla: https://www.nbcnews.com/news/latino/last-us-composer-gustavo-santaolalla-silence-key-drawing-audience-rcna102364
- F9 Entrevista com Darren Korb: https://www.theongaku.com/posts/darren-korb-layered-audio-transistor
- F10 Engadget, palestra de Kondo na GDC 2007: https://www.engadget.com/2007/03/08/gdc-07-koji-kondo-and-the-art-of-interactive-music/
- F11 https://en.wikipedia.org/wiki/Music_of_Red_Dead_Redemption
- F12 Christopher Larkin: https://gamedeveloper.com/audio/crafting-an-evocative-score-for-i-hollow-knight-i-
- F13 Iwata Asks, Kondo: https://nintendo.com/en-gb/Iwata-Asks/Iwata-Asks-The-Legend-of-Zelda-Ocarina-of-Time-3D/Vol-1-Sound/2-Koji-Kondo-Upends-the-Tea-Table/2-Koji-Kondo-Upends-the-Tea-Table-231296.html
- F14 W. Phillips, GDC 2021: https://www.gamedeveloper.com/audio/horizontal-resequencing-and-dynamic-transitions-for-game-music-composers-from-spyder-to-sackboy-gdc-2021-

F1, F3, F4 e F7 foram lidos no texto do PDF, só nos trechos usados. As demais vieram por resumo automático da página. F5, F6 e F11 são fontes mais fracas.
