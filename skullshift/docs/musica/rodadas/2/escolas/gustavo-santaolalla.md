# Escola Santaolalla: poucas notas, silêncio e timbre em jogos famosos (rodada 2, estudo)

**Como ler.** *Fonte*: o que a fonte diz. *Medido*: contei ou medi aqui. *Suponho*: leitura minha, a conferir com o ouvido do dono. Não ouvi
nada. As páginas vieram por resumo automático; † = só vi o trecho que a busca mostrou. Os exemplos são originais e passaram no `compile`
(somas, regiões, 1º tempo no acorde, mais de 2 notas por compasso). Estudo técnica de jogos famosos, nunca melodia nem sequência de acordes deles.
Já está em `rodadas/1` e não repito: compasso mudo, pedal grave, baixaria, motivo de 3 ou 4 notas, plantar o tema aos pedaços.

**A pergunta da escola é "o que dá para tirar?", mas a mira é o tema que fica na cabeça.** Tirar nota só serve se o gancho aparecer mais.

## O que medi
| Medida, nos meus arquivos (teias, minas, story, memory) | Valor | Leitura |
|---|---|---|
| Seções com melodia / com algum compasso mudo | 81 / 3 | silêncio quase só em `darkcave`, `darkmine` e `p_teias` |
| Pausa na melodia, mediana | 11% | nossos mundos escuros respiram pouco |
| Pausas de 2 colcheias ou mais, por grau anterior | 146 de 207 (71%) depois do 1, 3 ou 5 | o silêncio descansa; quase nunca pergunta |
| Seções com `gui` | **0** | o violão nunca canta nos meus temas |
| Seções com 5 alturas ou menos | 0 (mínimo 6) | nem as fases escuras poupam notas |

**Quanto uma corda dura de verdade** (amostras do jogo; queda depois do ataque, em dB):
| Nota do violão | 0,5 s | 1 s | 2 s | Uso |
|---|---|---|---|---|
| até Sol2 (MIDI 43) | -1 | -2 | -4 a -7 | baixo que segura o compasso inteiro |
| Lá2 e Si2 (45, 47) | -11 | -17 | -24 | exceção: morre cedo; não use como pedal longo |
| Dó#3 a Fá3 (49 a 53) | -2 | -3 | -9 | melhor região para o violão cantar longo |
| Sol3 a Lá3 (55 a 57) | -3 | -9 | -21 | canta, com nota até 1 s |
| de Dó#4 para cima | -8 a -18 | -18 a -26 | -24 a -38 | pingo, não sustento |

"Deixar soar" só funciona do Fá3 para baixo. Em cima, `len` grande não sustenta: o vão aparece sozinho, e isso é bom.

## As 8 técnicas

### 1. O gancho é o riff mais o buraco · Super Mario Bros., tema do subterrâneo
- **Por que funciona.** *Fonte*: Kondo diz que se concentrou no espaço entre as notas e em usar poucas notas para dar a sensação de estar
  embaixo da terra; a faixa dura uns 11 s [1]. *Suponho*: o buraco tem tamanho fixo, então o jogador o completa por dentro, e ele vira parte do tema.
- **Escrever.** 4 notas curtas no começo do compasso, pausa até o fim e mais um compasso vazio; o golpe responde **sempre na mesma casa**. Repita
  subindo o riff. Vale para minas e cavernas, no tema e não só nas fases escuras.
- **Exemplo** (DORIAN, 104 bpm, `respiro`, dyn 0.35), `1 1 4 1`, golpe `........ ....X... ........ ....X..x`:
  `3:0.5 #4:0.5 5 1 -:5 | -:8 | 4:0.5 5:0.5 6 1 -:5 | -:6 5,:2`

### 2. Parar na nota que pede, cair numa nota que surpreende · The Last of Us
- **Por que funciona.** *Fonte*: Santaolalla fala em "eloquent silence"; compara com um salto de parkour: conta a nota de onde se sai e a nota
  em que se cai [2]. Num estudo com ouvintes leigos, o silêncio depois de música sem fecho é sentido como mais tenso que depois de uma cadência [3]†.
- **Escrever.** Há dois silêncios. **Que pergunta**: parar no `7,`, `2` ou `4` sobre `5M`, com 3 ou 4 colcheias de pausa. **Que descansa**:
  parar no 1. Um de cada por seção de 8. O pouso muda uma coisa só: o acorde (`6` no lugar do `1`), a região ou o tempo de entrada.
- **Exemplo** (HARMONIC, 82 bpm, `respiro`, dyn 0.25), `1 4 5M 6`; o acorde 6 só chega depois do vazio:
  `5:3 4 3:4 | 4:3 3 1:4 | 2:2 7,:2 -:4 | -:2 1:6`

### 3. Guardar a melodia cantada para a hora merecida · Metroid
- **Por que funciona.** *Fonte*: Tanaka não quis melodia forte até o fim do jogo, para ela soar como prêmio depois do escuro [4]. (Ele também
  recebeu crítica pela falta de melodia †: por isso aqui a dose é por fase, e nunca a fase toda.)
- **Escrever.** Duas seções com a **mesma cabeça**: na contida, célula de 3 notas que para; na cheia, a mesma célula segue até o ponto mais alto.
  A contida vem antes, e a cheia precisa chegar **antes de 40 s**, que é quanto dura uma fase. Diferente de só subir `dyn`: falta nota, não volume.
- **Exemplo** (DORIAN, 88 bpm). Contida, `1 7 4 5m`, `lento`, dyn 0.25: `1:1.5 2:0.5 3:4 -:2 | -:8 | 4:1.5 5:0.5 6:4 -:2 | 5:2 2:4 -:2`
  Cheia, `1 7 4 5M`, `arpejo`, dyn 0.55: `1:1.5 2:0.5 3 5:3 4 3 | 2:3 4 7,:2 -:2 | 4:1.5 5:0.5 6 1':3 7 6 | 5:3 2 #7,:2 -:2`

### 4. Dois acordes que balançam, e a quebra perto do fim · sala de salvar de Resident Evil; "Sweden", de Minecraft
- **Por que funciona.** *Fonte*: as salas de salvar dos anos 90 têm dois ou três acordes sob melodia simples em laço; a de 1996 traz arpejo
  de violão sintetizado que muda devagar sobre um acorde parado, e o conjunto é calmo e ansioso ao mesmo tempo [5]. "Sweden" gira
  num ciclo de 4 acordes quase até o fim e só então traz outro desenho [6]†. *Suponho*: a quebra faz a volta parecer escolha, não defeito.
- **Escrever.** `1 6 1 6` ou `1 b2M 1 b2M` por 4 ou 6 compassos, 3 a 5 alturas e **uma** nota estranha ao acorde sempre no mesmo lugar (abaixo, o 5
  sobre o `6`). Nos 2 últimos, acordes novos e fim aberto. Serve a `story`, `eggs` e quebra-cabeças, onde a pessoa fica minutos.
- **Exemplo** (AEOLIAN, 80 bpm, `['lento','respiro']`, dyn 0.3). Balanço, `1 6 1 6`:
  `3:2 5:4 4:2 | 3:2 1:4 -:2 | 3:2 5:4 1':2 | 5:2 3:4 -:2`; quebra, `1 6 4 5sus/5M`: `3:2 5:4 4:2 | 3:2 1:4 -:2 | 4:2 6:4 5:2 | 4:3 2:5`

### 5. O dedilhado é o personagem, e a ocarina é visita · Diablo, Tristram
- **Por que funciona.** *Fonte*: um violão de 12 cordas dedilhado leva o tema da vila [7]; uma análise de blog aponta acordes abertos com nota
  somada ou suspensa, cordas graves paradas por baixo e um sopro que entra com pouquíssimas notas [8]. Num clássico de jogo, o arpejo **é** o que se lembra.
- **Escrever.** Tirar a terça ou juntar a nona: `19`, `4sus.1`, `7sus`. Baixo num só lugar com `gui "1,:8"` (oitava grave: é a corda
  que mais dura). Ocarina entra no 2º compasso e na cauda. Não use `sus` em compasso final de parte: ali a terça tem de voltar.
- **Exemplo** (AEOLIAN, root 50, 88 bpm, `arpejo`, dyn [0.3, 0.45]), `19 6.1 4sus.1 19`, `gui "1,:8 | 1,:8 | 1,:8 | 1,:8"`:
  `-:8 | -:4 1:2 3:2 | 4:6 -:2 | 2:4 1:4`

### 6. Quatro notas no baixo que apertam · Space Invaders
- **Por que funciona.** *Fonte*: quatro notas graves em laço contínuo que aceleram quando os invasores avançam, das primeiras músicas de fundo
  contínuas em jogo; segundo Nishikado, a aceleração nasceu do hardware, com menos inimigos para mover [9]†. *Suponho*: com tão pouca nota, o ouvido
  mede a velocidade, e é ela que assusta.
- **Escrever.** Célula de 4 notas em `gui`, em semínimas; dois compassos depois, as mesmas 4 em colcheias. O andamento não muda e a melodia fica
  **mais longa** enquanto o baixo aperta. O último compasso para no 1. Para chefe, fuga e pavio. Não use as 4 notas descendo por grau: é a célula do jogo.
- **Exemplo** (DORIAN, 116 bpm, `respiro`, dyn [0.35, 0.7]), `1 1 b2M.1 1`:
  `gui "1:2 5,:2 b6,:2 5,:2 | 1:2 5,:2 b6,:2 5,:2 | 1 5, b6, 5, 1 5, b6, 5, | 1 5, b6, 5, 1:4"`
  lead `-:8 | 5:3 4:3 3:2 | b2:6 -:2 | 3:2 1:4 -:2` (o b2 raspa no baixo de propósito)

### 7. Dois timbres, dois personagens, um de cada vez à frente · The Last of Us
- **Por que funciona.** *Fonte*: o ronroco agudo e frágil ficou para Ellie, o baixo de seis cordas para Joel, e o banjo no meio; na parte II o grave
  passou a violão de náilon uma oitava abaixo [10]. O tema foi escrito em 6/8 [11]. Ele mantém o ruído dos dedos em vez de limpar [10].
- **Escrever.** O violão canta em `gui` no grave (Fá#2 a Ré3 no exemplo; Lá2 e Si2 morrem cedo, então ali notas curtas), e a ocarina segura **uma** nota comum aos acordes. Depois trocam. Em
  `story`, Hex e Ossian já pedem isso: um na corda, outro no sopro. 6/8 = `meter: 3` com grupos 3+3. O ruído: um `x` de golpe fraco e raro, nunca em laço.
- **Exemplo** (AEOLIAN, root 47, `meter: 3`, 80 bpm, `respiro`, dyn 0.35), `1 6 3 7`:
  `gui "1:3 2 3:2 | 1:3 7, 6,:2 | 5,:3 7, 2:2 | 2:3 1 7,:2"`, lead `5:6 | -:3 5:3 | 5:6 | 4:3 -:3`

### 8. Depois do auge, a cena vazia · Shadow of the Colossus
- **Por que funciona.** *Fonte*: a exploração não tem música; ela vem na aproximação, tensa, e na luta, cheia. Quando o colosso cai, toca sempre
  a mesma peça triste no lugar da fanfarra, e isso corta o embalo [12]. *Suponho*: o contraste vale mais que mais um degrau de volume.
- **Escrever.** Logo depois da seção mais forte, 4 compassos de `respiro`, dyn caindo a 0.12, 1 ou 2 notas por compasso. **Um mesmo fecho por mundo**,
  que volta depois de todo auge, vira assinatura. Não em voo nem no meio da fuga: lá a energia não pode cair.
- **Exemplo** (IONIAN, root 48, 76 bpm, `respiro`, dyn [0.3, 0.12]), `1 6 4m 1`, `gui "1':8 | -:8 | -:8 | 1':8"`:
  `3:4 2:2 1:2 | 1:4 -:4 | b6,:3 1 4:4 | 3:6 -:2`

## Truques do motor para tirar nota (medidos no `compile`)
- **Calar os dedos**: uma nota longa de `gui` a partir do Lá3 (MIDI 57) cala toda a levada dali para cima; sobram ela, o baixo e pouco mais. Abaixo disso, cala o baixo.
- Conte pela `root` da fase: com `transpose`, a mesma nota pode cruzar o 57 e calar a outra mão. Confira com `--notas`.
- `gui` no tom da ocarina ou acima cai uma oitava e embola no grave: dê pausa ao `gui` nesses compassos. Ele também sai mais forte que os dedos: baixe o `dyn`.
- A levada mais magra é `respiro` (5 toques por compasso). O teste pede mais de 2 eventos, então vazio total não existe.
- Nota que não pertence ao acorde seguinte é abafada na barra: acordes vizinhos com notas comuns deixam o som atravessar.

## Onde pretendo olhar na crítica (hipótese, ainda sem conferir compasso a compasso)
1. `minas` e `teias`, tema: riff mais buraco (1) numa seção A; `C` de `minas` já tem a martelada e está perto disso.
2. `story`: violão como Hex, ocarina como Ossian (7), balanço de dois acordes (4). `memory`: `Z` já é esvaziamento (8); ver se dá para tirar mais.
3. `goblinking` e `queen`: baixo que aperta (6) e cena vazia depois do auge (8). `darkmine` e `darkcave` já guardam a melodia (3): provável "fica".

## Fontes
1. mariowiki.com/Underground_BGM_(Super_Mario_Bros.), que cita entrevista de Kondo · 2. NPR: wshu.org/music/2023-10-14/how-gustavo-santaolalla-and-his-ronroco-took-the-film-industry-by-storm
3. † Margulis, *Music Perception*, 2007: collaborate.princeton.edu/en/publications/silences-in-music-are-musical-not-silent-an-exploratory-study-of-/
4. Tanaka: gamedeveloper.com/pc/interview-i-pixeljunk-eden-i-s-baiyon-vs-i-metroid-i-s-hip-tanaka; a crítica †: en.wikipedia.org/wiki/Hirokazu_Tanaka (ou outro da mesma busca)
5. lacedrecords.com/blogs/blog/vgm-subgenres-the-anxious-calm-of-resident-evil-save-room-music · 6. † musescore.com/news/?p=2082
7. Matt Uelmen: gamedeveloper.com/audio/audio-content-for-i-diablo-i-and-i-diablo-2-i-tools-teams-and-products · 8. Blog: kenleykristofferson.com/2011/11/23/vgm-wednesdays-opening-from-diablo/
9. † en.wikipedia.org/wiki/Space_Invaders; IEEE: spectrum.ieee.org/space-invaders (as fontes divergem sobre quais são as 4 notas)
10. awardsradar.com/2023/08/25/interview-the-last-of-us-composer-gustavo-santaolalla-talks-instruments-silence-and-what-he-was-waiting-for/ e ca.news.yahoo.com/last-us-score-finds-meaning-140025489.html
11. global.techradar.com/fr-fr/news/interview-gustavo-santaolalla-the-last-of-us-2 · 12. gamedeveloper.com/audio/the-art-of-shadow-of-the-colossus-5-6-music
