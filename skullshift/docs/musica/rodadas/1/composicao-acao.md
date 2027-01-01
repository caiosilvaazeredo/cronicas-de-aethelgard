# Composição da rodada 1: ação

Agente `mus-comp-acao`: voos, chefes, versus, mapa, história e memória. O `menu.ts` não foi tocado. **Ninguém ouviu nada.**
"Medido" vem das gravações e das partituras; o que o jogador vai sentir é suposição.

## Como medi
- Gravações em `/tmp/claude-0/s/541257890113/scratchpad/mus/rodada1/mus-comp-acao/`: `antes/` e `depois/`, um `.wav` e um `.txt` por música.
- As duas pastas usam o motor do commit "baixo que desce de verdade". Em `antes/` estão as partituras do commit 2a8ff26.
- O `gravar.cjs` levou mais de 3 minutos num chefe inteiro sem acabar. Usei uma cópia dele (`grava2.cjs`, mesma pasta) com o mesmo
  tocador, que grava de 8 em 8 compassos e soma as caudas. Num trecho de 40 s de `skyroute`, a diferença entre seções bateu com a do
  original a menos de 0,7 dB. Na emenda dos blocos, a ocarina não liga uma nota na outra.
- dB é volume médio. Chefes e versus com a camada tensa; o resto sem ela.

## Trechos que lembravam músicas conhecidas
- **Chefes ("Parabéns")**: trocadas as saídas da célula `1 1 2 1`. Procurei os intervalos dos dois primeiros versos em todas as
  seções e emendas, nas duas voltas: havia em sharkking, treasury, queen, gnollking, lizardking e gnomeking (no `cerco`, caso que não
  estava nos achados). Agora não há nenhum.
- **Memória e história (Condado)**: a cabeça `5, 1 2 3 5` fica; a descida virou `6 5 3` (memória) e `1' 7 5` (história). A busca pelo
  contorno antigo não acha mais nada. A cabeça ainda é parecida, porque o plano mandou guardá-la.

## Voos
Simulei o que toca em cada voo com a regra de `music.ts`, vindo do mapa (100 bpm) e em nova tentativa (andamento cheio).

| Voo | O que toca agora (compassos) |
|---|---|
| `skyroute` | D1 4, A 4, S 6, T 2, V 4, festa |
| `stormflight` | Z1 4, A 4, C 6, T 2, V 4, festa |
| `duskflight` | asas 4, dourado 4 a 6, horizonte 6, eclipse 2, hino 4 |
| `plane` | faisca 4, duelo 4, canto 4, incendio 8, labareda 2 ou 3, chefe |
| `flight` | estrelas 2, noite1 4, cavalga 4, lua 6, gloria 8, constelacao 4, chefe |

- **O hino toca inteiro**: 4 compassos, acabando no 1 longo. Sem introdução, menos em `flight`, onde ela cabe. Na segunda
  tentativa entram mais 2 compassos de decolagem.
- **Três aberturas diferentes**: `skyroute` guarda o motivo; `cavalga` e `asas` mudaram o ritmo.
- **Crescer**: o auge vai com uma ocarina só; a segunda e o rasgueado cheio entram com o chefe. O triunfo em maior só toca na etapa 5.
- **Respiro**: pausa no fim das frases de 4 compassos nas seções que mexi.

| dB por etapa | Antes | Depois |
|---|---|---|
| `skyroute` | -35,8 / -33,1 / -29,3 / -29,1 | -35,6 / -33,1 / -30,1 / -29,0 |
| `stormflight` | -34,6 / -32,2 / -28,8 / -28,6 | -35,1 / -32,4 / -29,7 / -28,5 |
| `duskflight` | -35,8 / -33,2 / -28,5 / -28,2 | -35,5 / -33,7 / -29,3 / -28,0 |
| `plane` | -36,1 / -32,4 / -29,0 / -28,8 / -28,4 / -28,3 | -36,0 / -33,3 / -31,1 / -29,0 / -28,4 / -28,1 |
| `flight` | -37,4 / -33,5 / -29,3 / -28,9 / -28,8 / -28,7 | -37,5 / -33,9 / -31,4 / -29,3 / -28,9 / -28,7 |

## Chefes
| dB por etapa (tenso) | Antes | Depois |
|---|---|---|
| `volcano` | -30,1 / -28,6 / -26,8 | -32,3 / -29,2 / -26,8 |
| `queen` | -30,0 / -27,9 / -26,8 | -32,4 / -28,9 / -27,1 |
| `princes` | -30,1 / -28,4 / -27,0 | -32,4 / -29,3 / -27,1 |
| `sharkking` | -30,0 / -28,4 / -26,8 | -32,2 / -28,8 / -27,1 |
| `gnollking` | -30,2 / -28,2 / -26,9 | -32,1 / -29,1 / -27,0 |
| `gnomeking` | -30,2 / -28,4 / -27,1 | -32,3 / -28,9 / -27,2 |
| `treasury` | -30,2 / -28,5 / -26,9 | -32,1 / -29,0 / -26,8 |
| `goblinking` | -30,1 / -28,4 / -26,9 | -32,3 / -28,9 / -27,0 |
| `lizardking` | -29,8 / -28,6 / -26,7 | -32,2 / -29,1 / -26,9 |
| `coop_boss` | -29,8 / -28,2 / -26,8 | -32,2 / -28,9 / -26,8 |

- **Degrau**: todos sobem 1,7 dB ou mais por etapa (meta 1,5). Veio de baixar o começo, não de subir o fim.
- **Três desenhos**: peso (volcano, coop_boss, lizardking: golpe e um compasso ressoando), maré (sharkking, queen: seções em rampa),
  disparada (princes, gnollking: etapa 0 mais curta). Os outros três dançam, com o 4º compasso aberto.
- **`sharkking` em 3/4**, com todas as seções reescritas. É o único rei em três tempos.
- **`cerco` próprio em cada rei**: motivo dele cantado sobre pedal de verdade, 2 a 3 dB abaixo do resto da fúria.
- **O tema não volta igual na mesma luta**: cada rei tem uma segunda resposta para os três temas.
- Célula `1 1 2 1` no máximo 6 vezes por etapa (havia até 15). `lizardking` subiu de tom (-1 para 1) e ganhou o trítono; `incendio` e
  `leilao` abrem com `6M 7M 1 1`.

## Versus, mapa, história e memória
- **Versus**: D tem melodia nova e acaba na dominante; C usa `4/5M`; a falseta é cantada pelo violão. `Fim` (2 compassos) desce 3 dB antes
  da volta, e A recomeça no mesmo nível (antes caía quase 3 dB).
- **Mapa**: em G o violão canta com o baixo descendo, e a ocarina só chama. A e B mudam na volta ímpar.
- **História**: H e O mudam na volta ímpar. O resto ficou.
- **Memória**: em G o violão canta a lembrança; A2 tem baixo Dó, Si, Lá, Sol; C cresce em rampa; A e B mudam na volta ímpar.

## O que ficou por resolver
- Em `plane` e `flight`, da etapa 3 em diante cada degrau é de 0,2 a 0,6 dB: as médias sobem, mas quase não se percebe só por volume. A
  diferença ali é a entrada do tom maior e a melodia. Para subir mais, o auge teria de baixar, o que contraria a queixa do dono.
- Nas seções de chefe com a segunda ocarina escrita, a melodia é igual na volta ímpar: o motor não tem uma segunda voz por volta. A troca
  foi feita com uma segunda seção dentro da mesma volta.
- O violão escrito (`gui`) só entra em seis reis (volcano, sharkking e, pelo tema comum, queen, princes, lizardking e coop_boss), no versus,
  no mapa e na memória.
- A intenção do Xamã e da memória em outras fases é dos outros compositores. Nada aqui foi conferido com o ouvido.
