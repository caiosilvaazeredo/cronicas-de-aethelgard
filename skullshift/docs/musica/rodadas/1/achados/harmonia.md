# Harmonia e ritmo: achados da rodada 1

Agente `mus-val-harmonia`. Não ouvi nada. **Medido** = conta feita sobre as partituras compiladas (`score.ts` e `themes/`), sem a camada tensa. **Suponho** = leitura de músico, a confirmar com o ouvido. Não gravei áudio.

Cobertura: 148 versões (17 temas e 131 fases), 518 seções distintas. O menu ficou fora: já aprovado.

Acordes escritos no jeito do projeto (`b6M`, `4/7`). "c7" = compasso 7 da seção. "Encaixe" é a fração do tempo da melodia que cai em nota do acorde, com peso maior no tempo forte e desconto para semitom longo (1 é perfeito); serve para comparar duas opções no mesmo compasso.

## Resumo

- A harmonia é boa na maior parte: média 4 ou mais em pradaria, lagoa, bosque, voo, final, memória e história.
- O ponto fraco é o **fecho das seções**: cada mundo achou uma fórmula e a repete. Na Forja são 41 de 45 seções.
- Há dois defeitos de motor: o violão do compasso anterior sobra por cima da melodia nova, e não existe acorde invertido.

## Achados, do mais grave ao menos

### 1. Forja: 41 de 45 seções fecham com o mesmo `2 1`
- **Onde:** `forja`, todas as fases. Seções A, A2, B, C, D (c7-8) e quase todas as próprias. Em 10 das 13 versões, 100% das seções fecham assim.
- **Medido:** 20 blocos de 4 acordes da trilha são `4 b3M 2 1`, quase todos daqui. 26% das trocas de acorde do mundo são entre 1 e b2. As fases mudam de tom e andamento, não de caminho.
- **Incomoda porque** são dez fases seguidas com o mesmo ponto final a cada 8 compassos. Nada mais soa como chegada.
- **Proposta:** guardar `2 1` para A, C e o chefe. Trocas em c7 que conservam a melodia, com encaixe igual ou melhor que o atual:

| Novo c7 | Seções | Encaixe (antes -> depois) |
|---|---|---|
| `4/7` | `tema/B`, `forgegate/P`, `geysers/E3`, `obsidian/O1`, `dungeon/U1` | 0,90 -> 0,90 (U1 0,89 -> 0,89) |
| `4/7` | `key3/K3`, `volcano/V3`, `dungeon/U2` | 1,00 -> 1,00 |
| `7/4` | `chase/F2`, `chase/F3`, `lavatide/L2`, `magma/H3` | 0,68 a 0,80 -> 0,84 a 0,90 |
| `4/5M` | `volcano/V2`, `magma/H1` | 0,30 -> 0,70 e 0,13 -> 0,63 |

- Uma seção por fase deve acabar aberta, em `2` ou `5M`, para a volta do tema ter peso. Isso pede outro último compasso de melodia.
- **Aceite:** nenhuma fase da Forja com mais da metade das seções em `2 1`.

### 2. Motor: o violão do compasso anterior raspa na primeira nota da melodia
- **Onde:** `score.ts`, `strumOn`, linha do `p`: `Math.min(len, span - at + 2)`. A nota pode soar 2 colcheias dentro do compasso seguinte.
- **Medido:** 135 passagens em que essa sobra fica a um semitom (ou nona menor) da nota do 1º tempo por cerca de 1 colcheia ou mais. Nas 135, a nota que sobra não pertence ao acorde novo. Das raspas de 0,35 s ou mais, 67 de 93 vêm daqui.
- **Piores:** `centro:dark` K c8 (Si♭3 contra Lá3, 0,76 s), `story` H c8 (0,75 s), `centro:library` A c2 e c3 (0,74 s), `lagoa:deeplagoon` F2 c3 e c6 (0,65 s).
- **Incomoda porque** acontece justamente na nota de chegada e nas fases lentas, onde o ouvido tem tempo. Suponho que soe como nota errada.
- **Proposta:** em `sectionBars`, cortar no fim do compasso a nota cuja classe não esteja no acorde seguinte. Na última barra da seção, olhar o acorde da seção que vem. Nota comum aos dois acordes continua soando. O menu usa outro código e não muda.

### 3. Forja: nota b2 parada sobre o 1 maior
- **Onde e medido:** `obsidian/O1` c3 tem o choque mais longo da trilha: Sol♭3 por 4 colcheias sobre Fá maior, 1,1 s, com a levada `lento` a dyn 0,3. Também `volcano/V1` c1 (0,8 s) e `magma/H1` c1 (0,7 s). Em `obsidian/O1` c1, a 4 fica sobre o 1 maior.
- **Incomoda porque** não há resolução à vista: no frígio o b2 é tempero de passagem, não pouso.
- **Proposta:** dividir o acorde e deixar a melodia igual. O encaixe vai de -0,13 a 0,91 em O1 c3, de 0,14 a 0,90 em V1 c1 e de -0,20 a 0,87 em H1 c1, os três com `1/2`. Em O1 c1, `1/4` leva de 0,29 a 0,86.

### 4. Entrada do chefe: o andamento leva até 16 s para chegar e três tons caem
- **Onde:** passagem da fase para `boss:*`. Em `music.ts`, o andamento anda no máximo 8 bpm por compasso.
- **Medido:** `goblinking` 94 -> 152 leva 8 compassos (16 s), `queen` 93 -> 148 leva 7 (15 s), `gnomeking` e `princes` levam 6 (11 s), `treasury` e `lizardking` levam 5 (10 s). A camada tensa pede mais 8%, o que alonga. Parte pode passar escondida na fala do chefe.
- **Medido:** o tom desce meio tom em `lizardking` (Lá -> Lá♭), `gnomeking` (Si -> Si♭) e `treasury` (Ré -> Ré♭). Em `queen` sobe meio tom, e é o certo.
- **Incomoda porque** a luta começa arrastada e, nesses três, com cor de desânimo (suponho).
- **Proposta:** em `music.ts`, passo de `max(8, diferença/3)` quando a faixa nova é `boss` ou `final`. Nos tons, sem passar da região da ocarina (conferido):
  - `boss:lizardking`: `transpose` -1 -> 1, meio tom acima da fase (melodia até 77).
  - `minas:treasury` (a fase): 2 -> 0. Fica em Dó e o chefe entra meio tom acima (melodia de 55 a 75).
  - `bosque:gnomeking` (a fase): -3 -> -4. Mesmo tom do chefe, sem queda (melodia desce a 53, o limite).

### 5. Versus: o duelo é a Forja em oito acordes
- **Onde:** `versus`, seções A, B, C, R, D, A2.
- **Medido:** 5 das 6 seções da forma fecham em `2 1`. A e A2 têm os mesmos 8 acordes; R e D também. Só 5 acordes ao todo, e 36% das trocas são entre 1 e b2, o maior valor da trilha. Em C c7 a melodia quase não toca o acorde (encaixe 0,20).
- **Incomoda porque** é a música da partida repetida, a que mais se ouve em laço, e volta a cada 80 s.
- **Proposta:** C c7 `4/5M` (encaixe 0,80) e A2 c7 `4/7` (0,79, igual). Trocar D para `6M 7M 1 1 6M 7M 4 5M`, com melodia nova. Pelo menos uma seção deve acabar fora do 1.

### 6. Reino das Asas: `b6M 5M` fecha 8 de 26 seções, e um bloco vem do Céu
- **Onde:** `reino/B`, `C`, `D` c7-8; `wingsgate/P`, `winggun/T1`, `wingkey/W3`, `wingguard/G3`, `dungeon/X1`.
- **Medido:** em `reino:dungeon`, 4 de 5 seções fecham assim. X1 tem os mesmos 8 acordes de `ceu:emberclouds/N` (`1 7 1 4 3 7 b6M 5M`), o mundo vizinho. `reino/B` tem os mesmos 8 acordes de `mare/B` e `mare:masts/Vertigem`.
- **Incomoda porque** o último reino antes do Santuário devia soar mais alto que o resto, e soa como a primeira ilha.
- **Proposta:** `reino/B` c7 `4m` (encaixe 0,81 contra 0,71 hoje); `reino/C` c7 `4m` (0,90, igual); `reino/D` c7 `b2M` (0,81 contra 0,90: cor nova a preço pequeno). Em `dungeon/X1`, c5 `1` (0,88 contra 1,00) quebra a cópia.

### 7. Minas: o mesmo fecho `4/5M 1` nas seções que mais voltam
- **Onde:** `minas/A` e `A2` c7-8. A aparece em 12 versões e A2 em 11.
- **Medido:** em 8 das 15 versões, 50% ou mais das seções fecham em `5M 1`. Entre as dez fases principais não há nenhuma em 3/4; só o prólogo `p_minas` tem.
- **Incomoda porque** A e A2 são o rosto do mundo e acabam iguais: a volta não traz notícia.
- **Proposta:** manter A. Em A2, reescrever c7-8 com `b2M/5M 1` e melodia para ele; só trocar o acorde não serve (o encaixe cai de 0,90). Dar 3/4 a `flooded`, com seções próprias.

### 8. Não existe acorde invertido: o baixo só toca a fundamental
- **Onde:** `score.ts`, `strumOn` e `parseChord`. Vale para toda a trilha menos o menu.
- **Medido:** em 100% dos acordes o primeiro baixo é a fundamental. O baixo salta em média 3 a 5 semitons por compasso na maioria dos mundos e quase não desenha linha.
- **Incomoda porque** baixo que anda por grau é metade da emoção do violão clássico (suponho), e falta nas cenas lentas.
- **Proposta:** aceitar `acorde^grau`, só para o baixo: `^3` terça, `^5` quinta. As notas do acorde não mudam, então a melodia escrita continua valendo. Usos prontos:
  - `reino/D` c1-4: `1 5m^3 4^3 1^5`, baixo 1 b7 6 5. O mesmo em `reino:wingkey/W4` e `p_asas/N2`.
  - `world/G` c1-3: `1 5m^3 b6M`, baixo 1 b7 b6.

### 9. Céu de Brasa: dois compassos parados em `5M 5M`
- **Onde:** `ceu/B`, `embergun/G1` e `G2`, `emberbees/Z1` e `Z2`, `meteor/M` e `M2`, `emberclouds/N2`, `p_fogo/P2`, sempre c7-8.
- **Medido:** 11 de 34 seções acabam com dois compassos do mesmo dominante.
- **Incomoda porque** o voo perde altura antes de cada volta. Uma vez cria espera; em toda seção vira hábito.
- **Proposta:** `5sus 5M` onde a melodia já aceita: `emberclouds/N2` (0,88, igual), `meteor/M` (0,90 contra 1,00), `embergun/G2` (0,78 contra 0,83). Nas outras, mudar c7 e melodia juntos. Manter em `ceu/B`.

### 10. `teias:webgun`: melodia em oitava com o baixo no começo do compasso
- **Onde:** seções Tiro e Onda, quase todos os compassos.
- **Medido:** 24 de 38 trocas de acorde (63%) têm baixo e ocarina andando em oitava paralela no 1º tempo. É o pico da trilha; o comum é 5 a 20%. Depois vêm `lagoa:poisonmarsh` e `flight:skyroute` (38%) e `minas:cavein` (36%).
- **Incomoda porque** as duas vozes viram uma: o dueto encolhe na seção mais forte (dyn 0,95).
- **Proposta:** em Onda, começar por outra nota do acorde e guardar a fundamental para o meio: c1 `5:1.5 1':1.5 7 1':2 5:2`, c2 `2':1.5 b7:1.5 6 b7:2 4:2`, c3 `3:1.5 6:1.5 5 6:2 3:2`. Tiro pode ficar como está.

### 11. Chefes: sete lutas abrem com `1 1 2 1`, e todas em 4/4
- **Onde:** `boss/A`, `volcano/martelo`, `princes/asas`, `gnollking/uivo`, `goblinking/ouro`, `lizardking/lingua`, `coop_boss/pedagio`, c1-4.
- **Medido:** 7 das 11 versões. Andamento de 141 a 157, 11 de 11 em 4/4, 28% das trocas entre 1 e b2. `treasury` e `goblinking` usam 4 acordes na luta inteira.
- **Incomoda porque** os chefes são o auge de cada mundo e se apresentam com a mesma frase harmônica.
- **Proposta:** pôr `sharkking` em 3/4 (6 colcheias, acento em 3+3): o mundo dele já é quase todo em 3/4. Em `goblinking/incendio` e `treasury/leilao`, abrir com `6M 7M 1 1` na etapa 3. Em `lizardking/lingua`, `1 b5M 1 2`, o trítono do pântano que já existe em `poisonmarsh/O`.

### 12. Repetição "com mudança" que não muda a harmonia
- **Onde e medido:** mesmos 8 acordes em `mare:deck` Giga e Giga2, `mare:crabs` Pinca e Pinca2, `mare:wreck` Tabuas e Tabuas2, `mare:sharkking` Rei e Rei2, `teias` A e A2, `teias:eggs` Ninho e Ninho2, `ceu` A e A2, `flight:skyroute` A e A2, `forja:key3` K1 e K5.
- **Incomoda porque** melodia e acordes voltam juntos, e a fase parece mais curta do que é.
- **Proposta:** mudar 2 acordes na volta, em c5-6, como já fazem `pradaria/A2` (`b3M` e `4/7`) e `bosque/A2` (`b6M b7M`). Começar por `mare:deck` e `teias/A2`.

### 13. Andaluza `1 b7M b6M 5M` por toda parte
- **Onde e medido:** 15 seções de 9 temas têm esse bloco, entre elas `mare:sharkking/Cardume`, `minas:cavein/Queda` e `final/FU`, que o tocam duas vezes em 8 compassos.
- **Incomoda porque** a luta final usa essa queda como assinatura. Quando chega, já foi ouvida em quase todos os mundos.
- **Proposta:** reservá-la a `final`, `teias:webgun/Onda` e `boneyard`. Em `cavein/Queda` c5-8 e em `Cardume` c5-8, escrever outra descida.

### 14. Meia cadência em 5 menor antes de seção forte
- **Onde:** 25 seções acabam em `5` menor, entre elas `pradaria/B`, `road/R`, `lagoa:mangrove/K`.
- **Medido:** em `pradaria` a seção B leva de volta ao tema cheio (A2).
- **Incomoda porque** sem a sensível a volta não é empurrada. No sossego (`vila`, `deeplagoon`) é qualidade.
- **Proposta:** `5sus/5M` só no c8 de `pradaria/B` (encaixe 1,00, igual), `road/R` (0,88) e `mangrove/K` (1,00). As outras ficam.

### 15. Raspas soltas, cada uma com um conserto
- `minas:p_minas/Eco` c3: Lá♭4 sobre Sol no acorde, 0,9 s. Trocar `4` por `7`: encaixe 0,08 -> 0,62.
- `teias:nest/Teto` c8: b2 no 1º tempo sobre 5M. Trocar por `b2M/5M`: 0,00 -> 0,80.
- `bosque:p_bosque/Y2` c5: b6 sobre b3M. Trocar por `b3M/b6M`: 0,43 -> 0,62.
- `centro:mausoleum/U` c1: b6 sobre 1m. Trocar por `1/6M`: 0,40 -> 0,60.

## Nota por tema e fase

Tônica % = parte do tempo no grau 1. Raspa % = parte do tempo da melodia a um semitom (ou nona menor) do violão por 0,9 colcheia ou mais. A nota nasce de uma regra (variedade de fechos, progressão repetida, raspa, oitava paralela, tônica, número de acordes) e eu a ajustei em parte das linhas depois de ler a partitura: é juízo, não medida.

| Tema:fase | Tom e modo | Comp. e bpm | Tônica % | Fecho mais comum (% das seções) | Raspa % | Nota | Observação |
|---|---|---|---|---|---|---|---|
| menu | Ré dórico | 3/4 112 | - | - | - | aprovada | Não avaliada: não tocar |
| world | A dórico | 3/4 100 | 27 | 5m>1m (25) | 0.3 | 4,5 | Três cadências diferentes; só a ponte Z termina em v menor |
| pradaria | G mixolídio | 4/4 108 | 31 | 5m>1M (20) | 0 | 4,5 | Mixolídio com b3M e 4/7: cor própria clara |
| pradaria:road | G mixolídio | 4/4 108 | 31 | b7M>1M (29) | 0 | 4,5 | Boa; R fecha em 5 menor (meia cadência mole) |
| pradaria:key1 | C mixolídio | 4/4 99 | 34 | b7M>1M (33) | 2.3 | 4,5 | Sólida |
| pradaria:stampede | A mixolídio | 4/4 127 | 30 | 4M>5M (33) | 0 | 4 | E1 para 2 compassos por acorde: urgência pelo ritmo harmônico lento, funciona |
| pradaria:gun1 | D mixolídio | 4/4 124 | 33 | b7M>1M (33) | 0.8 | 4 | Sólida |
| pradaria:boneyard | E mixolídio | 4/4 97 | 33 | 4M>5M (50) | 1.2 | 4,5 | Linha escura b6M e 4 maior, bem diferente da vizinha |
| pradaria:farm | F mixolídio | 3/4 97 | 33 | 5M>1M (50) | 0.4 | 4 | Única em 3/4 do mundo: preciosa |
| pradaria:tallgrass | D mixolídio | 4/4 94 | 31 | 4M>5M (71) | 2.6 | 4 | Sólida |
| pradaria:caravan | B frígio dom. | 4/4 124 | 42 | b2M>1M (100) | 2.1 | 3 | Cor excelente, mas as 4 seções fecham b2M>1M e só usa 5 acordes |
| pradaria:windmill | A mixolídio | 4/4 108 | 29 | 4M>5s (33) | 0 | 4 | Sólida |
| pradaria:gnollking | C mixolídio | 4/4 127 | 33 | 4m>5M (33) | 0 | 4,5 | Sólida |
| pradaria:p_vila | D mixolídio | 4/4 94 | 35 | b7M>1M (33) | 2.5 | 4 | Sólida |
| pradaria:p_pradaria | Bb mixolídio | 4/4 97 | 27 | b7M>5s (50) | 0 | 4,5 | Terças distantes (b3M, b6M): sonho de verdade |
| pradaria:vila | C mixolídio | 4/4 94 | 35 | b7M>1M (50) | 2.2 | 4 | Sólida |
| pradaria:emporio | F mixolídio | 4/4 100 | 30 | b7M>1M (40) | 1.2 | 4,5 | 2M e 5M de passagem: ginga |
| pradaria:dungeon | Gb mixolídio | 4/4 112 | 34 | b6M>5M (29) | 1.1 | 4,5 | Sólida |
| mare | A dórico | 3/4 104 | 31 | 5M>1m (50) | 2.1 | 4 | Sólida |
| mare:shore | A dórico | 3/4 104 | 30 | 5M>1m (43) | 1 | 4 | Sólida |
| mare:crabs | C mixolídio | 3/4 118 | 36 | 5M>1M (57) | 0.3 | 3,5 | Pinca e Pinca2 com os mesmos 8 acordes |
| mare:hightide | G dórico | 3/4 101 | 27 | 5M>1m (38) | 1.5 | 4 | Enche sobe grau a grau (1 2 3 4 5m 7): a maré se ouve na harmonia |
| mare:wreck | C dórico | 3/4 108 | 29 | b6M>5M (43) | 1.6 | 3,5 | Tabuas e Tabuas2 iguais; A também volta |
| mare:deck | B dórico | 3/4 116 | 38 | 5M>1m (57) | 0 | 3 | Giga e Giga2 com os mesmos 8 acordes; 57% das seções em 5M>1m |
| mare:undersea | F lídio | 4/4 88 | 20 | 2M>5M (80) | 2.4 | 4 | Única lídia em 4/4 do mundo; 80% das seções em 2M>5M |
| mare:floodgates | Bb dórico | 3/4 98 | 27 | 4M>5m (25) | 2.1 | 4,5 | 28% em oitava paralela |
| mare:masts | D dórico | 3/4 112 | 30 | 5M>5M (25) | 1.2 | 4,5 | Sólida |
| mare:reef | Ab dórico | 3/4 106 | 30 | 5M>1m (43) | 0.6 | 4 | Brasa com b2M: ótima cor |
| mare:sharkking | E menor harm. | 4/4 120 | 36 | b2M>5M (43) | 0 | 3,5 | Cardume usa a andaluza inteira 2 vezes; Rei = Rei2 |
| mare:p_mare | C dórico | 3/4 92 | 25 | b7M>4M (29) | 1.2 | 4,5 | Sólida |
| mare:coop_boss | Gb dórico | 3/4 98 | 41 | 5M>1m (86) | 0.9 | 3 | 6 de 7 seções em 5M>1m; 41% do tempo na tônica |
| mare:dungeon | G dórico | 3/4 114 | 28 | b6M>5M (44) | 0 | 4 | Sólida |
| lagoa | C dórico | 4/4 92 | 32 | 5M>1m (33) | 0 | 4,5 | Troca de acorde no meio do compasso: o balanço do mundo |
| lagoa:swampedge | C dórico | 4/4 92 | 34 | 2m>5m (33) | 0 | 4,5 | Sólida |
| lagoa:lilypads | D lídio | 3/4 110 | 21 | 7m>5M (29) | 4.6 | 4 | Violão que sobra raspa na melodia |
| lagoa:swamptide | Bb dórico | 4/4 90 | 29 | 4M>5m (44) | 0.7 | 4,5 | Sólida |
| lagoa:poisonmarsh | A frígio | 4/4 86 | 40 | 5M>1m (40) | 1.5 | 4,5 | O trítono 1 / b5M em O é a melhor ideia de veneno da trilha |
| lagoa:fisherman | F mixolídio | 4/4 92 | 29 | 5m>1M (33) | 0.4 | 4 | 5 menor parado 2 compassos no fim de R |
| lagoa:deeplagoon | G dórico | 4/4 78 | 38 | b6M>5m (25) | 1.6 | 4,5 | Sólida |
| lagoa:swampgun | D dórico | 4/4 110 | 35 | b6M>5M (40) | 0.4 | 4 | Sólida |
| lagoa:mangrove | Ab dórico | 4/4 98 | 32 | 2m>5m (33) | 0 | 4,5 | 3 seções fecham em 5 menor |
| lagoa:lizardvillage | B dórico | 4/4 103 | 38 | 5m>1m (40) | 1.2 | 4,5 | Sólida |
| lagoa:lizardking | A menor harm. | 4/4 109 | 38 | 5M>1m (40) | 1 | 4 | Sólida |
| lagoa:p_lagoa | F lídio | 3/4 80 | 28 | 5M>1M (40) | 2.7 | 4 | Sólida |
| lagoa:coop_2 | Db dórico | 4/4 97 | 28 | 2m>5m (33) | 0 | 4,5 | Sólida |
| lagoa:dungeon | D eólio | 4/4 103 | 33 | b7M>5M (40) | 0.4 | 4,5 | Sólida |
| teias | D menor harm. | 4/4 96 | 31 | 5M>1m (50) | 4.2 | 4 | Progressão repetida em outra seção; violão que sobra raspa na melodia |
| teias:cave | D menor harm. | 4/4 96 | 33 | 5M>1m (60) | 3.3 | 3,5 | Mesma frase de A em A2; 60% em 5M>1m |
| teias:nest | E menor harm. | 4/4 104 | 44 | 5M>1m (67) | 1.5 | 3,5 | 44% na tônica; Teto c8 b2 3 colcheias sobre 5M sem o acorde acompanhar |
| teias:webbridge | B menor harm. | 4/4 108 | 33 | b2M>5M (33) | 0.7 | 4 | Progressão repetida em outra seção |
| teias:key2 | Db menor harm. | 4/4 90 | 46 | 1M>5M (40) | 1 | 4 | 4M e 1M no harmônico: curiosidade |
| teias:darkcave | A frígio | 4/4 82 | 38 | b2M>b6M (25) | 2.5 | 4,5 | Frígio sem sensível: escuro de outro jeito |
| teias:cocoons | C menor harm. | 3/4 108 | 31 | 1m>1m (50) | 1.8 | 4 | Frase de 16 compassos e 3/4: respira |
| teias:webgun | E menor harm. | 4/4 115 | 40 | b2M>5M (57) | 0.5 | 3 | 63% dos começos de compasso em oitava paralela com o baixo |
| teias:princes | D menor harm. | 4/4 109 | 34 | b2M>5M (40) | 0 | 3,5 | 31% em oitava paralela; progressão repetida em outra seção |
| teias:eggs | G dórico | 4/4 86 | 39 | 5M>1m (75) | 2.9 | 3,5 | Ninho = Ninho2 |
| teias:queen | Bb menor harm. | 4/4 93 | 34 | 5M>5M (40) | 2 | 4 | Sólida |
| teias:p_teias | F menor harm. | 4/4 84 | 25 | 5M>1m (33) | 3.7 | 4 | Violão que sobra raspa na melodia |
| teias:dungeon | Eb menor harm. | 4/4 100 | 34 | 5M>1m (75) | 2.2 | 3,5 | Progressão repetida em outra seção |
| forja | A frígio dom. | 4/4 118 | 33 | b2M>1M (100) | 1.9 | 3 | Sempre a mesma cadência; progressão repetida em outra seção |
| forja:forgegate | A frígio dom. | 4/4 110 | 38 | b2M>1M (78) | 2.2 | 3,5 | Sempre a mesma cadência |
| forja:chase | C frígio dom. | 4/4 142 | 31 | b2M>1M (86) | 2.1 | 3,5 | F5 (sobe 1 2 b3M 4 5M 6M 7) é a melhor progressão do mundo |
| forja:key3 | G frígio dom. | 3/4 100 | 28 | b2M>1M (75) | 2.1 | 3,5 | K2 fecha 7>1, a única que foge; 3/4 |
| forja:lavatide | Gb frígio dom. | 4/4 110 | 27 | b2M>1M (100) | 2 | 3 | Sempre a mesma cadência; progressão repetida em outra seção |
| forja:geysers | B frígio dom. | 4/4 123 | 31 | b2M>1M (100) | 2 | 3 | Sempre a mesma cadência; progressão repetida em outra seção |
| forja:forgegun | Bb frígio dom. | 4/4 136 | 29 | b2M>1M (100) | 1 | 2,5 | Sempre a mesma cadência |
| forja:obsidian | F frígio dom. | 4/4 106 | 30 | b2M>1M (100) | 5.9 | 2 | Os 3 choques mais longos da trilha em O1; todas as cadências iguais |
| forja:anvil | A frígio dom. | 4/4 112 | 29 | b2M>1M (100) | 1.5 | 3 | Sempre a mesma cadência |
| forja:magma | Ab frígio dom. | 4/4 124 | 27 | b2M>1M (100) | 2.1 | 3 | Sempre a mesma cadência; progressão repetida em outra seção |
| forja:volcano | G frígio dom. | 4/4 114 | 34 | b2M>1M (100) | 2.8 | 2,5 | V1, V2 e V3 fecham iguais |
| forja:p_forja | Ab frígio dom. | 4/4 100 | 27 | b2M>1M (100) | 2.1 | 3 | Sempre a mesma cadência |
| forja:dungeon | Db frígio dom. | 4/4 120 | 31 | b2M>1M (100) | 0.5 | 3 | Sempre a mesma cadência |
| bosque | D lídio | 4/4 116 | 38 | 5M>1M (60) | 1.3 | 4,5 | 10 acordes distintos sem perder o tom |
| bosque:woods | D lídio | 4/4 113 | 31 | 2M>5M (50) | 1.1 | 5 | Sólida |
| bosque:key4 | C lídio | 4/4 102 | 30 | 2M>5M (50) | 3.4 | 4,5 | Violão que sobra raspa na melodia |
| bosque:mushrooms | E lídio | 3/4 139 | 30 | 5M>1M (43) | 1.2 | 5 | 3/4 a 139: outra dança |
| bosque:treetops | Eb lídio | 4/4 110 | 31 | 2M>5M (50) | 1.7 | 4 | Sólida |
| bosque:key5 | Db lídio | 3/4 107 | 25 | 5M>5M (33) | 2.4 | 4,5 | Sólida |
| bosque:logriver | B lídio | 4/4 133 | 23 | 5M>1M (50) | 0.3 | 4,5 | Sólida |
| bosque:acorngun | Eb lídio | 4/4 137 | 39 | b6M>5M (33) | 0.3 | 4,5 | Sólida |
| bosque:moss | C dórico #4 | 4/4 99 | 39 | 5M>1m (60) | 2.7 | 4 | Modo próprio (dórico #4): identidade rara |
| bosque:gnomevillage | C lídio | 3/4 122 | 35 | 5M>1M (50) | 1.4 | 4,5 | Sólida |
| bosque:gnomeking | B lídio | 4/4 109 | 29 | 5M>1M (50) | 0.3 | 4,5 | Q2 com 3M e b7M: surpresa boa |
| bosque:p_bosque | Bb lídio | 4/4 99 | 31 | b6M>5M (40) | 5.6 | 4 | Y2 c5 arranha |
| bosque:dungeon | Db lídio | 4/4 125 | 25 | 2M>5M (67) | 0 | 4 | 4 de 6 seções em 2M>5M |
| minas | C dórico | 4/4 104 | 35 | 5M>1m (67) | 0 | 3,5 | A e A2 terminam iguais (4/5M 1); ver achado 7 |
| minas:mineentry | C dórico | 4/4 104 | 36 | 5M>1m (63) | 0.2 | 3,5 | 26% em oitava paralela |
| minas:gun2 | D dórico | 4/4 123 | 34 | 4M>5M (63) | 0 | 3,5 | Sólida |
| minas:cavein | B dórico | 4/4 116 | 33 | 5M>1m (50) | 0.4 | 3,5 | Queda: a andaluza 2 vezes em 8 compassos; 36% em oitava paralela |
| minas:darkmine | A eólio | 4/4 88 | 33 | 5M>1m (50) | 1.7 | 4,5 | Sólida |
| minas:goldvein | Eb dórico | 4/4 96 | 27 | b7M>b3M (57) | 2.5 | 4,5 | Resolve no b3M (relativo maior): o ouro brilha |
| minas:dynamite | Db dórico | 4/4 110 | 35 | 5M>1m (57) | 0 | 3,5 | Sólida |
| minas:flooded | Bb dórico | 4/4 94 | 32 | 5M>1m (57) | 0.4 | 3,5 | 25% em oitava paralela |
| minas:bluefire | A frígio | 4/4 108 | 48 | b7m>1m (50) | 1.4 | 4 | Frígio com cadência 7>1 e sem 5M: único no mundo |
| minas:treasury | D dórico | 4/4 104 | 23 | 4M>5M (29) | 0 | 4,5 | 30% em oitava paralela |
| minas:goblinking | B dórico | 4/4 94 | 36 | 5M>1m (57) | 0 | 4 | Sólida |
| minas:p_minas | Bb dórico | 3/4 92 | 38 | b7M>1m (40) | 2.8 | 4 | Sólida |
| minas:coop_1 | Db dórico | 4/4 100 | 33 | 5M>1m (67) | 0.3 | 3,5 | Progressão repetida em outra seção |
| minas:coop_3 | D dórico | 4/4 112 | 34 | b7M>5M (29) | 0 | 4,5 | Volta é um espelho perfeito (1 7 b6M 3 3 b6M 7 1) |
| minas:dungeon | Bb dórico | 4/4 104 | 32 | b6M>5M (29) | 0 | 4,5 | Sólida |
| ceu | A dórico | 4/4 120 | 25 | 5M>1m (60) | 1.2 | 3,5 | Progressão repetida em outra seção |
| ceu:sky | A dórico | 4/4 113 | 23 | 4M>5m (33) | 1.4 | 4,5 | Sólida |
| ceu:emberclouds | B dórico | 4/4 130 | 25 | b6M>5M (33) | 0.3 | 4 | Progressão repetida em outra seção |
| ceu:winds | A dórico | 3/4 144 | 25 | 5M>1m (60) | 0.8 | 4 | 3/4 a 144 com seções de 16: voo de verdade |
| ceu:meteor | G dórico | 4/4 126 | 29 | 5M>5M (57) | 0.3 | 3,5 | O mesmo |
| ceu:embergun | B dórico | 4/4 140 | 25 | 5M>5M (50) | 0 | 3,5 | 5M parado 2 compassos no fim de G1 e G2 |
| ceu:firewinds | A frígio dom. | 4/4 132 | 40 | b2M>1M (100) | 1.1 | 3 | Traz o som da Forja, e a mesma cadência em todas as seções |
| ceu:cloudcastle | Bb dórico | 4/4 112 | 31 | 5M>1m (67) | 0.7 | 3,5 | Sólida |
| ceu:skykey | A lídio | 4/4 102 | 25 | 2M>5M (50) | 2 | 4 | Sólida |
| ceu:emberbees | C dórico | 4/4 136 | 25 | 5M>5M (67) | 0.6 | 3,5 | Z1 e Z2: o mesmo |
| ceu:p_fogo | Ab dórico | 4/4 102 | 20 | 5M>5M (40) | 3.4 | 3,5 | 5sus sem resolver em P1: bonito |
| ceu:dungeon | B dórico | 4/4 112 | 25 | b6M>5M (33) | 1.7 | 4,5 | Sólida |
| reino | A dórico | 4/4 116 | 27 | b6M>5M (67) | 0.8 | 3,5 | B, C, C2 e D acabam em b6M 5M |
| reino:wingsgate | G dórico | 4/4 116 | 31 | b6M>5M (50) | 0.3 | 3,5 | Progressão repetida em outra seção |
| reino:wingcastle | B dórico | 4/4 122 | 36 | 5M>1m (33) | 0.6 | 4,5 | Sólida |
| reino:wingkey | G dórico | 3/4 100 | 27 | 5M>1m (50) | 2.7 | 4 | Sólida |
| reino:wingwinds | Bb dórico | 4/4 119 | 27 | 4M>5m (33) | 0.8 | 4,5 | Progressão repetida em outra seção |
| reino:winggun | Ab dórico | 4/4 135 | 37 | b6M>5M (43) | 0 | 4 | Sólida |
| reino:wingguard | F dórico | 4/4 108 | 31 | b6M>5M (50) | 0.3 | 4 | Sólida |
| reino:p_asas | G mixolídio | 4/4 102 | 28 | 2m>5M (80) | 0.7 | 3,5 | N1 e N2 acabam em 2 5M |
| reino:dungeon | Gb dórico | 4/4 111 | 25 | b6M>5M (80) | 0.4 | 2,5 | X1 tem os 8 acordes de ceu:emberclouds N; 80% b6M>5M |
| centro | B menor harm. | 4/4 88 | 34 | 5M>1m (50) | 3.4 | 4 | Violão que sobra raspa na melodia |
| centro:stairs | C menor harm. | 4/4 106 | 28 | 5M>1m (60) | 0 | 3,5 | 29% em oitava paralela |
| centro:mausoleum | B menor harm. | 4/4 95 | 40 | 5M>1m (50) | 0.3 | 3,5 | U c1: b6 2 colcheias sobre 1m, no marcado |
| centro:doors | Db menor harm. | 3/4 101 | 30 | 5M>1M (40) | 3 | 4,5 | P2 acaba em 1M: porta que se abre |
| centro:library | D menor harm. | 4/4 81 | 30 | 5M>5M (40) | 5.8 | 3,5 | A nota longa raspa no acorde anterior em A, E e F |
| centro:dark | Bb menor harm. | 4/4 75 | 47 | 2o>5M (50) | 5.5 | 4 | A rarefação está certa; raspas no K são do violão que sobra |
| centro:finale | D menor harm. | 4/4 88 | 30 | 5M>1m (50) | 1.5 | 4,5 | Maior e menor no mesmo lugar (1M 5M #6m 4M): a redenção já aparece |
| boss | A frígio | 4/4 148 | 38 | b2M>1m (46) | 1.4 | 4 | Sólida |
| boss:volcano | G frígio | 4/4 141 | 42 | b2M>1m (62) | 1.4 | 3 | 1 1 2 1 e 2>1 em todas as partes; 32% em oitava paralela |
| boss:queen | B frígio | 4/4 148 | 35 | b2M>1m (31) | 0.2 | 4 | Sólida |
| boss:princes | D frígio | 4/4 157 | 42 | b2M>1m (62) | 0.8 | 3,5 | Sólida |
| boss:sharkking | A eólio | 4/4 149 | 35 | 4m>5M (46) | 0 | 4 | Sólida |
| boss:gnollking | C frígio | 4/4 154 | 39 | b7m>1m (38) | 0.5 | 4 | Sólida |
| boss:gnomeking | Bb menor harm. | 4/4 151 | 34 | 5M>1m (38) | 1 | 4 | Única com 5M de verdade; cai meio tom em relação à fase |
| boss:treasury | Db frígio dom. | 4/4 144 | 45 | b2M>1M (54) | 0.6 | 3 | Só 4 acordes em 2min40 |
| boss:goblinking | E frígio dom. | 4/4 152 | 41 | b2M>1M (38) | 0.1 | 3 | Só 4 acordes |
| boss:lizardking | Ab frígio | 4/4 145 | 42 | b2M>1m (54) | 0.5 | 3,5 | Cai meio tom em relação à fase |
| boss:coop_boss | Gb frígio | 4/4 142 | 39 | b2M>1m (54) | 0.8 | 3,5 | Sólida |
| flight | A dórico | 4/4 156 | 28 | 4M>5M (38) | 0.4 | 4 | Sólida |
| flight:flight | A eólio | 4/4 162 | 31 | 4m>5M (31) | 1.5 | 5 | Resolve em maior só no fim |
| flight:plane | Bb frígio dom. | 4/4 164 | 33 | b2M>1M (46) | 0.7 | 4 | Canto e investida repetem a andaluza; vitoria (b6M b7M 1M) paga a espera |
| flight:duskflight | A jônio | 4/4 148 | 23 | 5M>1M (22) | 1.1 | 5 | 4m, b6M b7M 1M: o auge emocional do jogo |
| flight:skyroute | C mixolídio | 4/4 156 | 33 | b7M>1M (56) | 0.8 | 4 | 38% em oitava paralela com o baixo |
| flight:stormflight | B eólio | 4/4 165 | 32 | 5M>1m (44) | 0 | 4,5 | 27% em oitava paralela |
| final | D menor harm. | 4/4 144 | 30 | 5M>5M (33) | 0.6 | 5 | Da andaluza ao 1M 5M #6m 4M: conta a história só com acordes |
| memory | C jônio | 4/4 76 | 26 | 5M>1M (50) | 1.4 | 5 | 4m no fim (4m/5, 4m 1) |
| story | B eólio | 4/4 80 | 20 | 5M>1m (33) | 3.4 | 4,5 | 5M/1, 5M para 6: cadência de engano, a única da trilha de história |
| versus | A frígio dom. | 4/4 144 | 38 | b2M>1M (83) | 0.7 | 2,5 | 6 de 7 seções em b2M>1M, 1 1 2 1 4 b3M 2 1 em A e A2; 36% das trocas são 1<>b2 |

## Já está ótimo: não tocar

- **Menu**: aprovado pelo dono.
- **`final`**: da andaluza (FU) ao `1M 5M #6m 4M` (TR). A história contada só com acordes. `centro:finale/H` já anuncia essa virada.
- **`memory`** e **`flight:duskflight`**: o `4m` no fim e o `b6M b7M 1`.
- **`flight:flight`** e **`flight:plane`**: a vitória em maior só chega no fim (`aurora`, `vitoria`).
- **`bosque`**: o mundo mais rico, com 8 a 10 acordes por fase quase sempre. Destaque para `woods`, `mushrooms`, `gnomeking/Q2` e o modo próprio de `moss`.
- **`pradaria`**: mixolídio com sombra de `b3M` e `b6M`. Destaque para `p_pradaria/Z` e `boneyard`.
- **`lagoa`**: a troca de acorde no meio do compasso em A e A2, e o trítono de `poisonmarsh/O`.
- **`mare:hightide/Enche`**: a maré que sobe grau a grau.
- **`minas:goldvein`**, **`bluefire`** e **`coop_3/Volta`**.
- **`forja:chase/F5`**: a subida sem saída. É o modelo para o resto do mundo.
- **`ceu:winds`** (3/4 a 144, seções de 16) e **`teias:cocoons`**.
- **`story/O`**: a cadência de engano `5M` para `6`.
