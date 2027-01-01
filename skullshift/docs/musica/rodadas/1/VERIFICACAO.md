# Verificação da rodada 1

**Resposta: DEVOLVER**, com conserto curto: dois itens impedem publicar, um pedaço de melodia e uma regra do motor. O resto passou ou é
melhoria. Medido no commit 6647471. Ninguém ouviu: "medido" vem das notas ou das gravações, "suponho" é leitura minha.

## Impede publicar

### 1. `teias:nest`, seção `Teto`: começo de "O Lago dos Cisnes" (grave, `src/game/themes/teias.ts`, mus-comp-meio)
- **Medido**: do fim do c1 ao c2 (`1':3 - | 4 5 6 b7 1'`) são 6 notas com os intervalos (-7 +2 +1 +2 +2) e o ritmo (4 1 1 1 1) da
  abertura do tema. Está na volta par e na ímpar e toca por volta dos 37 s.
- **Suponho** que se reconhece: é a cabeça do tema, tem um salto marcante e quem canta é o violino, numa caverna assombrada.
- **Conserto**: mudar o c2 em `lead` e `leadAlt`. Basta quebrar a escada, por exemplo `4 6 5 b7 1':2 b7:2`. Já existia antes da rodada.

### 2. Na luta, a melodia fica atrás da banda (grave, `src/game/music.ts`, quem conduz)
- **Medido**: no modo tenso (chefe lutando e fuga), `schedule` toca tudo 15% mais forte, menos a melodia, e soma percussão. São 2,4 dB
  a menos para o canto. A `mesa.cjs` só mede o modo normal, por isso não apareceu.

| Canto menos resto (dB) no modo tenso | Mediana | Pior seção | Seções abaixo de -5 |
|---|---|---|---|
| `boss:sharkking` | -8,1 | -9,3 | 24 de 24 |
| `boss:volcano` | -7,8 | -8,5 | 26 de 26 |
| `boss:princes` | -7,5 | -8,5 | 24 de 24 |
| `boss:gnomeking` | -7,5 | -8,7 | 24 de 24 |
| `final` | -6,7 | -8,2 | 24 de 24 |
| `boss:queen`, `boss:coop_boss` | -6,4 | -6,9 e -7,4 | todas |
| `boss:gnollking` | -5,9 | -6,3 | 24 de 24 |
| `boss:lizardking` | -5,5 | -6,6 | 23 de 26 |
| `boss:treasury`, `boss:goblinking` | -4,8 | -5,8 | 12 e 11 de 24 |

- **Atenuante medido**: só na faixa da melodia (350 a 2800 Hz), a mediana é de -2,8 a -3,5 dB nos três chefes e no voo que refiz assim.
  O canto não some, mas recua no auge.
- Nos voos, com o mesmo modo: `duskflight` -7,9, `stormflight` -7,3, `flight` -6,0, `skyroute` -5,7, `plane` -5,5 (medianas).
  Isso só vale no jogo quando o chefe do voo está lutando.
- **Conserto**: dar o mesmo 1,15 à melodia (`music.ts`, e igual em `gravar.cjs`), pôr o modo tenso na `mesa.cjs` e subir mais um pouco
  `sharkking`, `volcano`, `princes` e `gnomeking`, que ainda ficariam perto de -5,5.

## Corrigir na mesma volta (não impede sozinho)

| Onde | O que medi | Gravidade | Dono |
|---|---|---|---|
| `themes/forja.ts`, `lavatide` `L1` | 10 notas com os intervalos de "Misirlou" (escala que sobe até o b6 e volta), abrindo a fase. O ritmo não bate pela minha memória, mas o violão em tremolo na guitarra com banda de rock puxa para lá | média | mus-comp-fim |
| `themes/minas.ts`, `goblinking` `Conta` c3-5 | 7 notas repetidas e uma terça acima; as 6 primeiras têm o ritmo de "Jingle Bells". É a contagem do goblin; basta mudar uma nota do c4 | média | mus-comp-meio |
| `ensembles.ts`, canto no modo normal abaixo de -5 | `boss:sharkking` -6,6, `flight:duskflight` -6,2, `boss:volcano` -6,1, `boss:princes` e `boss:gnomeking` -6,0, `flight:stormflight` -5,8, `forja:volcano` -5,8, `forja:forgegun` (volta ímpar) -5,7, `ceu:meteor`, `mare:coop_boss` e `forja:magma` -5,4, `reino:wingsgate` e `bosque:acorngun` -5,3, `reino:wingguard` -5,1 (pior seção) | média | quem conduz |
| `ensembles.ts`, `bosque:gnomevillage` `P5` | valsa calma (`dyn` 0,35): percussão 3,0 dB acima da flauta, canto a -5,7. Baixar o `lift` de 0,2 | média | quem conduz |
| `ensembles.ts`, `flight:flight` `noite2` e `bosque:acorngun` `C` | trechos de `dyn` 0,35 e 0,25: bateria 2,8 e 2,7 dB acima do canto | baixa | quem conduz |

## Melhorias
- **Brilho do trio de jazz** (`ensembles.ts`): `boss:treasury`, `flight:plane` e `minas:dynamite` têm 11,8%, 10,8% e 7,9% da energia acima
  de 4 kHz. Nas outras 32 gravações o máximo é 6,4%. Quem faz isso é a vassourinha: sozinha, tem 23% acima de 4 kHz, e o trompete, 2%.
  Baixar o `lp` de 5000-5200 para perto de 4400 ou o ganho da condução em `band.ts`.
- **Vizinhas com o mesmo cantor**, contra o que o próprio `ensembles.ts` promete: `nest` e `webbridge` (violino, 104 e 108 bpm);
  `geysers` e `forgegun` (guitarra solo); `gun2` e `cavein` (guitarra solo, mesmo rock). `magma` e `volcano` só trocam trompete por
  metais: acompanhamento, baixo, cama, batida e peso são iguais.
- **Conversa `gui` x canto de timbre parecido** (por família, não medi a semelhança): guitarra solo x guitarra limpa (`boss`,
  `boss:princes`, `forja`, `chase`, `forgegun`, `embergun`), guitarra jazz x violão (`key3`, `coop_2`, `pradaria:dungeon`), guitarra limpa x
  violão (`coop_1`), kalimba x marimba (`reef`), shamisen x koto (`ceu:dungeon`), vibrafone x piano elétrico (`darkmine`).
- **`mare:sharkking`**: com `comp: null` e sem `solo`, o `gui` cai no violão de náilon no meio dos metais. Escolher um `solo`.
- **`mare:shore`** continua em ocarina e violão (`null`). Se só o menu é duo fixo, falta um conjunto; se é de propósito, vale escrever.
- **Semelhanças fracas, só para saber**: `lagoa:swampgun/S` c7-8 tem 6 notas do meio de "Asa Branca"; `boss:queen/veneno` c1-2, 6 notas do
  riff de "The Trooper"; `versus/A` c6-7, 6 notas de "Sakura"; `mare/A2` c5-6, 6 notas que lembram o tema de Skyrim. São passagens de
  meio de frase, quase todas por grau, e o ritmo dos originais é de memória. Pela letra da regra contam 6 notas; não devolvo por elas.

## O que passou

| Item | Medida |
|---|---|
| Testes | 98 de música passam; `tsc` limpo |
| `memory`, `story` e a vinheta | cabeça `5, 1 2 3 5` e saída `6 5 3` ou `1' 7 5`: sem 6 notas do Condado com o mesmo ritmo, em nenhuma volta |
| "Parabéns" nos chefes | nenhum trecho com intervalos e ritmo; `shore/Chamado` tem só 5 notas parecidas com outras cantigas |
| Mundos entre si | nenhum trecho de 10 notas (intervalo e ritmo) repetido entre mundos diferentes |
| Mesa, modo normal | 148 músicas no trecho forte e no calmo; depois, seção por seção nas voltas par e ímpar, todas as fases |
| Pico | máximo 0,31 (`ceu:embergun`) em 35 gravações, com limite 1,0 |
| Região dos instrumentos | nenhuma nota fora |
| Seções vazias | nenhum compasso sem nota; camada calma em todos |
| `gui` e canto | nunca o mesmo instrumento na mesma seção |
| Pluralidade | 33 cantores principais; a ocarina só em `shore`, `moss`, `finale` e na volta de `memory`, além do menu |
| Navegador | fase, fuga, pausa, chefe em 3 etapas, voo em 6, versus, 4 trocas seguidas, final e menu: nenhum erro |
| Nota presa | 6 s depois de parar: nenhuma voz ativa e silêncio total |

**Conjunto e lugar** (leitura de `ensembles.ts`): mar com marujo e caribe, pradaria com viola e gaita, teias de câmara, forja de rock e metal,
bosque celta, minas de jazz, céu oriental, reino sinfônico, centro com coro. Combina, e a energia acompanha o `dyn`.

**Menu: mesma música.** `menu.ts` não mudou e o teste do retrato passa. O som quase não mudou: 0,4 dB mais alto e até 0,8 dB de
diferença por faixa. As cordas Lá2 e Si2 do violão saíram do arquivo e agora vêm da amostra vizinha.

## O que não conferi
- **Originalidade é limitada**: comparei com cerca de 140 trechos de temas escritos de memória (jogos, filmes, folclore, clássicos, rock). Música
  que não está na lista passa despercebida, e o ritmo de alguns originais pode estar errado.
- **Antes e depois por fase**: usei as tabelas dos compositores. Só regravei o antes do menu.
- **Estridência** foi medida em 35 gravações de até 60 s, não nas 148.
- **Navegador**: testei o tocador real sozinho, fora das cenas do jogo, e não em celular, Safari ou sem internet.
- **Só um ouvido humano julga**: se o Cisne e o Misirlou se reconhecem, se o prato do jazz incomoda, se guitarra e violino sintetizados
  convencem, se as vizinhas parecidas cansam e se a conversa entre timbres próximos se entende.
