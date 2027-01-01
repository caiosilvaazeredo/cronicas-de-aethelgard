# Escola de Koji Kondo: estudo (rodada 2)

Mira: arranjos de **jogos famosos** (Super Mario Bros. 1 e 3, Super Mario World, Zelda, Ocarina of Time). Técnica, nunca trecho.
**Como ler.** *Fonte*: está na página citada. *Medido*: contei no código ou nas partituras. *Suponho*: leitura minha, a conferir com o ouvido
do dono. Não ouvi nada. Os exemplos são originais e passaram pelo `compile`. Não repito o que já está em `rodadas/1/achados/ref-melodia.md` e
`ref-arranjo.md`: entrada fora do 1, célula que volta, blocos em qualquer ordem, motivo de 5 notas, percussão que entra com o Yoshi, cadência b6 b7 1, gesto de masmorra.

## O que medi nos meus quatro arquivos (antes da rodada 2)
| Medida | Valor | Leitura |
|---|---|---|
| Abertura de `mare` e de `world` | `1:2 5 5:2 4` e `1:2 5:3 4`, as duas em Lá dórico, 3/4, 104 e 100 bpm | **as mesmas 3 alturas no mesmo tom**: mapa e primeiro mundo se confundem (técnica 8) |
| Passada do Ossian | 6 quadros a 12 por segundo = 0,5 s por ciclo; com 2 passos por ciclo (*suponho*), 4 passos por segundo | **a 120 bpm, uma colcheia = um passo** |
| Pulo inteiro no plano | 2 × 580 / 1500 = 0,77 s | a 120 bpm, 3,1 colcheias: **o pulo é uma nota de `:3`** |
| Melodia e baixo em quintas ou oitavas paralelas entre primeiros tempos | mare 18%, lagoa 16%, pradaria 15%, world 13% | baixo sem linha própria. Piores: `sharkking` 17 de 52, `hightide` 16 de 53, `lagoa:dungeon` 11 de 31 |

## As 8 técnicas

### 1. A levada vem primeiro, com o passo e o pulo do herói · Super Mario Bros., superfície
- **Por que funciona.** *Fonte*: a primeira versão, calma como a paisagem, foi descartada por não servir ao jogo; ele buscou o ritmo que combina com correr e
  pular [1]. Ao refazer a melodia, guardou a figura rítmica que já empurrava para a frente [2]. A síncope lembra os pulos [3].
- **Escrever.** Escolha `groove` e `golpe` antes da melodia. Corrida = `:1` por grau; pulo = `:3` no alto; chão = pausa e golpe. Casa quase exato de 114 a
  127 bpm (`crabs`, `deck`, `sharkking`, `stampede`, `gun1`, `caravan`, `gnollking`). O jogador não pula no compasso: é parentesco de corpo, não sincronia.
- **No laço.** O último compasso termina no chão (pausa `:2`) e o primeiro sai correndo: a emenda vira mais um pulo.
- **Exemplo** (pradaria, `alternado`, golpe `X.....x.`, dyn 0.6), `1 4 7 1`:
  `1 2 3 5:3 - 5 | 6 5 4 1':3 - 6 | 7 6 4 2:3 - 2 | 3 4 2 1:3 -:2`

### 2. Baixo que pula, melodia que escorrega · Super Mario World, fases de plataforma
- **Por que funciona.** *Fonte*: o tema dessas fases é um ragtime: baixo em "stride" (baixo no tempo, acorde no contratempo) e melodia sincopada [4]. Um artigo
  acadêmico defende que o ragtime foi escolhido pelo ritmo, que liga a música ao movimento do Mario [5]. *Suponho*: o baixo regular deixa a melodia tropeçar sem se perder, e isso é humor.
- **Escrever.** `marcha` **é** o stride. Célula curta-longa-curta (`1 2:2 1`) uma ou duas vezes por compasso, e um cromatismo de passagem (`#4`, `b6`). `4/4m` no terceiro compasso dá a piscadela.
  Serve a `crabs`, `caravan`, `emporio`, `lizardvillage`. O motivo do mundo continua: o que muda é a roupa.
- **No laço.** Última célula com a cadência antecipada (`#7,:2 2 1:2`) e duas colcheias de ar.
- **Exemplo** (pradaria a 124 bpm, `marcha`, dyn 0.65), `1 1/5M 4/4m 5M7/1`:
  `5 3:2 5 - 1' 6 5 | 3 1:2 2 - 5 #4 5 | 6 4:2 6 - b6 5 4 | 2 #7,:2 2 1:2 -:2`

### 3. Uma melodia, todos os lugares · Super Mario World
- **Por que funciona.** *Fonte*: quase todas as fases vestem o mesmo tema: água em valsa lenta, subterrâneo e castelo lentos com a 3ª e a 7ª abaixadas, plataforma em
  ragtime [4][6]. Kondo separou a música por lugar: superfície, água, subterrâneo, castelo [2]. *Suponho*: o jogador sente "mesmo mundo, outro perigo" sem perceber por quê.
- **Escrever.** Tome a **cabeça** do mundo (2 compassos) e troque por fase: `meter` 3 na água, `mode` com b3 e durações dobradas no escuro, `marcha` na plataforma. Mantenha a ordem de sobe e desce.
  As minhas fases já fazem parte disso (`farm` em valsa, `boneyard`); o que falta conferir é se a cabeça **abre** a fase ou só aparece no meio.
- **No laço.** A cabeça volta no começo de cada volta; as seções próprias da fase ficam no meio.
- **Exemplo** (a cabeça da pradaria, `1:1.5 2:0.5 3 5:3`, de castelo: AEOLIAN, 84 bpm, `respiro lento`, dyn 0.35), `1 6 4 5M`:
  `1:3 2 3:2 5:2 | 3:6 -:2 | 4:3 5 6:2 4:2 | #7,:4 -:4`

### 4. Duas vozes coladas e um baixo macio · Super Mario Bros. 3, superfície
- **Por que funciona.** *Fonte*: nas superfícies do 1 e do 3 a melodia quase sempre tem uma segunda voz consonante abaixo, com um baixo macio no fundo [7]. Com três canais, ele abriu os
  intervalos dos acordes e disse que assim soavam como cinco [8].
- **Escrever.** É a nossa formação: ocarina, `lead2` e violão. `lead2` **escrita**, com o **mesmo ritmo** da melodia, em sextas e terças; deixe uma oitava ou mais entre ela e o baixo.
  Chamada aberta: em cima `1' 2' 3'`, embaixo `3 5 1'`. Guarde para o refrão ou para a volta do tema: se tocar sempre, não há o que crescer.
- **No laço.** Primeiro o tema com uma voz, depois com duas: a mesma melodia parece maior sem mudar nota.
- **Exemplo** (pradaria, `marcha marcha arpejo arpejo`, dyn 0.6), `1 5M/1 4 1`:
  `1':1.5 2':0.5 3':2 2':2 1':2 | 2':3 3' 1':4 | 6:3 5 6:2 1':2 | 3':2 2':2 1':3 -`
  `lead2`: `3:1.5 5:0.5 1':2 5:2 3:2 | 5:3 1' 3:4 | 4:3 3 4:2 6:2 | 1':2 5:2 3:3 -`

### 5. O baixo é o gancho, e o buraco também · Super Mario Bros., subterrâneo; Bowser no 3
- **Por que funciona.** *Fonte*: no subterrâneo ele pensou no espaço entre as notas; são poucas, sem harmonia, e a conta do compasso (3/4 e 4/4 alternados) desorienta [9]. Na luta
  com Bowser do 3, um baixo insistente sobe e desce a oitava tocando a quinta no meio, e a melodia só canta em três compassos do laço [7].
- **Escrever.** Riff de 3 notas em `gui`, com metade de silêncio; a ocarina só faz eco. Não há troca de compasso no formato: use uma **célula de 6 colcheias dentro do 4/4**, que cai em
  lugar diferente a cada compasso e se acerta no 4º. Para `lagoa:dungeon`, `wreck`, `boneyard`. Para rei (`sharkking`, `gnollking`): `pedal`, riff cheio, e melodia só na segunda metade. Nada de pares em oitava no escuro: isso já é dele.
- **No laço.** O compasso de acerto é a única cadência; depois dela o riff volta do zero.
- **Exemplo** (lagoa:dungeon, AEOLIAN, `respiro`, golpe `X....... ....x...`, dyn 0.35), `1 1 1 5M/1`:
  `gui`: `1 - 3 2 -:2 1 - | 3 2 -:2 1 - 3 2 | -:2 1 - 3 2 -:2 | 5, - #7, 2 1:2 -:2`
  `lead`: `-:8 | 5:3 -:5 | -:8 | 2:2 #7, -:5`

### 6. Maior com sombra de menor · The Legend of Zelda, campo
- **Por que funciona.** *Fonte*: o tema usa a terça maior junto com a 6ª e a 7ª menores; no do mar de Wind Waker, a terça menor só aparece lá pelo compasso 19 [10]. *Suponho*: é
  daí que vem o tom de aventura, alegre com perigo por perto.
- **Escrever.** Em MIXO ou com `1M`: **uma** nota emprestada por frase (`b6` ou `b3`), em tempo forte, caindo um semitom (`b6:3 5`). `4m.1`, com a tônica presa no baixo, prepara; `b6M` abre a
  janela. Guarde a sombra para a segunda metade da seção e volte ao maior.
- **No laço.** Fim aberto em `5sus/5M`, que pede a cabeça de novo.
- **Exemplo** (pradaria, `arpejo`, dyn 0.45), `1 4m.1 b6M 5sus/5M`:
  `3:3 2 1:2 5:2 | b6:3 5 4:4 | b6:2 5 4 b3:4 | 2:2 1:2 #7,:2 2:2`

### 7. Dois contra três · Zelda e Ocarina of Time, campo; Super Mario Bros.
- **Por que funciona.** *Fonte*: nos temas de campo, grupos de duas e de três notas se alternam, e em Ocarina of Time há tercinas de semínima [10]. Na superfície de Mario, tercinas na percussão correm
  sob melodia em dois [3]. *Suponho*: é o galope do herói, e deixa a melodia ser simples.
- **Escrever.** **A tercina já cabe no formato**: `1.333 1.333 1.334` (três em meio compasso) ou `.667 .667 .666`. Uma por frase, sempre no mesmo lugar, com o violão reto
  (`alternado`, `arpejo`). Em 3/4: melodia `3+3` contra a `valsa` 2+2+2. Não junte com golpe em 3+3+2.
- **No laço.** A tercina abre a frase, nunca fecha: assim a emenda fica lisa.
- **Exemplo** (lagoa, motivo alargado, `alternado`, dyn 0.5), `1 4 7 1`:
  `1:1.333 3:1.333 5:1.334 6:2 5:2 | 6:2 5 4 1':4 | 7:1.333 6:1.333 4:1.334 2:4 | 3:2 2:2 1:3 -`

### 8. Cinco notas dizem onde você está · Super Mario Bros., da superfície ao fim de jogo
- **Por que funciona.** *Fonte*: ele quer a peça reconhecida nas primeiras notas, para o jogador saber onde está [11]; trata a trilha como **uma obra só** e mostra quatro ou cinco músicas juntas
  ao diretor [12]. O fim de jogo retoma as três primeiras notas da superfície, estica, põe no tempo, tira a percussão e desacelera [3]; a intenção era animar a tentar de novo [1].
- **Escrever.** Aberturas lado a lado: muda o ritmo **ou** o primeiro salto. Para encerrar ou descansar, afrouxe a cabeça: sem pontuada nem síncope, durações dobradas, sem golpe, `dyn` em queda.
  Serve a `vila`, sonhos `p_*` e ao `Z` do mapa. Não há rallentando no formato: as notas é que alargam.
- **No laço.** A cabeça afrouxada, no fim da volta, faz a cabeça viva do começo parecer chegada.
- **Exemplo** (pradaria afrouxada, `lento` e último `respiro`, dyn [0.35, 0.15]), `1 1.3 5sus/5M 1`:
  `1:3 2 3:4 | 5:6 3:2 | 2:2 1:2 #7,:4 | 1:5 -:3`

## O que levo para a crítica e a criação
1. **Mapa x maré**: diferenciar a abertura do mapa por ritmo; o motivo de cada um fica.
2. Por fase, três perguntas: a cabeça do mundo toca nos primeiros 10 s? a levada diz o lugar sem a melodia? alguma coisa nova entra na volta do tema (4)?
3. Papéis por mundo: uma plataforma em stride (2), um escuro com riff de baixo (5), uma sombra de menor (6), uma coda afrouxada (8).
4. Baixo com linha própria (inversões, riff em `gui`) onde há muitas paralelas; em `pedal` e `rasgueado` o bloco é estilo e fica.

## Prova dos exemplos
`/tmp/claude-0/s/541257890113/scratchpad/mus/escolas/koji-kondo/exemplos.mjs` (usa o `compile` do jogo). Nos oito: todo 1º tempo cantado cai em nota do acorde, ocarina entre MIDI 54 e 72,
maior salto 8 semitons contando a emenda. Não testa beleza. Procurei semelhança com música conhecida só de memória; refazer na revisão.

## Fontes
1. Entrevista à NHK (2023), tradução: nintendoeverything.com/super-mario-bros-music-interview-koji-kondo/
2. Iwata Asks, Super Mario All-Stars, comentário de Kondo (parte 4): endereço atual em nintendo.com/en-gb/Iwata-Asks/Iwata-Asks-Super-Mario-All-Stars/
3. Slate, Schartmann: endereço em `ref-melodia.md`, fonte 1
4. Folha de aula, LibreTexts, **lida no PDF**: human.libretexts.org/@api/deki/files/102100/Koji_Kondo_Handout.pdf
5. Heazlewood-Dale, *Jazz and Culture* 6(2), 2023, só o resumo: doi.org/10.5406/25784773.6.2.02
6. Super Mario Wiki (fonte fraca): mariowiki.com/Ground_Theme_(Super_Mario_World)
7. Andrew Head, Forbes & Fifth, **lido no PDF**: archive.forbes5.pitt.edu/ojs/forbes5/article/view/34/32
8. Nintendo Life, sobre entrevista de 2001: nintendolife.com/news/2016/11/composer_koji_kondo_talks_super_mario_and_zelda_in_freshly_translated_2001_interview
9. Super Mario Wiki, citando Kondo (fonte fraca): mariowiki.com/Underground_BGM_(Super_Mario_Bros.)
10. Jason Brame, *Thematic Unity Across a Video Game Series*, ACT 2011/2, **lido no PDF**: ojournals.uni-bayreuth.de/index.php/act/article/download/423/411
11 e 12. Nintendo World Report, GDC 2007, ritmo e equilíbrio: nintendoworldreport.com/feature/13118 e /13119

As não marcadas como lidas no PDF vieram por resumo automático da página. Os itens "No laço" e os usos por fase são propostas minhas, sem fonte.
