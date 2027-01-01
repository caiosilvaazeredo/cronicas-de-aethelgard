# Composição, mundos do fim (Forja, Céu, Reino, Centro, Final), rodada 1

Ninguém ouviu. **Medido** = partitura compilada ou gravação com o tocador do jogo; **suponho** = leitura de músico.
Gravações: `/tmp/claude-0/s/541257890113/scratchpad/mus/rodada1/fim/antes/` e `.../depois/` (`<tema>-<fase>.wav`, 120 s, 41 fases; a base do
mundo é `<tema>-tema.wav`). As de antes foram refeitas no motor de 04:26, então os dois lados usam o mesmo tocador. `cmp.py` na
mesma pasta refaz a comparação.

## Medidas gerais
- Seção mais forte de cada fase: entre -1,1 dB (`centro:dark`, pedido) e +0,8 dB (`p_asas`) contra antes. O limite era +3.
- Melodia entre MIDI 53 e 77 nas duas voltas. Maior salto: 14 semitons, igual ao teto.
- Em toda fase a volta ímpar difere da par em 2 seções ou mais.
- Forja: fecho `2 1` em 100% das seções na maioria das fases; agora no máximo 3 de 7 (`forgegun`, `chase`, `volcano`), e toda fase tem
  pelo menos uma seção aberta (em `chase` é a F3, que sobe e para no 2).

## Em todos os mundos
- `leadAlt` em A, A2, B, C e nas seções próprias: c1-2 iguais, resposta nova. Onde havia par de seções gêmeas (`F1/F1b`, `K1/K1b`, `Y1/Y1b` no Céu, `C/C2` no
  Reino), elas trocam de resposta entre si, para a mesma frase não voltar igual.
- Pausa no fim das frases que estavam coladas; `gui` no buraco de parte dos finais, não em todos.
- Masmorras (`forja`, `ceu`, `reino`): salto ao b6, queda no 5, ocarina calada um compasso, e o violão repete o gesto no grave.
- Hex (`5 4 3` e a sensível grave) uma vez em cada sonho: `p_forja` S1b, `p_fogo` P2, `p_asas` N2b.
- Memória sem resposta: `key3` K4 (no violão), `skykey` Y3, `wingkey` W5. Vai uma oitava acima (`5 1' 2' 3'`): o 5 grave sai da região da ocarina.

## Forja
| Fase | Forma | O que mudou e por quê |
|---|---|---|
| tema | igual | A2 fecha `4/7 1`; B acaba aberta no 2; D: o violão canta a martelada, com câmbio flamenco (`b3M7/6M`) antes de cair |
| forgegate | `P G1 G2 A B P G1 G2 A2` | jato aos 35 s (era 52); G1 sobre pedal, `dyn` 0,15 a 0,5; P fecha `7 1` |
| chase | `F1 F2 F3 F4 A2 F5 F4` | F3 é a onda que freia: pedal, golpe só nos 2 últimos compassos; F4 entra 3,4 dB acima. F5 sem o arpejo de estudo |
| key3 | igual | K5 com acordes próprios; K4 violão solo, baixo 1 7 6 5 |
| lavatide | igual, sem introdução | L3: baixo desce com a água (1 3 4 2, 6 5 4 1); maré alta aos 17 s |
| geysers | `E1 E2 E3 A D E1 E2 B` | E2 reescrita (era grupo de 3 notas repetido); E3 aos 31 s (era 70) |
| forgegun | `T1 T2 T3 A T1 C T2` | T3 aos 28 s (era 49); T2 aberta |
| obsidian | igual | O1 com `1/4` e `1/2` sob as notas que raspavam; melodia par quase intocada; O2 aberta |
| anvil | igual | N3: o ferreiro é o bordão do violão; N1 fecha `7/4 1` |
| magma | `H1 H2 H3 D H1 B H3` | H3 abre com a martelada no agudo; auge aos 31 s (era 62); H1 com `1/2` |
| volcano | igual | V2 fecha `4/5M 1`; V3 aberta, com o violão no compasso mudo |
| p_forja | `S1 S2 S3 D S2 S1b` | inversões em S2; aceno de Hex só na despedida |
| dungeon | igual | gesto das masmorras em U1 |

## Céu
- A2 passa por `b6M 7` (era a harmonia de A). B com baixo 4 3 2 3. D: o violão canta a rajada, a ocarina responde de longe.
- `5M 5M` só ficou em B e em `winds` V2. Trocas: `4 5M`, `2 5M`, `5sus 5M`, `b6M 5M`, com a melodia do c7 refeita.
- Parte forte (antes > depois): `sky` 72 > 38 s, `emberclouds` 78 > 30, `winds` 60 > 40, `meteor` 65 > 30, `emberbees` 74 > 28, `cloudcastle` 56 > 39.
- `winds` Vb: melodia nova depois do c2 (eram 49 notas iguais). V4: baixo cromático 1 7 6 b6 5.
- `firewinds`: F2 acaba em `6M 5M` e F1b em `4/7 1` (todas acabavam em `2 1`).

## Reino
- `b6M 5M` saiu de B e C (`4m 5M`) e de D (`b2M 5M`); ficou em C2. B com baixo 3 2 1 7; D com 1 7 6 5.
- `wingsgate` P S C A B A2 (17 s), `wingwinds` V1 V2 C A V1 B (16 s), `winggun` T1 T2 C2 R T1 A2 T2 (28 s, era 64).
- `wingkey`: W5 nova no lugar da segunda W1; W4 é o violão dançando sozinho.
- `p_asas`: N1 sobe por `b6M 7` e resolve na N2. `dungeon` X1 não copia mais `emberclouds`.

## Centro e Final
- `finale`: `H A T B`. As notas de H e T não mudaram; A e B, comuns ao mundo, têm resposta nova na volta ímpar.
- `dark`: A a 0,25, K de 0,3 a 0,55. Medido: K é a mais forte (1,7 dB acima de A; antes A passava K). No silêncio de K c2, o violão ecoa.
- `doors`: P2 com c1 e c3 próprios; seção G só de violão; volta de 86 s (era 71).
- `mausoleum`: U c1 `1/6M`; V com pedal de verdade. `final.ts`: não mexi.

## O que não resolvi
- `reino:winggun` ainda tem 3 de 7 seções em `b6M 5M`.
- `ceu:p_fogo` e `reino` (tema) só chegam ao auge depois de 60 s: um é sonho, o outro não toca em fase de correr.
- A linha do violão nas seções solo está limpa na partitura; se ela sobressai no ouvido, só ouvindo.
