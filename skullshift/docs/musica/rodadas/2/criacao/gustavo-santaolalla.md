# Criação, escola Santaolalla (rodada 2)

Arquivos: `teias.ts`, `minas.ts`, `story.ts` e `conjuntos/teias-minas.ts`. `memory.ts` não mudou: já tem variação, violão cantando e despedida
vazia. Ninguém ouviu nada aqui: tudo foi medido ou lido nas notas. Não gravei áudio. Motivos, tons, modos e andamentos ficaram.

## Seis músicas com mudança maior
| Música | O que mudou | Por quê (técnica do estudo) |
|---|---|---|
| `story` | Hex é o violoncelo, Ossian o clarinete, sempre. Em `P` cada um fala na sua vez, antes era um instrumento só fazendo os dois. Hex pergunta, para na sensível e Ossian não responde. `G` troca o tremolo por quatro compassos quase vazios | dois personagens, dois timbres (7); silêncio que pergunta (2) |
| `teias:queen` | `Veneno`: o motivo da aranha vira baixo de quatro notas, em semínimas, colcheias e um tropeço de semicolcheias; a melodia ficou longa por cima e para no `7,` com 6 colcheias de silêncio, antes do tema | baixo que aperta (6). Troca também o trecho apontado como parecido com música conhecida |
| `teias:princes` | Forma `Morcego Abelha Coroa C A Asas`. `C` vira respiro logo depois da Coroa; `Asas` saiu da abertura e virou a virada que leva de volta ao começo | a parte forte demorava; cena vazia depois do auge (8) |
| `minas:treasury` | Refrão (`A2`) em segundo lugar, sem abertura. `Sombra`: o ladrão anda, para um compasso, e se ouvem dois passos. Saltério no ouro, trompete no refrão, clarinete na sombra | idem; riff mais buraco (1); três cores no lugar do trompete, que já canta em `dynamite` |
| `teias:cave` | `Gota`: a gota dura meio compasso e o resto é escuro; o eco da harpa volta uma vez sim, outra não | riff mais buraco (1); primeira caverna do mundo |
| `minas`, seção `C` | Martelada, compasso vazio (o acompanhamento responde, sempre no mesmo lugar), martelada, compasso vazio. Vale também em `mineentry`, `gun2`, `dynamite`, `treasury`, `goblinking` e `dungeon` | o mundo inteiro não tinha um compasso mudo no tema |

## Retoques
- `minas:darkmine`: a Chama (tema inteiro) vem antes do segundo Breu. `teias:darkcave`: a Luz vem antes do Eco.
- `minas:coop_1`: `A2` e `A` trocaram de lugar. `teias:dungeon`: `A2` antes do Labirinto, e `C` acompanhada só por `respiro`.
- Cantores: `teias` ganha oboé e `minas` clarinete nas voltas ímpares; `webbridge` passa a shamisen (o fio), com trompa no `Rompe`;
  `flooded` passa a flauta, com piano no `Fundo`.
- `p_teias`: a primeira voz continua na flauta de pã e a segunda vai para o violoncelo; na `C`, a voz do violão vai para o vibrafone.

## Medidas
| | Antes | Depois |
|---|---|---|
| Chegada a `dyn` perto do máximo: `princes` | 79 s | 35 s |
| Chegada a `dyn` ≥ 0.7: `treasury` / `coop_1` / `teias:dungeon` | 65 / 106 / 65 s | 18 / 29 / 46 s |
| Chegada perto do máximo: `darkmine` / `darkcave` | 106 / 67 s | 52 / 56 s (o trecho começa antes: 44 e 47 s) |
| Pausa no canto: `minas` / `princes` / `treasury` / `queen` / `story` | 11 / 20 / 15 / 19 / 20% | 15 / 27 / 21 / 23 / 29% |
| Compassos mudos na volta: `minas` / `treasury` / `princes` | 0 / 0 / 4 | 2 / 4 / 8 |
| Canto-resto em `teias:dungeon/C` | -4,6 dB | -3,4 dB |
| Canto-resto na `story`, seção H2 (as duas vozes) | 1,5 dB | 4,2 dB |

`mesa.cjs` nas minhas 30 músicas, no trecho forte e no calmo: o pior é `teias:dungeon`, -3,7 dB. Com `--tenso` (teias e minas), o pior é
`mineentry`, -3,3 dB. Por seção, `webbridge/Fio` é o mais justo: -3,8 dB.

**Continuam longe do auge**: `teias` do mapa (58 s até 0.7, mas o B chega antes e a ordem A B A2 C é a boa forma), `cave` (o refrão começa aos 39 s) e
`memory` (95 s, créditos). Deixei.

## Atenção para quem revisar
- `story/P`: o canto medido é só o de Ossian, então -1,1 dB ali é Hex falando mais alto (2,9 dB), não canto encoberto.
- O `b2` e o `7,` do baixo de `Veneno` raspam na melodia de propósito.
- Shamisen não sustenta: se as notas longas da ponte soarem curtas, a troca é voltar ao violino.

## Pedidos ao motor
1. `leadIn` com oitava por instrumento: o violino no `Rompe` subiria uma oitava sozinho (até MIDI 86), por causa de uma única nota grave do tema.
   Por isso usei trompa. O mesmo pode acontecer em outras músicas.
2. Ganho do shamisen: uns 1,5 dB a mais. E refazer `volumes.ts` no fim (`story`, `webbridge`, `flooded` e `treasury` trocaram de cantor).
3. `secondIn`, como o `leadIn`: outra segunda voz por seção.
4. Silêncio de verdade: um `groove` vazio. Hoje o mais magro ainda toca cinco notas por compasso, e a cama segue.

## Testes
`npx tsc --noEmit` limpo. `score`, `ensemble` e `music`: 98 de 98.
