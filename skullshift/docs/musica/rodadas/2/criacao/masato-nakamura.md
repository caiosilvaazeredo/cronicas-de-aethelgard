# Escola de Masato Nakamura: crítica e criação (rodada 2)

Arquivos: `themes/lagoa.ts`, `themes/reino.ts`, `conjuntos/lagoa-reino.ts`. Técnicas citadas: `escolas/masato-nakamura.md`.
**Medido** = partitura ou `mesa.cjs`. Ninguém ouviu: se o refrão gruda, é o ouvido do dono que diz.

## Mudança grande (4 músicas)
| Música | O que mudou | Por quê |
|---|---|---|
| `lagoa:swampedge` | Refrão novo `R`: o motivo uma terça acima, no relativo maior, com sétimas e um acorde de fora (`1M7.#3`) que empurra o `4`. Forma `M R C A B R2` (era `M C A B M2 A2`), sem introdução. O contrabaixo canta uma linha própria em `M`, `R` e `R2`; vibrafone canta a `B` e faz a 2ª voz | a parte mais forte era `C`, ponte de tensão, tocada uma vez |
| `lagoa` (tema) | O mesmo refrão. `A R C G A2 R2` (era `A A2 B C G A2`) | auge só aos 63 s, uma vez |
| `lagoa:mangrove` | Refrão novo `Y` (`TERREIRO`): motivo uma oitava acima, sétimas de blues e a 5ª que escorrega, no baião. `R Y K T R Y` (era `R K C A R T`). Pífano canta a `K`, rabeca o resto | auge emprestado (`C`) aos 39 s, uma vez |
| `lagoa:swampgun` | `S`: c7-8 refeitos nas duas voltas, acorde `2M7.#4` antes do `5M`. `S` e `S2` com sétimas e riff de baixo escrito | tirar a semelhança com "Asa Branca"; baixo era só cavalgada |

## Retoque
- `lagoa:lilypads` `F` e `lagoa:fisherman` `V`: só acordes (nona e sétimas; baixo `1 7.2 4 1.3` na varanda). Melodia intacta.
- `lagoa:coop_2`: a parte "juntos" volta no fim (`S T J G S J`).
- `reino` (tema): forma `A B C A2 D C2`. O voo chega aos 33 s (era 50 s) e volta em `C2`. `B` com `37M` e `dyn` 0,44: sai das guitarras de peso e fica limpa.
- `reino/A` (tema, `wingsgate`, `wingcastle`, `wingwinds`): enquanto o canto segura a nota, uma linha grave escrita anda por grau até o acorde seguinte.
- `reino:wingsgate` e `wingwinds`: o voo (`C`) fecha a volta, então toca duas vezes. `V1` de `wingwinds` com 7ª e 9ª.
- `reino:winggun`: `T1` fecha em `2M7 5M` com c7 novo nas duas voltas; forma acaba em `C2`. Violino na 2ª voz. Seções em `b6M 5M`: de 3 para 2 em 7 (as duas são o refrão `C2`).
- `reino:dungeon`: auge aos 35 s (era 69 s); `C` sem galope; contrabaixo no lugar do baixo em pizzicato.

## Medida
| | Antes | Depois |
|---|---|---|
| lagoa: compassos tocados com 7ª, 9ª ou `sus` | 4 de 604 | 67 de 604 |
| reino: idem | 0 de 420 | 24 de 420 |
| Baixo só em tônica e quinta: `swampedge` / `swampgun` | 80% / 87% | 66% / 74% |
| `reino:dungeon` canto menos resto, 4 compassos mais fortes | -4,4 dB | `C` inteira -1,0; `X1` -1,7 |
| `swampedge`, trecho forte | 1,6 dB | 0,6 dB |
| `mangrove`, trecho forte | 1,2 dB | 2,0 dB |
| 1ª vez do refrão | `swampedge` 21 s (`C`), `mangrove` 39 s | 21 s nas duas, e volta |

- Todas as seções que medi uma a uma (`reino` inteiro, `swampedge`, `swampgun`, `mangrove`, `coop_2`) ficam acima de -4 dB. As mais apertadas: `wingsgate/C`, `wingguard/G1` e `reino/A2`, todas -3,2.
- Melodia no 1 em nota do acorde: 97% a 100% em todas as fases. Nenhum choque novo de semitom longo.
- Baixo do `reino`: o do conjunto continua em tônica e quinta (82% no total, 95% no tema), porque a cavalgada do metal o gera dos acordes. O desenho novo está na linha grave de `A`, que quem toca é o violoncelo ou o pizzicato.
- `npx tsc --noEmit` limpo; `ensemble`, `score` e `music`: 98 de 98.

## O que fica como estava
`swamptide`, `poisonmarsh`, `deeplagoon`, `lizardvillage`, `lizardking`, `p_lagoa`, `lagoa:dungeon`, `wingcastle` (fora a linha de `A`), `wingkey`, `wingguard` e `p_asas`: ou já têm auge que volta cedo, ou vivem de calma.
Em `poisonmarsh`, `deeplagoon`, `lizardking` e `wingguard` há notas longas a um semitom entre o canto e a cama ou o acompanhamento. Já existiam; são frígio e menor harmônico. Não mexi.

## Pedidos ao motor
1. **Volumes**: `lagoa` e `swampedge` subiram para -22,9 e -22,8 (alvo -24). Rodar `mesa.cjs --volumes`.
2. **`gui` grave para o baixo**: com `bass`, a nota escrita abaixo de MIDI 53 vai para o acompanhante, e o baixo cala. Contornei com `solo` igual ao baixo, mas aí a música inteira perde o solo agudo. Sugiro mandar `solo` com nota até 52 para `e.bass`.
3. **Peso com baixo invertido**: `guitarra_base` é acorde de força e usa a nota do baixo; em `1.7` sai a quinta errada. Sugiro usar a fundamental (`h.pcs[0]`) nas guitarras e a inversão só no baixo.

## A conferir
- Semelhança com música conhecida: só de memória. Os trechos novos são `REFRAO`, `TERREIRO`, `swampgun/S` c7-8 e `winggun/T1` c7.
- `REFRAO` sobe a Fá5 (MIDI 77) uma vez por volta do refrão, no clarinete e na flauta de pã; `TERREIRO`, a Fá5 na rabeca. É o teto do guia.
- Não gravei áudio; o antes e depois fica para o verificador.
