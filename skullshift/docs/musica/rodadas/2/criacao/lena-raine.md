# Escola de Lena Raine: crítica e criação (rodada 2) · `ceu`, `bosque`

**Como ler.** *Medido*: `compile`, `analisar.mjs`, `mesa.cjs` ou uma cópia minha da mesa que mede seção por seção. *Suponho*: leitura minha.
Ninguém ouviu. Não gravei WAV. O "retrato" do meu estudo ficou velho: a rodada 1 já tinha posto `gui`, `leadAlt`, rampas e inversões nos dois temas.

## Crítica
- **Energia em degraus.** Quase todas as seções comuns tinham `dyn` fixo; o salto para a parte forte vinha sem preparo.
- **`treetops`**: a parte forte (A2) só aos 87 s, e depois dela a volta acabava. `mushrooms` (M4) chegava aos 52 s.
- **`sky`**: auge aos 34 s e depois 51 s só de trechos entre 0,3 e 0,4. `woods`: 4 compassos de violão antes do gancho.
- **`acorngun`**: bateria até 1,8 dB acima do canto em A, 1,3 em C. **`embergun`**: canto-resto de -4,1 (-4,6 na luta).
- **Cantores**: `sky` e `winds` com flauta; `treetops` e `logriver` com rabeca; `ceu:dungeon` com shamisen sobre koto, sons parecidos.
- **Fica**: motivos, tons, andamentos, melodias de A, B, A2, C e D, e todas as caudas da rodada 1. `moss`, `key4`, `key5`, `p_bosque`, `skykey`,
  `firewinds`, `gnomeking`, `bosque:dungeon` e `emberbees` não têm seção nova (mudam só pelas rampas comuns, onde as usam).

## Mudanças grandes (4)
| Fase | O que mudou | Por quê |
|---|---|---|
| `bosque:treetops` | Refrão novo `T3`: canto longo de `T1` em cima, pulos de `T2` na flauta embaixo. Forma `T1 T2 T3 B A A2`. `T1` monta a levada aos poucos | o refrão chega aos **35 s**, não 87; as duas ideias da fase foram feitas para tocar juntas |
| `bosque:woods` | Gancho no compasso 1. `W` cresce de respiro a levada cheia; `W2` é a volta com 2ª voz escrita; `B` se desfaz no fim | camadas que entram e ficam; o laço emenda sem queda brusca |
| `bosque:acorngun` | `Toca` no lugar de `C`: figura fixa na guitarra limpa, baixo desce por meios-tons (51 50 49 48 47 46), banda volta por cima | a figura não muda, o chão muda; a fase de tiro não perde 14 s de impulso |
| `ceu:sky` | `S A C B A2 D`, sem introdução; tambores leves que só entram de verdade no auge | duas subidas por volta em vez de uma |

## Retoques
- Rampas em A, B, A2, C e D do céu, em A, B e C do bosque e em `winds/V`: cada seção sai perto de onde a anterior parou.
- `mushrooms`: M4 aos 31 s, com M5 subindo até ele. `p_fogo`: C antes de B (de uns 60 s para cerca de 42 s, pela conta dos compassos).

## Conjuntos
- `logriver`: gaita e banjo; a rabeca canta nas voltas ímpares. `winds`: oboé, violino no V3, flauta nas ímpares. `ceu:dungeon`: clarinete.
- `embergun`: o shamisen faz as rajadas e a guitarra canta o refrão. `woods`: a rabeca toma o A2. `treetops`: a flauta canta o B.
- `gnomevillage`: percussão mais leve (`lift` 0,2 para 0,05), pendência da verificação da rodada 1.

## Medida, antes e depois
| | Antes | Depois |
|---|---|---|
| `treetops`, parte forte | 87 s | 35 s |
| `embergun`, canto-resto normal / tenso | -4,1 / -4,6 | 0,5 / 0,6 |
| `ceu:dungeon`, idem | -3,5 / -4,2 | 0,9 / 1,0 |
| `acorngun` A: bateria contra o canto | +1,8 | -0,4 |
| `acorngun` C, agora `Toca` | +0,1 (ímpar +1,3) | -0,9 |
| `gnomevillage` P5, volta ímpar: canto-resto | -3,1 | acima de -3 |
| `logriver`, canto-resto | -0,7 | 0,4 |

- Nas 25 músicas, canto-resto do trecho forte entre -2,6 (`meteor`) e 9,1. Nenhum abaixo de -4, também no tenso.
- Por seção, `ceu:dungeon/D` marca -4,2 (ímpar -4,6): ali quem canta é o shakuhachi do acompanhamento, e a mesa só conta o clarinete.
- Nas seções novas, sem quintas ou oitavas paralelas entre canto e 2ª voz; restam três roces de meia colcheia em `T3` (passagem).
- `npx tsc --noEmit` limpo. `ensemble`, `score` e `music`: 98 de 98 passam.

## Pedidos ao motor
1. Rodar `mesa.cjs --volumes` no fim: `embergun` subiu 2,6 dB, `sky` 2,4, `ceu:dungeon` 2,2 e `treetops` 1,5.
2. `leadIn` por seção também na 2ª voz e no acompanhamento: hoje só o cantor troca de instrumento ao longo da música.
3. `mesa.cjs`: contar como canto as notas `solo` nos compassos em que elas conduzem (D do céu, K2, P5).

## Aviso às outras escolas
Com `bass` no conjunto, uma linha de `gui` no grave **cala o baixo** e vai para quem faz `solo`. Figura de `gui` fica no MIDI 57 ou acima.
A técnica 7 do meu estudo (baixo escrito em `gui`) só serve onde não há baixo à parte.
Não reconheci música existente em `T3`, `W2` ou `Toca`, mas não fiz busca por melodia: vale o olhar do revisor.
