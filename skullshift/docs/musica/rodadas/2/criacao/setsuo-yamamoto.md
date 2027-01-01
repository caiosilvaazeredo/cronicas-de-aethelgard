# Criação da rodada 2: escola Setsuo Yamamoto

Arquivos: `themes/forja.ts`, `themes/versus.ts`, `themes/boss-forca.ts`, `conjuntos/acao.ts`.
Mudança grande em três músicas (Forja, Fuga, Duelo). Nos cinco reis entrou só o recurso de força de cada um
(2 a 8 compassos novos); nenhuma seção deles foi reescrita. Motivos, tons, modos e andamentos ficaram.

## Mudança grande
**Forja (mundo).** Faltava refrão e a parte forte só vinha aos 57 s.
- `H`, refrão de metal melódico: a martelada em 3+3+2 vira canto largo, duas guitarras em terças, cavalgada e cordas por trás.
  Parte do 4 menor e só chega no 1 no último compasso. Harmonia e técnica do gênero; a melodia nasce do motivo do mundo.
- `Ri`, entrada com riff e melodia juntos (antes: 4 compassos só de violão). Forma: `A H B C D A2 H`: a brasa (D) e o A2 preparam a volta.
- Cavalgada e cordas só tocam no refrão. No resto continua banda de rock, e por isso ele soa maior.

**Fuga da Forja (`chase`).** Forte desde o início, mas só com frases curtas: nada para cantar.
- `Hc`, refrão da fuga: canto largo e triste por cima de um baixo que anda (violoncelo). Aos 13 s e de novo aos 50 s.
  Saíram A2 e o primeiro F4; F4 segue como fecho.

**Duelo (`versus`).** Partida curta, e o auge vinha aos 73 s.
- Sem introdução: a cutucada é a primeira nota. A2 (a duas vozes) vem logo depois, aos 13 s.
- B virou duelo cantado: um segura a nota, o outro responde picado, depois os dois juntos, com o baixo andando.
- A falseta (R) passou do órgão para a guitarra que canta: no órgão ela sumia (canto-resto de -4,2; agora 0,6).

## Recurso de força por rei
| Rei | Seção nova | Onde | Por quê |
|---|---|---|---|
| Minotauro | `uniss`, 4 compassos: metais e guitarras no mesmo riff, em três oitavas, virada em tercina | etapas 1 e 2 | peso é bater junto e menos |
| Tubarão | `some`, 2 compassos quase vazios antes da mordida | etapa 2 | a onda crescia sem nunca sumir |
| Gnoll | `matilha`, 4 compassos de baixo fixo | etapas 0 e 1 | o baixo não tinha célula própria |
| Lagarto | `dobra` (6) que dobra de velocidade e `corte` (2) | etapa 1; o corte volta na 2 | o bote precisa de silêncio |
| Troll | `ponte`, 4 compassos: pedal de uma nota, a dupla larga por cima | etapa 2 | fôlego cantado depois do cerco |

## Retoques
- `forgegun`: o refrão `H` no lugar de A. `dungeon`: C e A trocaram de lugar (forte aos 16 s, era 48 s).
- `geysers`: o órgão borbulha e a guitarra é o jato (E3 e A). Antes ela dobrava o órgão e cobria o canto.
- Solos dos reis: peso no Minotauro, baixo no Gnoll e no Troll. `forgegate`, `anvil` e `volcano` guardam a entrada antiga.
- Sem mudança: key3, lavatide, obsidian, magma, p_forja.

## Medidas (`mesa.cjs --tenso`, canto-resto em dB nos 4 compassos mais fortes)
| Música | Antes | Depois | Auge antes | Auge depois | Canto em notas longas |
|---|---|---|---|---|---|
| forja | 0,7 | -0,2 | 57 s | 24 s | 49% → 56% |
| chase | 0,8 | 0,6 | 13 s | 13 s | 37% → 44% |
| versus | 1,2 | 1,2 | 73 s | 13 s | 22% → 26% |
| forgegun | 0,1 | 0,1 | 26 s | 26 s | 40% → 42% |
| geysers | **-5,2** | 2,2 | 31 s | 31 s | igual |
| dungeon | -2,6 | -2,6 | 48 s | 16 s | igual |
| boss:volcano, sharkking, gnollking, lizardking, coop_boss | -0,8 -0,8 0,8 -0,2 0,5 | iguais | | | |

Só as seções novas (medida à parte, com uma cópia do `mesa.cjs` fora do projeto):
H -0,3; Hc -0,3; B do Duelo 1,2; uniss -2,1; some 0,7; matilha -1,3; dobra 1,8; corte 3,2; ponte 1,4. Tudo acima de -4.
Os cortes do Lagarto e do Tubarão caem para perto de -40 LUFS, contra uns -23 nas partes cheias.
`tsc` limpo; `ensemble`, `score` e `music`: 98 de 98. Ninguém ouviu ainda: são medidas, não escuta.

## Pontos a conferir de ouvido
- `uniss` fica uns 3 dB abaixo da fúria que vem depois. A ideia é contraste; se soar fraco, depende do pedido 2.
- O refrão da Forja saiu 2 dB mais alto que antes (-21,2 contra -23,1).

## Pedidos ao motor
1. **Corte de verdade**: `corte: true` na seção, que cala bateria, cama e peso. Hoje uso `dyn: 0.18`, e na luta ainda sobra bateria leve.
2. **Uníssono**: `unis: true`, com baixo e peso dobrando o ritmo do riff em vez de cavalgar ou segurar o acorde.
3. **`soloIn` por seção**, como o `leadIn`: o riff pode ir para o baixo numa parte e para o órgão em outra.
4. Rodar `mesa.cjs --volumes` no fim, por causa do volume da `forja`.
