# Achados de arranjo e dramaturgia, rodada 1

Agente `mus-val-arranjo`. Não ouvi nada. Partituras de antes da rodada 1. Cada número leva a origem:
- **[A-velho]**: áudio gravado com o tocador ANTERIOR ao commit c25aedd. Vale para tudo na tabela, menos seis chefes. Serve para
  comparar seções da mesma música; não compare com gravações novas.
- **[A-novo]**: áudio com o tocador atual (`gravar.cjs`), sem a camada tensa: só `queen`, `princes`, `sharkking`, `gnollking`, `gnomeking` e `treasury`. A mesma
  seção repetida variou até 2,2 dB dentro da gravação: diferença menor que isso, em seção isolada, não conta.
- **[N]**: conta sobre as notas (força, duração), sem áudio. **[C]**: lido no código. **[S]**: suposição.

Sem áudio: `volcano`, `goblinking`, `lizardking`, `coop_boss`, `memory`, `story`, `versus` e a base `flight`.

## Resumo
1. **A fanfarra de entrada de todo chefe é muda**, e a luta começa no meio do tema. É do motor.
2. **Os três voos sem chefe duram 34 s**: boa parte do que está escrito nunca toca, e o triunfo é cortado no meio.
3. **Muita fase acaba antes do refrão**: em 17 das 63 fases de correr (duas de propósito), a parte forte chega depois do fim provável da fase.
4. **A etapa 1 dos chefes não sobe** no tocador novo: 0 dB sobre a etapa 0.

## Achados, do mais grave ao menos

### 1. Chefes e final: a entrada é muda e a luta começa no meio da frase (motor: coordenador)
- **Onde:** os dez `boss:*` (seção I) e `final` (IN). Não vale para os voos.
- **Evidência [C]:** a música do chefe começa junto com `boss.intro()`, que chama `freeze(true)`. Isso liga `cutscene`, e a cena passa para
  `calm`: só o arpejo baixinho. A apresentação leva 3 s ou mais; a seção I dura uns 3 s, então passa inteira calada. No final, IN dura
  6,7 s e ainda há a fala do Xamã, de 5 s ou mais: o começo de HX também se perde.
- **Por que incomoda:** o rei cai do teto, ruge, a câmera treme, e a música está no volume da conversa. Quando a luta abre, a melodia já
  vai pela metade.
- **Proposta, em `music.ts`:** (a) compasso de introdução toca cheio mesmo em `calm`, em `boss` e `final`; (b) ao sair de `calm`
  nessas duas, no compasso seguinte, voltar ao começo da etapa (`barIdx = intro.length`). A luta abre sempre no c1 do tema.
- **Compositores:** não alonguem I nem IN. Dois compassos bastam, e o último deve pedir o tema (dominante ou b2).

### 2. Voos sem chefe: a partitura é duas vezes maior que o voo
- **Onde:** `skyroute`, `stormflight`, `duskflight`.
- **Evidência [C]:** a tela anda 150 px/s por 5120 px: 34 s. As etapas mudam em 18%, 40% e 66%, no par de compassos seguinte. Simulado no
  andamento da fase, sem contar o deslize vindo do mapa:

| Voo | Toca de fato (compassos) | Nunca toca |
|---|---|---|
| `skyroute` | I 2, D1 2, A 6, S 6, T 4, V 3 | D2, B, A2, a volta de S; V c4-8 |
| `stormflight` | I 2, Z1 4, A 4, C 6, T 4, V 4 | Z2, B, A2, a volta de C; V c5-8 |
| `duskflight` | raio 2, asas 2, dourado 6, horizonte 4, eclipse 4, hino 4 | ascende, saudade, ouro, adeus; hino c5-8 |

- **Por que incomoda:** aqui está parte do "anticlimático" que o dono sentiu: o hino entra faltando 5 a 6 s e não chega ao fim.
- **Proposta:** escrever para o tempo que existe.
  - `intro: []`: a decolagem ganha os 4 compassos dela.
  - Etapas 1 e 2: seções em pares de 2 compassos que possam acabar em qualquer par; o melhor vem nos c1-4, não nos c5-8.
  - Etapa 3: T ou eclipse com **2** compassos (guardar os c3-4), e V ou hino com **4**, acabando em nota longa no 1. Total 6, que cabe.
  - Salvar o que se perde: a cauda de `adeus` (c7-8) como fim dos 4 compassos do hino; `saudade` c1-2 como c5-6 de `dourado`.

### 3. Voos com chefe: seção que não se ouve, e o chefe não passa do auge
- **Onde:** `plane` e `flight`.
- **Evidência [C]:** `plane` rola 34 s e toca faisca 4, duelo 8, incendio 8; `subida` e `canto` ficam de fora. `flight` rola 43 s:
  noite1 4, cavalga 8, lua **2**, gloria 8, constelacao 5 ou mais; `noite2` fica de fora.
- **Evidência [A-velho]**, dB sobre a introdução: `plane` labareda 7,0, diabrete 6,2, vitoria 7,2, investida 6,1. `flight` constelacao 12,8,
  rei 12,7, duelo 12,7, aurora 13,1. Nos sem chefe é igual: `stormflight` C 8,3 e T 7,3; `skyroute` S 10,1 e V 10,4.
- **Por que incomoda:** tudo chega ao teto antes do chefe. Ele entra, e a música fica igual ou recua.
- **Proposta:** descer a etapa 2, não subir a 3. Auge com `dyn` [0.7, 0.85], `galope` ou `sincopa` e uma ocarina só. A 2ª ocarina,
  o `rasgueado` contínuo e o golpe cheio ficam para o chefe. `canto` merece ser ouvido: em `plane`, etapa 1 = duelo c1-4 e canto c1-4.
- **Cuidado com o plano** (triunfo só na etapa 5): a etapa 4 não pode ser mais fraca que a 3. `incendio` (5,6) depois de `diabrete` (6,2)
  desce; se usar, aumente o golpe e a 2ª voz. Com `gloria` (12,1) depois de `rei` (12,7), igual.
- Os voos nunca recebem a camada tensa [C]: a força do chefe tem de estar escrita na partitura.

### 4. Chefes: a etapa 1 não sobe
- **Onde:** os dez; medidos seis.
- **Evidência [A-novo]**, média da etapa em dB:

| Chefe | Etapa 0 | Etapa 1 | Etapa 2 |
|---|---|---|---|
| `queen` | -32,0 | -31,8 | -29,8 |
| `princes` | -31,6 | -31,8 | -29,9 |
| `sharkking` | -31,8 | -31,8 | -29,6 |
| `gnollking` | -32,0 | -32,2 | -30,2 |
| `gnomeking` | -32,2 | -32,2 | -30,1 |
| `treasury` | -31,8 | -32,1 | -29,8 |

- No papel a etapa 1 sobe 1,3 a 2,1 dB [N], e o tema comum subia quase 3 dB no tocador velho. Suponho que o tocador novo, ao abafar a corda
  repetida, tira corpo do `galope`, que é 50 a 100% da etapa 1. Em `princes`, a etapa 1 é `galope` em todos os compassos.
- **Por que incomoda:** tirar um terço da vida do rei não muda nada no ouvido.
- **Proposta:** um degrau de 1,5 dB ou mais por etapa, medido com `--tenso`. Para isso:
  - Etapa 0 mais baixa e vazia: `dyn` 0.45 a 0.6, golpe só no 1 (`X.......`), uma ocarina, um compasso de respiro por frase.
  - Etapa 1: trocar metade do `galope` por `sincopa` ou `marcha` com golpe cheio; a 2ª ocarina entra só na segunda metade.
  - Etapa 2: fica como está. Somar o baixo de pedal, não volume.
- Concordo com `ref-arranjo` 10 (um recurso novo por etapa): a medida mostra que trocar a levada não basta.

### 5. Fases de correr: o refrão vem depois do fim
- **Evidência [C]:** as fases têm 5 telas, e o próprio jogo usa 8 s por tela (13 com portão) como meta de tempo nas provas: uns 40 s. Quem
  cai muito leva mais; quem corre, menos. A parte forte (até 0,1 do maior `dyn`) começa depois de 52 s em 17 de 63 fases (fora chefes,
  quebra-cabeças, sonhos e Santuário). Piores: `minas:darkmine` 98 s, `pradaria:windmill` 98, `lagoa:swampedge` 94, `bosque:woods` 93,
  `ceu:emberclouds` 78, `mare:shore` 76, a primeira fase do jogo.
- Em 23 das 63, os primeiros 2 a 10 s são a introdução do mundo, igual em todas: até um quarto da fase.
- **Por que incomoda:** muita gente passa pelo mundo inteiro ouvindo só Introdução, A e a primeira seção própria. O clímax foi
  escrito e não é ouvido.
- **Proposta:** só mudar a ordem, com as mesmas seções. Formas prontas no fim deste arquivo, por compositor. Regra: a parte forte começa
  antes de 45 s. Em fase de ação ou fuga, `intro: []`.
- **Sobre o plano, item 2** (`leadAlt`): a volta ímpar só começa aos 80 a 125 s. Ela rende em quebra-cabeças, vila, mapa e na luta longa; nas
  fases de correr, a forma vem primeiro.

### 6. A camada tensa apaga os respiros (motor: coordenador)
- **Onde:** `final` VO e CO, `cerco` dos chefes, `forja:chase` F3.
- **Evidência [C, N]:** o rasgueado tenso tem força fixa: ignora o `dyn`. Ele soma 3,4 dB em CO (`dyn` 0.42, "o único respiro da luta") e 2,0 a
  2,2 em TR. O respiro sobe mais que o auge, com ataque em 1, 4 e 7 de todo compasso, sobre a frase larga de Ossian.
- **Por que incomoda:** o lugar escrito para respirar vira o mesmo martelo.
- **Proposta, em `score.ts`:** a força do rasgueado e do golpe tensos passa pelo mesmo `v()` das outras notas, e abaixo de `dyn` 0.5 sobra
  só o ataque do tempo 1. Concordo com `ref-arranjo` D; falta isto nele.

### 7. A camada calma é igual no jogo todo e some do lado do chefe (motor: coordenador)
- **Evidência [C, N]:** quatro notas subindo, força 32 a 38, sem ocarina e sem ligação com `dyn`. Fica 18 a 23 dB abaixo da etapa tocada com a
  camada tensa, e 12 dB abaixo da vila, que já é a fase mais calma.
- **Por que incomoda:** a conversa esvazia de uma vez e toda cena soa com o mesmo arpejo. Em celular deve quase sumir [S].
- **Proposta:** força 48 a 50 (uns 4 dB a mais), a 2ª nota só nos compassos pares, e a ocarina tocando baixinho (força 40) apenas notas de 3
  colcheias ou mais. Assim o motivo do mundo fica no ar enquanto se fala.

### 8. Trono do Xamã: a memória inteira entra tarde
- **Onde:** `centro:finale`, H aos 22 s e T aos 65 s.
- **Evidência [C]:** a fase tem 2 telas, e a arena já é a segunda: depois de uns 10 a 16 s a faixa muda para `final`. H, a memória em maior, e T, o Hex, quase
  nunca tocam dentro da fase.
- **Por que incomoda:** é a volta inteira do tema da memória, o pagamento da história.
- **Proposta:** forma `H A T B`. As notas não mudam, então respeita o "não mexer" do plano.

### 9. A seção mais baixa é baixa demais para abrir fase
- **Evidência [A-velho]:** em `minas:bluefire`, Frio fica 18 dB abaixo de Persegue e **abre** a fase. Em `lagoa:p_lagoa`, L abre a 12 dB do auge; em
  `mare:hightide`, Baixa abre a 15 dB de D.
- **Por que incomoda:** com os efeitos por cima, os primeiros segundos devem parecer sem música [S]. No meio da forma, esse contraste é ótimo.
- **Proposta:** em `bluefire`, abrir por Azul (`intro: []`) e deixar Frio antes do último Persegue. Em `hightide`, Baixa com `dyn` [0.3, 0.15]: a maré já
  cheia que esvazia. `p_lagoa` é sonho: L com `dyn` 0.22.

### 10. Fuga e disparada sem contraste de levada
- **Onde:** `forja:chase` (64% `galope`, três seções seguidas), `pradaria:stampede` (73%), `lagoa:swampgun` (70%), `bosque:logriver` (67%).
- **Evidência [C]:** em `chase` a onda de lava tem três tempos: corre 4,2 s, cresce 1,5 s parada, dispara 1,6 s. A música só corre.
- **Por que incomoda:** sem freio não há arranque; aos 30 s o galope vira fundo.
- **Proposta:** em `chase`, F3 vira a "onda crescendo": `pedal` parado, `dyn` [0.4, 0.95], golpe só nos 2 últimos compassos, e F4 explode em
  seguida. Em `stampede`, um compasso de silêncio do violão (`respiro`) antes de cada E1. Não tente casar com o relógio da
  onda: ele depende de quando o jogador cai.

### 11. Chefes: o mesmo desenho de energia em dez lutas
- **Evidência [N]:** em todos, `dyn` 0.68 a 0.76, depois 0.84 (0.9 em uma seção de `queen`), depois 1, com `cerco` 0.78 na terceira posição.
- **Por que incomoda:** a diferença entre os reis fica só na melodia.
- **Proposta:** três desenhos. **Peso** (`volcano`, `coop_boss`, `lizardking`): etapa 0 quase sem dedos, muito silêncio entre golpes. **Maré**
  (`sharkking`, `queen`): cada seção com `dyn` em rampa. **Disparada** (`princes`, `gnollking`): etapa 0 curta, sem seção só de violão.
  `gnomeking`, `treasury` e `goblinking`: dança, com o 4º compasso de cada frase só no tampo e na ocarina.

### 12. Levada única em fase de pensar
- **Onde:** `bosque:key4` (67% `arpejo`, quatro seções seguidas), `pradaria:farm` (67% `valsa`, quatro), `minas:coop_1` (67% `alternado`).
- **Por que incomoda:** são fases em que se fica parado; o dedilhado igual é o que cansa primeiro, antes da melodia.
- **Proposta:** em cada uma, uma seção em que o violão canta (`gui`) e a ocarina só responde. Em `key4`, K2, que já é `respiro`.

### 13. Fim de frase sempre igual no violão (motor e compositores)
- **Evidência [C]:** em `arpejo`, `lento`, `valsa` e `campanella`, todo 4º compasso com um acorde só faz o mesmo gesto: acorde aberto e três notas descendo.
- **Proposta:** é o lugar exato do `gui` do plano, item 4. Comecem por ele; não precisa de mudança no motor.

### 14. Santuário: a casa escura é a mais quieta, mas A chega cheio
- **Onde:** `centro:dark`: N `dyn` 0.12, A 0.5, 6 dB acima [A-velho]; K, a das três velas acesas, tem 0.4, abaixo de A.
- **Por que incomoda:** a luz devia ser o ponto mais quente, e é o tema comum que aquece.
- **Proposta:** nesta fase, baixar A para `dyn` 0.25 (cópia da seção, com as mesmas notas) e levar K a [0.3, 0.55]. `melodia.md` manda não tocar nas notas: só muda a força.

### 15. Versus: o respiro está no lugar certo, o auge não prepara a volta
- **Onde:** `versus` A2 -> A.
- **Evidência:** A2 tem `dyn` 1 e a volta recomeça em A com 0.7, com a mesma melodia nos c1-4. Parece um passo atrás, a cada 80 s.
- **Proposta:** A2 c7-8 com `dyn` caindo para 0.6 e palmas sozinhas no c8, ou `leadAlt` em A com entrada no contratempo.

## Por compositor

Formas novas: mesmas seções, outra ordem. Entre parênteses, quando começa a parte forte: antes -> depois.

**mus-comp-comeco**
- `mare:shore`: `A Chamado D B A2 Chamado2 D` (76 -> 35 s). `mare:reef`: `Coral Brasa D A Coral Brasa2 B` (54 -> 27).
- `mare:floodgates`: `Alavanca A Farol A2 C Alavanca B Farol` (103 -> 44). `pradaria:windmill`: `W A A2 W2 B W` (98 -> 44).
- `pradaria:road`: `R U A B A2 V A2` (U de 80 -> 27). `lagoa:mangrove`: `R K C A R T` (59 -> 39). `lagoa:swampedge`: `M C A B M2 A2` (94 -> 31).
- Também: 9 (`hightide`, `p_lagoa`), 10 (`stampede`, `swampgun`), 12 (`farm`).

**mus-comp-meio**
- `teias:cave`: `A Gota A2 B C` (70 -> 50; com `intro: []`, 40). `bosque:woods`: `W A A2 C W B` (93 -> 42).
- `minas:flooded`, se não virar outra música em 3/4: `Onda Cheia A B Onda A2 Cheia` (Cheia de 41 -> 20).
- `minas:darkmine` e `teias:darkcave`: **não mudar**. O auge tardio é a luz se acendendo.
- Também: 9 (`bluefire`), 10 (`logriver`), 12 (`key4`, `coop_1`).

**mus-comp-fim**
- `ceu:sky`: `S A C B S D` (72 -> 38). `ceu:emberclouds`: `N A C B N N2` (78 -> 33). `ceu:winds`: `V V2 V3 Vb V4` (60 -> 40).
- `ceu:meteor`: `M2 M C A M2 M D` (65 -> 34). `ceu:emberbees`: `Z1 A C B Z1 Z2` (74 -> 32). `forja:geysers`: `E1 E2 E3 A D E1 E2 B` (70 -> 39).
- `forja:chase`: `F1 F2 F3 F4 A2 F5 F4` (F4 de 81 -> 41), com o achado 10. `reino:wingsgate`: `P S C A B A2` (C de 83 -> 33).
- `reino:wingwinds`: `V1 V2 C A V1 B` (C de 81 -> 32). Também: 8 (`centro:finale`) e 14 (`centro:dark`).

**mus-comp-acao**: 2, 3, 4, 11 e 15, nesta ordem. Meçam o chefe com `--tenso`; os voos sem a opção.

**Coordenador (motor)**: 1, 6 e 7. O 1 é o de maior efeito por linha de código.

## Nota por tema e fase

5 ótimo, 4 bom, 3 pede retoque, 2 pede mudança. A nota sai de uma regra (parte forte tarde, levada única, pouca variação de força,
abertura igual à do mundo) e ajustei à mão onde a dramaturgia da fase explica o número. É juízo, não medida. "Variação" é a diferença entre a seção mais
forte e a mais fraca; "parte forte" é quando ela começa. Nos chefes e voos, ver os achados.

| Tema:fase | Comp. e bpm | Levada principal | Variação | Parte forte | Nota | Observação |
|---|---|---|---|---|---|---|
| menu | 3/4, 112 | - | - | - | aprovada | Não avaliada |
| world | 3/4, 100 | arpejo 50% | 8 dB | - | 4,5 | Curva suave, boa para mapa |
| mare | 3/4, 104 | arpejo 33% | 14 dB | - | 4,5 | Sólida |
| mare:shore | 3/4, 104 | arpejo 29% | 14 dB | 76 s | 3,5 | Parte forte tarde (5) |
| mare:crabs | 3/4, 118 | sincopa 57% | 6 dB | 24 s | 4,5 | Sólida |
| mare:hightide | 3/4, 101 | lento 25% | 15 dB | 29 s | 4,5 | A força é a maré; abertura baixa demais (9) |
| mare:wreck | 3/4, 108 | arpejo 36% | 10 dB | 13 s | 4,5 | Lamento e tábuas: contraste cedo |
| mare:deck | 3/4, 116 | rasgueado 29% | 8 dB | 12 s | 4,5 | Sólida |
| mare:undersea | 4/4, 88 | campanella 40% | 7 dB | 22 s | 4,5 | Espaço e bolhas |
| mare:floodgates | 3/4, 98 | valsa 38% | 6 dB | 103 s | 3,5 | Parte forte tarde (5) |
| mare:masts | 3/4, 112 | campanella 38% | 12 dB | 39 s | 4,5 | Sólida |
| mare:reef | 3/4, 106 | campanella 29% | 11 dB | 54 s | 3,5 | Parte forte tarde (5) |
| mare:sharkking | 4/4, 120 | galope 29% | 14 dB | 48 s | 5 | Encalhe e Arpão contam a arena |
| mare:p_mare | 3/4, 92 | lento 43% | 4 dB | 16 s | 4,5 | Sólida |
| mare:coop_boss | 3/4, 98 | marcha 29% | 10 dB | - | 4,5 | Sólida |
| mare:dungeon | 3/4, 114 | rasgueado 33% | 12 dB | - | 4,5 | Sólida |
| pradaria | 4/4, 108 | alternado 33% | 10 dB | - | 4,5 | Sólida |
| pradaria:road | 4/4, 108 | alternado 46% | 11 dB | 44 s | 4 | Parte forte no limite (5) |
| pradaria:key1 | 4/4, 99 | arpejo 41% | 6 dB | 10 s | 4,5 | Sólida |
| pradaria:stampede | 4/4, 127 | galope 73% | 6 dB | 23 s | 3,5 | Galope demais (10) |
| pradaria:gun1 | 4/4, 124 | galope 50% | 4 dB | 0 s | 3,5 | Quase sem respiro |
| pradaria:boneyard | 4/4, 97 | arpejo 33% | 11 dB | 30 s | 4,5 | Sólida |
| pradaria:farm | 3/4, 97 | valsa 67% | 4 dB | 0 s | 3,5 | Uma valsa só (12) |
| pradaria:tallgrass | 4/4, 94 | respiro 33% | 11 dB | 20 s | 5 | Susto no lugar certo |
| pradaria:caravan | 4/4, 124 | rasgueado 33% | 7 dB | 15 s | 4,5 | Sólida |
| pradaria:windmill | 4/4, 108 | campanella 33% | 10 dB | 98 s | 3,5 | Parte forte tarde (5) |
| pradaria:gnollking | 4/4, 127 | rasgueado 50% | 3 dB | 0 s | 3,5 | Tudo forte: 3 dB de variação, sem respiro |
| pradaria:p_vila | 4/4, 94 | arpejo 33% | 4 dB | 20 s | 4,5 | Sólida |
| pradaria:p_pradaria | 4/4, 97 | tremolo 36% | 10 dB | 49 s | 4,5 | Sólida |
| pradaria:vila | 4/4, 94 | arpejo 33% | 2 dB | - | 5 | Sossego |
| pradaria:emporio | 4/4, 100 | arpejo 60% | 3 dB | - | 4,5 | Sossego |
| pradaria:dungeon | 4/4, 112 | pedal 29% | 8 dB | - | 4,5 | Sólida |
| lagoa | 4/4, 92 | sincopa 42% | 10 dB | - | 4,5 | Sólida |
| lagoa:swampedge | 4/4, 92 | sincopa 50% | 7 dB | 94 s | 3,5 | Parte forte tarde (5) |
| lagoa:lilypads | 3/4, 110 | valsa 43% | 8 dB | 13 s | 4,5 | Sólida |
| lagoa:swamptide | 4/4, 90 | arpejo 20% | 10 dB | 21 s | 5 | Cheia bem contada |
| lagoa:poisonmarsh | 4/4, 86 | sincopa 20% | 9 dB | 22 s | 4,5 | Sólida |
| lagoa:fisherman | 4/4, 92 | alternado 33% | 9 dB | 0 s | 4,5 | Sólida |
| lagoa:deeplagoon | 4/4, 78 | campanella 50% | 6 dB | 25 s | 4,5 | Fundo de lagoa |
| lagoa:swampgun | 4/4, 110 | galope 70% | 7 dB | 26 s | 4 | Galope demais (10) |
| lagoa:mangrove | 4/4, 98 | alternado 33% | 4 dB | 59 s | 3,5 | Parte forte tarde (5) |
| lagoa:lizardvillage | 4/4, 103 | marcha 40% | 5 dB | 19 s | 4,5 | Sólida |
| lagoa:lizardking | 4/4, 109 | galope 45% | 6 dB | 44 s | 4,5 | Sólida |
| lagoa:p_lagoa | 3/4, 80 | campanella 44% | 12 dB | 45 s | 4 | L baixa demais (9) |
| lagoa:coop_2 | 4/4, 97 | sincopa 50% | 10 dB | - | 4,5 | Sólida |
| lagoa:dungeon | 4/4, 103 | sincopa 40% | 7 dB | - | 4,5 | Sólida |
| teias | 4/4, 96 | campanella 50% | 12 dB | - | 4,5 | Sólida |
| teias:cave | 4/4, 96 | campanella 40% | 12 dB | 70 s | 3,5 | Parte forte tarde (5) |
| teias:nest | 4/4, 104 | alternado 42% | 12 dB | 46 s | 4 | Parte forte no limite (5) |
| teias:webbridge | 4/4, 108 | galope 50% | 14 dB | 44 s | 4 | Parte forte no limite (5) |
| teias:key2 | 4/4, 90 | arpejo 50% | 8 dB | 11 s | 4,5 | Sólida |
| teias:darkcave | 4/4, 82 | respiro 50% | 12 dB | 59 s | 5 | Do breu à luz: não tocar |
| teias:cocoons | 3/4, 108 | valsa 50% | 9 dB | 27 s | 4,5 | Sólida |
| teias:webgun | 4/4, 115 | galope 46% | 8 dB | 42 s | 4 | Parte forte no limite (5) |
| teias:princes | 4/4, 109 | galope 40% | 12 dB | 79 s | 4,5 | Sólida |
| teias:eggs | 4/4, 86 | arpejo 38% | 3 dB | 0 s | 4 | Pouca variação |
| teias:queen | 4/4, 93 | rasgueado 30% | 15 dB | 72 s | 4,5 | Sólida |
| teias:p_teias | 4/4, 84 | campanella 50% | 8 dB | 23 s | 4,5 | Sólida |
| teias:dungeon | 4/4, 100 | campanella 25% | 11 dB | - | 4,5 | Sólida |
| forja | 4/4, 118 | rasgueado 50% | 16 dB | - | 4,5 | Sólida |
| forja:forgegate | 4/4, 110 | marcha 36% | 10 dB | 52 s | 4 | Parte forte no limite (5) |
| forja:chase | 4/4, 142 | galope 64% | 5 dB | 0 s | 3 | Só corre, não freia (10); forma (5) |
| forja:key3 | 3/4, 100 | arpejo 38% | 6 dB | 0 s | 4,5 | Sólida |
| forja:lavatide | 4/4, 110 | sincopa 36% | 10 dB | 26 s | 4,5 | Sólida |
| forja:geysers | 4/4, 123 | campanella 31% | 15 dB | 70 s | 3,5 | Parte forte tarde (5) |
| forja:forgegun | 4/4, 136 | rasgueado 43% | 5 dB | 49 s | 4 | Parte forte no limite (5) |
| forja:obsidian | 4/4, 106 | lento 29% | 11 dB | 36 s | 4,5 | Cresce em três degraus |
| forja:anvil | 4/4, 112 | marcha 43% | 7 dB | 0 s | 4,5 | Sólida |
| forja:magma | 4/4, 124 | pedal 29% | 14 dB | 62 s | 4,5 | Sólida |
| forja:volcano | 4/4, 114 | rasgueado 50% | 11 dB | 25 s | 4,5 | Sólida |
| forja:p_forja | 4/4, 100 | respiro 33% | 11 dB | 38 s | 4,5 | Sólida |
| forja:dungeon | 4/4, 120 | sincopa 42% | 9 dB | - | 4,5 | Sólida |
| bosque | 4/4, 116 | alternado 20% | 12 dB | - | 4,5 | Sólida |
| bosque:woods | 4/4, 113 | alternado 50% | 10 dB | 93 s | 3,5 | Parte forte tarde (5) |
| bosque:key4 | 4/4, 102 | arpejo 67% | 5 dB | 0 s | 3,5 | Um dedilhado só (12) |
| bosque:mushrooms | 3/4, 139 | valsa 50% | 10 dB | 52 s | 4 | Parte forte no limite (5) |
| bosque:treetops | 4/4, 110 | campanella 50% | 6 dB | 17 s | 4,5 | Sólida |
| bosque:key5 | 3/4, 107 | arpejo 55% | 6 dB | 0 s | 4 | 3 seções seguidas na mesma levada |
| bosque:logriver | 4/4, 133 | galope 67% | 9 dB | 36 s | 3,5 | Galope demais (10) |
| bosque:acorngun | 4/4, 137 | pedal 33% | 10 dB | 7 s | 4,5 | Sólida |
| bosque:moss | 4/4, 99 | lento 44% | 12 dB | 39 s | 4,5 | Sólida |
| bosque:gnomevillage | 3/4, 122 | valsa 33% | 13 dB | 12 s | 4,5 | Sólida |
| bosque:gnomeking | 4/4, 109 | marcha 42% | 10 dB | 44 s | 4,5 | Sólida |
| bosque:p_bosque | 4/4, 99 | campanella 40% | 5 dB | 39 s | 4,5 | Sólida |
| bosque:dungeon | 4/4, 125 | sincopa 33% | 10 dB | - | 4,5 | Sólida |
| minas | 4/4, 104 | marcha 33% | 8 dB | - | 4,5 | Sólida |
| minas:mineentry | 4/4, 104 | marcha 25% | 9 dB | 37 s | 4,5 | Sólida |
| minas:gun2 | 4/4, 123 | galope 50% | 10 dB | 39 s | 4,5 | Sólida |
| minas:cavein | 4/4, 116 | galope 40% | 11 dB | 41 s | 4 | Parte forte no limite (5) |
| minas:darkmine | 4/4, 88 | respiro 36% | 8 dB | 98 s | 5 | Auge tardio é a mecânica |
| minas:goldvein | 4/4, 96 | alternado 46% | 8 dB | 30 s | 4,5 | Sólida |
| minas:dynamite | 4/4, 110 | sincopa 29% | 8 dB | 26 s | 4,5 | Sólida |
| minas:flooded | 4/4, 94 | arpejo 29% | 7 dB | 41 s | 4 | Parte forte no limite (5) |
| minas:bluefire | 4/4, 108 | tremolo 36% | 18 dB | 27 s | 3,5 | Abre quase muda (9) |
| minas:treasury | 4/4, 104 | campanella 29% | 9 dB | 65 s | 4,5 | Sólida |
| minas:goblinking | 4/4, 94 | rasgueado 43% | 10 dB | 10 s | 4,5 | Sólida |
| minas:p_minas | 3/4, 92 | arpejo 40% | 6 dB | 16 s | 4,5 | Sólida |
| minas:coop_1 | 4/4, 100 | alternado 67% | 7 dB | - | 3,5 | Uma levada só (12) |
| minas:coop_3 | 4/4, 112 | campanella 29% | 10 dB | - | 4,5 | Sólida |
| minas:dungeon | 4/4, 104 | pedal 43% | 8 dB | - | 4,5 | Sólida |
| ceu | 4/4, 120 | campanella 40% | 14 dB | - | 4,5 | Sólida |
| ceu:sky | 4/4, 113 | lento 33% | 14 dB | 72 s | 3,5 | Parte forte tarde (5) |
| ceu:emberclouds | 4/4, 130 | sincopa 33% | 13 dB | 78 s | 3,5 | Parte forte tarde (5) |
| ceu:winds | 3/4, 144 | valsa 33% | 12 dB | 60 s | 3,5 | Parte forte tarde (5) |
| ceu:meteor | 4/4, 126 | pedal 36% | 13 dB | 65 s | 3,5 | Parte forte tarde (5) |
| ceu:embergun | 4/4, 140 | galope 50% | 13 dB | 3 s | 4,5 | Sólida |
| ceu:firewinds | 4/4, 132 | rasgueado 20% | 10 dB | 44 s | 4 | Parte forte no limite (5) |
| ceu:cloudcastle | 4/4, 112 | marcha 42% | 15 dB | 56 s | 4,5 | Sólida |
| ceu:skykey | 4/4, 102 | arpejo 50% | 8 dB | 0 s | 4,5 | Sólida |
| ceu:emberbees | 4/4, 136 | tremolo 50% | 11 dB | 74 s | 3,5 | Parte forte tarde (5) |
| ceu:p_fogo | 4/4, 102 | campanella 40% | 10 dB | 61 s | 4,5 | Sólida |
| ceu:dungeon | 4/4, 112 | sincopa 33% | 8 dB | - | 4,5 | Sólida |
| reino | 4/4, 116 | galope 25% | 12 dB | - | 4,5 | Sólida |
| reino:wingsgate | 4/4, 116 | sincopa 29% | 7 dB | 33 s | 4,5 | Sólida |
| reino:wingcastle | 4/4, 122 | pedal 33% | 11 dB | 16 s | 4,5 | Sólida |
| reino:wingkey | 3/4, 100 | valsa 33% | 5 dB | 0 s | 4,5 | Sólida |
| reino:wingwinds | 4/4, 119 | campanella 50% | 8 dB | 32 s | 4,5 | Sólida |
| reino:winggun | 4/4, 135 | galope 62% | 9 dB | 64 s | 3,5 | Parte forte tarde (5) |
| reino:wingguard | 4/4, 108 | pedal 33% | 10 dB | 36 s | 4,5 | Sólida |
| reino:p_asas | 4/4, 102 | lento 40% | 5 dB | 19 s | 4,5 | Sólida |
| reino:dungeon | 4/4, 111 | sincopa 40% | 11 dB | - | 4,5 | Sólida |
| centro | 4/4, 88 | arpejo 38% | 7 dB | - | 4,5 | Sólida |
| centro:stairs | 4/4, 106 | galope 60% | 4 dB | 0 s | 4,5 | Sólida |
| centro:mausoleum | 4/4, 95 | marcha 33% | 4 dB | 40 s | 4,5 | Uma sala só, com ondas: o tempo não depende de telas |
| centro:doors | 3/4, 101 | valsa 40% | 5 dB | 14 s | 4,5 | Sólida |
| centro:library | 4/4, 81 | arpejo 40% | 3 dB | 0 s | 4 | Pouca variação |
| centro:dark | 4/4, 75 | respiro 50% | 7 dB | 26 s | 4 | A aquece mais que K (14) |
| centro:finale | 4/4, 88 | arpejo 50% | 7 dB | 65 s | 3 | H e T quase não tocam na fase (8) |
| boss | 4/4, 148 | pedal 43% | 5 dB | etapas | 3 | Base dos chefes; sobe 2,8 e 2 dB no tocador velho |
| boss:volcano | 4/4, 141 | marcha 56% | não medi | etapas | 3 | Mesmo desenho dos outros reis (11); sem áudio |
| boss:queen | 4/4, 148 | pedal 44% | 4 dB | etapas | 3 | Etapa 1 não sobe (4) |
| boss:princes | 4/4, 157 | pedal 50% | 3 dB | etapas | 2,5 | Etapa 1 toda em galope, não sobe (4) |
| boss:sharkking | 4/4, 149 | pedal 57% | 4 dB | etapas | 3 | Etapa 1 não sobe (4) |
| boss:gnollking | 4/4, 154 | pedal 44% | 4 dB | etapas | 3 | Etapa 1 não sobe (4) |
| boss:gnomeking | 4/4, 151 | alternado 29% | 4 dB | etapas | 3 | Etapa 1 não sobe (4) |
| boss:treasury | 4/4, 144 | sincopa 29% | 4 dB | etapas | 3 | Etapa 1 não sobe (4) |
| boss:goblinking | 4/4, 152 | pedal 43% | não medi | etapas | 3 | Mesmo desenho dos outros reis (11); sem áudio |
| boss:lizardking | 4/4, 145 | pedal 44% | não medi | etapas | 3 | Mesmo desenho dos outros reis (11); sem áudio |
| boss:coop_boss | 4/4, 142 | marcha 56% | não medi | etapas | 3 | Mesmo desenho dos outros reis (11); sem áudio |
| final | 4/4, 144 | pedal 38% | 8 dB | etapas | 4 | Etapas sobem; camada tensa apaga CO (6) |
| memory | 4/4, 76 | arpejo 45% | não medi | - | 4,5 | Cresce até C e se despede |
| story | 4/4, 80 | lento 36% | não medi | - | 5 | Melhor diálogo de vozes |
| versus | 4/4, 144 | rasgueado 31% | não medi | - | 3,5 | Volta é um passo atrás (15) |
| flight | 4/4, 156 | campanella 50% | não medi | etapas | 3,5 | Base dos voos: não toca sozinha |
| flight:flight | 4/4, 162 | campanella 63% | 13 dB | etapas | 3,5 | Chefe igual ao auge (3) |
| flight:plane | 4/4, 164 | pedal 63% | 10 dB | etapas | 3 | Chefe abaixo do auge (3) |
| flight:duskflight | 4/4, 148 | campanella 75% | 12 dB | etapas | 2,5 | Adeus nunca toca (2) |
| flight:skyroute | 4/4, 156 | campanella 63% | 10 dB | etapas | 2,5 | Triunfo cortado (2) |
| flight:stormflight | 4/4, 165 | tremolo 75% | 8 dB | etapas | 2,5 | Triunfo cortado (2); T recua 1 dB |

## O que já está ótimo e não deve ser tocado
- **`mare:sharkking` (fase)**: abre encalhado, quase calado, e o Arpão explode 14 dB acima [A-velho]: é a mecânica da arena contada em música.
- **`mare:hightide`**: Baixa, Enche e D aos 29 s. A dinâmica é a maré; só a força da abertura muda.
- **`teias:darkcave`, `minas:darkmine`**: do breu à luz, no tempo de acender as tochas.
- **`lagoa:swamptide`, `pradaria:tallgrass`, `forja:obsidian`, `pradaria:caravan`**: contraste grande e cedo.
- **`mare:undersea`, `lagoa:deeplagoon`, `pradaria:vila`, `emporio`**: sossego de verdade, sem auge forçado.
- **`final`**: a subida entre as etapas é a melhor da trilha (0, +4 e +5 dB, [A-velho]). Só a camada tensa a atrapalha.
- **`story`, `memory`, `world`**: espaço e diálogo entre as vozes. `story` H2 (Hex embaixo, Ossian nos respiros) é o melhor dueto do jogo.
- **Decolagem dos voos**: começa baixa e sobe 4 a 6 dB até as ondas. O problema é o que vem depois.
- **Registro**: o violão não encobre a ocarina; no máximo 20% das notas dele chegam perto dela.
