# Criação: escola de Koji Kondo (rodada 2)

Arquivos: `themes/mare.ts`, `pradaria.ts`, `world.ts` e `conjuntos/mare-pradaria.ts`. Ninguém ouviu: o que segue foi lido e medido.
"Canto" = canto menos resto, em dB, pela `mesa.cjs` (trecho forte, sem `--tenso`). "Teto" = notas do canto em força 124, volta par.

## Composição (4 músicas com mudança grande, 2 com retoque)
| Música | O que mudou | Por quê (técnica do estudo) |
|---|---|---|
| `world` | A cabeça vira `3 1 5:3 4` em A, A2 e A3 (era `1:2 5:3 4`). O salto 1-5 e a queda ao 4 ficam | Ainda abria com 1-5-4, como `mare`, no mesmo tom e compasso. Agora abre Dó-Lá-Mi; a Maré abre Lá-Mi-Mi (8) |
| `pradaria:gun1` | `T2` fecha a volta com dois trompetes em terças; no c4 de `N`, chamada em tercina; c5 refeito para recebê-la, nas duas voltas | Faltava chegada no fim: a volta acabava igual ao começo (4 e 7). É o primeiro uso de tercina nestes três temas |
| `pradaria:emporio` | Seção nova `Yr`: a harmonia e a cabeça do balcão em ragtime, com `leadAlt`. Entra no lugar do segundo `Y` | O `Y` voltava igual; baixo que pula e melodia que escorrega dão humor de loja (2 e 3) |
| `pradaria:vila` | `L2b`: a roda fecha com segunda voz escrita, mesmo ritmo, em terças e sextas, nas duas voltas | Nenhuma seção da vila tinha duas vozes (4) |
| `mare:hightide` | Em `Enche`, baixo `1 4 5 6 b7 2 #7 5` no lugar de `1 2 3 4 5 b7 5 5` | O baixo dobrava a melodia em oitavas; agora sobe por linha própria, como a água |
| `pradaria:tallgrass` | `X2` passa de `rasgueado` a `sincopa` | A viola cobria o canto da própria viola |

**Consertado de quebra:** `emporio/Y` abria com 5-6-5-3 em pontuada, colcheia e semínima: as quatro primeiras notas de "Noite Feliz",
quase com o mesmo ritmo. Agora abre `3:1.5 5:0.5 6 5:2 3 1':2`, e o c3 acompanha. Já vinha de antes desta rodada.

## Conjuntos (quem canta)
| Música | Antes | Agora |
|---|---|---|
| `world` | violoncelo / flauta | o mesmo, com oboé na parada (`G`), trompa na subida (`D`) e clarinete de 2ª voz |
| `mare:shore` | ocarina / sanfona | ocarina chama, sanfona responde e puxa o refrão (`D`); na volta ímpar, rabeca |
| `mare:crabs` | tambor de aço | fagote em `DeLado`, o andar de lado do caranguejo |
| `mare:reef` | kalimba / flauta | flauta nos dois trechos fortes (`D`, `Brasa2`) |
| `mare:dungeon` | fagote | trompa nos trechos fortes (`D`, `Correnteza2`) |
| `pradaria:stampede` | gaita | trompa de longe em `E0` |
| `pradaria:gun1` | guitarra limpa | trompete, com as respostas na gaita: faroeste |
| `pradaria:farm` | rabeca | sanfona na volta ímpar |
| `pradaria:caravan` | saltério / rabeca | oboé / rabeca; o saltério fica na miragem (`Q3`) |
| `pradaria:dungeon` | guitarra de jazz | violoncelo; a guitarra fica em `J2`, o trecho calmo |

## Medida
| Música | Canto antes | Canto depois | Teto antes | Teto depois |
|---|---|---|---|---|
| `pradaria:caravan` | -2,3 | 2,7 | 75% | 36% |
| `pradaria:gun1` | -1,4 | -0,1 | 66% | 6% |
| `pradaria:dungeon` | -2,4 | 1,8 | 64% | 23% |
| `mare:reef` | -2,7 | 2,8 | 43% | 23% |
| `mare:shore` | -2,0 | 0,7 | 0% | 0% |
| `mare:dungeon` | -2,2 | -0,1 | 0% | 0% |
| `pradaria:tallgrass` | -1,7 | -0,9 | 39% | 39% |
| `pradaria:stampede`, calmo | -3,4 | -1,7 | 1% | 1% |
| `world` | 2,8 | 2,2 | 0% | 0% |
| `pradaria:vila` | 4,7 | 0,7 | 0% | 0% |

- A queda da `vila` é a segunda voz, que a mesa conta como "resto".
- Medi também as seções novas ou com cantor trocado, uma a uma: a pior é `stampede/E0`, -1,7. Todas acima do limite de -4.
  Só na volta par: a mesa não mede as voltas ímpares (rabeca em `shore`, sanfona em `farm`).
- `caravan` ainda bate no teto porque `volumes.ts` a multiplica por 1,146, acerto feito para o saltério, mais fraco. Agora ela está
  2,8 dB mais forte (-25,8 para -23,0), então o multiplicador deve cair quando os volumes forem refeitos.
- `mare:crabs` (40%) e `tallgrass` (39%) seguem no teto: tambor de aço e viola são a cara delas, e não quis trocar.

## Não mexi
`mare` (tema), `deck`, `wreck`, `undersea`, `floodgates`, `masts`, `p_mare`, `coop_boss`, `sharkking`; `pradaria` (tema), `road`, `key1`, `boneyard`,
`windmill`, `gnollking`, `p_vila`, `p_pradaria`. Motivo claro, contraste entre seções e canto acima do limite: sem ganho claro em mudar.

## Pedidos
1. **`volumes.ts`**: refazer para `mare`, `pradaria` e `world` depois que todos terminarem (`mesa.cjs --volumes`).
2. **`instruments.ts`**: subir o ganho de `tambor_aco` e `viola_caipira` (sugiro 10% a 15%, a medir), ou baixar o 1,16 dos dedilhados em
   `ensemble.ts`. É o que falta para `crabs` e `tallgrass` saírem do teto.
3. **`mesa.cjs`**: contar `double` e segunda voz à parte do "resto"; hoje quem reforça a melodia piora o número.

## Testes
`tsc` limpo. `ensemble`, `score` e `music`: 97 de 98. A falha é `tema versus`, salto de 17 semitons na nota 124, em arquivo de Yamamoto
que estava em edição; os testes de `mare`, `pradaria` e `world` passam. Semelhança com música conhecida: conferida só de memória.
