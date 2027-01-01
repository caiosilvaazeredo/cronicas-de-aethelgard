# Criação da escola Shimomura (rodada 2): cinco reis

Arquivos: `themes/boss.ts` e `conjuntos/chefes.ts`. **`boss-base.ts` não mudou** (seções A a G e ferramentas iguais). Não ouvi nada: as notas
e os volumes foram medidos; o efeito no ouvido é suposição, a conferir pelo dono.

## Por que mexer
As seções do rei são boas e ficaram. Faltava, pelo estudo (`escolas/yoko-shimomura.md`): gesto próprio em três reis (Gnomo, Mercador e Tocha abriam com a
coroa `1 1 2 1`), **um canto que se lembra** (a luta era quase toda colcheia), e tensão vinda do baixo, não só do volume. Na etapa 1, Rainha e
Príncipes ainda gastavam uma seção comum que tocava igual em outros reis.

## O que mudou em cada rei
Cada rei ganhou uma seção de 8 compassos, o **canto do rei**, na etapa 1, que volta cheia na fúria. A introdução (2 compassos de rasgueado, quase igual em todos)
virou o gesto do rei na metade da velocidade. Tom, modo, andamento e número de compassos por etapa são os mesmos.

| Rei | Gênero e banda | Canto novo | Outros ajustes |
|---|---|---|---|
| Rainha | rock gótico: violino, piano, órgão; violoncelo responde em `patasR` | `descida`: baixo desce em semitons (Si até Fá#) e a melodia sobe contra ele. Sai `E` (etapa 1) e `G` (fúria) | `veneno` c1-2 e `venenoR` c3 reescritos: sai a figura parecida com "The Trooper", entra o cromatismo da aranha (`5 b5`) |
| Príncipes | metal melódico em dupla: guitarra e violino | `revoada`: um plana em nota larga, o outro faz o motivo do voo e enche os buracos (2ª voz escrita). Sai `D` e `F` | violino canta `asasR`; na etapa 1 os irmãos já trocam de papel |
| Gnomo | dança de feira: clarinete, rabeca, fagote | `roda`: o mesmo desenho em três tons, cada um um tom abaixo, e o 5 devolve. Sai `cogumelo1` e `gorro2` | `gorro` c1-2: pulinhos com buraco no lugar da coroa; o fagote responde |
| Mercador | tango e jazz latino: trompete, piano, congas, contrabaixo | `tango`: frase larga sobre a habanera do baixo. Sai `moedas1` e `pechincha2` | `pechincha` c1-2: entra no contratempo; baixo de habanera escrito; percussão passa de vassourinha para congas |
| Tocha | flamenco rock: **violoncelo** canta, violão rasgueia, órgão, peso só na fúria e no alto da etapa 1 | `cante`: voz larga, e a coroa martelada no baixo. Sai `pepitas1` e `ouro2` | `ouro` c1-2: nota longa que se desfaz; `incendio` c1-2 tinha os mesmos acordes e quase as mesmas notas de `leilao` (Mercador): agora sobe por 2 e b3 |

A coroa continua em toda luta: no `A` comum da etapa 0 (Rainha e Príncipes), no meio das frases do tema (Gnomo, Mercador, Tocha) e no baixo do `cante`.

## Medida
| | Nota longa no canto, etapas 0/1/2 (fração do tempo) | Compassos de seção comum | Canto menos resto, trecho forte, `--tenso` |
|---|---|---|---|
| Rainha | 0,35 0,44 0,30 -> 0,35 **0,51 0,34** | 32 -> 16 de 100 | 0,3 -> 0,3 dB |
| Príncipes | 0,49 0,48 0,42 -> 0,49 **0,58 0,50** | 24 -> 8 de 92 | 0,1 -> 0,1 dB |
| Gnomo | 0,19 0,23 0,21 -> 0,20 **0,34 0,33** | 0 | 0,1 -> 0,1 dB |
| Mercador | 0,36 0,38 0,36 -> 0,40 **0,47 0,43** | 0 | 2,2 -> 3,0 dB |
| Tocha | 0,37 0,36 0,31 -> **0,44 0,42** 0,32 | 0 | 1,4 -> -1,3 dB |

- Medi também seção por seção com `--tenso`. O pior caso dos cinco é `asasR`, -3,1 dB (acima do limite de -4). Os cantos novos ficam entre -0,6 e 3,0 dB.
- Volume por etapa: cada seção da etapa 1 fica acima de todas as da etapa 0. Na fúria, tudo menos o `cerco`, que é o fôlego de propósito, fica acima da etapa 1.
- O canto entra por volta de 13 s (Príncipes, Mercador), 26 s (Rainha, Gnomo) e 26 s (Tocha) depois da troca de etapa.
- Seções novas: melodia entre MIDI 58 e 77, salto máximo 11 semitons, todo compasso abre em nota do acorde (fora a introdução do Gnomo).

## O que ficou de propósito
`patas`, `fio`, `asas`, `duelo`, `enxame`, `cogumelo`, `raizes`, `feitico`, `moedas`, `saco`, `leilao`, `pepitas`, `tocha`, e todos os `cerco`.

## A conferir de ouvido
1. Tocha: o violoncelo fica na região da guitarra de peso. Mede bem, mas foi o canto que mais perdeu folga. Se sumir, suba `heavy.from` para 0.9.
2. Mercador: a habanera no contrabaixo sob as congas.
3. Semelhança com música conhecida: comparei só de memória e não reconheci nada nas seções novas; não há busca automática.
4. Entre reis, as sequências de 6 notas iguais que achei são arpejos, escadas de fim de frase e a coroa. `asas`, `patas` e `fio` dividem uma assim com os reis do Yamamoto: olhar na revisão em dupla.

## Pedidos ao motor
1. Rodar `mesa.cjs --volumes boss` no fim (Tocha e Mercador mudaram de banda).
2. Melhoria, não urgente: o crash e a virada não distinguem o canto do rei; um campo por seção para abrir o prato ajudaria a chegada.
