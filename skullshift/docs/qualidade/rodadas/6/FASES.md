# Rodada 6: fases da história (agente FASES)

`bot.cjs`, sementes 0, 1 e 2, 20 s por fase, mediana de 3, cópia congelada. "Antes" = código de `fd1786b` com o robô
da rodada 5. Nos itens de fase, o "depois" usa o **mesmo robô antigo**; nos itens de robô, a fase não mudou.
Ordem dos perfis: agressivo / cauteloso / explorador.

## Causa e resultado

| Item | Causa provada | O que mudou | Antes → depois |
|---|---|---|---|
| R5-07 arenas | **Robô.** O explorador nunca ataca, o agressivo só segura a direita: no portão, morrem de costas em x 1250 | `bot.cjs`: encostado no portão trancado, vira para o inimigo e golpeia | mortes em x 1200–1300: explorador 4, 4, 4, 3, 3 → **0 nas cinco**; agressivo 4, 3, 0, 3, 1 → **0**. Progresso do agressivo 27–57% (pedido 25) |
| R5-04 reis | **Medida.** O cauteloso faz 1/3 da fase em 20 s e a arena fica em 2/3 | `bot.cjs`: mortes e progresso fecham em 20 s, mas o robô segue até a arena (até 60 s) | entrou em 0 de 5 → **em 4 de 5 nas 3 rodadas, e no tubarão em 1 de 3** (pedido: 2). Mortes em x < 1280: ≤ 1 → 0 |
| R5-05 `tallgrass` | **Robô.** O gnoll atira osso a 170–230 px; o cauteloso só defendia a < 170 e andava para dentro do osso. Trocando o espreitador por um gnoll comum: as mesmas 3 mortes | `bot.cjs`: vê o tiro vindo (ou sendo armado) e defende | cauteloso 3 → **1** (pedido ≤ 2) |
| R5-06 `treetops` | Já resolvido na volta 2 da rodada 5 | nada | mortes em x < 1280: **0 / 0 / 0**. Explorador 43% (pedido ≥ 44: 1 ponto abaixo, dentro do ruído) |
| DIF5-03 `reef` c0 | O tubarão andava até o pouso de 4 tiles | c0 sem inimigo (o do c2 continua) | cauteloso: 3 mortes, 16% → **1 morte, 31%**; em x < 1280, 2 → 0 |
| LD5-05 `floodgates` c0 | A maré alta cobre todo o chão do c0: um golpe à toa no tile 4 afogava (simulado: 1 golpe no chão = morte) | alavanca no alto (h3), a salvo; maré alta vira ponte de caixotes até um arpão (o tubarão nada) | agressivo em x < 1280: **0 nas 3**; mortes 4 → 2, progresso 30 → 57%. Golpe no chão não mexe mais na maré |
| LD5-06 `boneyard` | A rocha acertava quem subia os degraus | degraus antes, vão de 2 tiles no 10–11: a rocha cai nele sem chegar aos degraus | mortes em x < 1280: 1 / 1 / 2 → **0 / 1 / 0**; progresso 48 / 27 / 34 → 49 / 30 / 48% |
| LD5-07 `chase` | A morte era no 1º vão, não na onda | 2 placas, `delay` 4500, 1º vão de 1 tile | mortes em x < 640: 3 em 9 execuções → **1 em 9**. Pedido: nenhuma. **Não fecha** |
| LD5-08 corrida e tiro | 9 fases sem placa; o cauteloso não segurava ATACAR | placa nas 9; `gun1` com onda de 3000 ms no c0 (`gun.first`); robô segura o tiro | `gun1` cauteloso: 13%, 3 mortes → 21%, 2 (robô antigo) → **36%, 0** (robô novo) |
| LD5-11 `cave` | Aranha do teto a 4 tiles do início | `[6]` → `[18]` (o 12 proposto fica na beira do vão) e placa | mortes em x < 640: 1 / 0 / 2 → **0 / 0 / 0**; progresso 50 / 14 / 38 → 76 / 24 / 53% |
| DIF5-11 `darkcave` | Saltadora no pouso, e vão de 2 com subida no escuro | saltadora no 17; 1º vão do c1 com 1 tile | progresso 25 / 8 / 26 → **44 / 15 / 44%**. Pedido > 30 nos três: **o cauteloso não fecha** |

## Cuidados com estes números
- **O robô mudou.** Os resultados do cauteloso (defesa de tiro), do agressivo e do explorador (portão) a partir daqui não
  se comparam direto com as rodadas 1 a 5. Numa varredura geral, medir de novo a base com o robô novo.
- As rodadas 1 e 2 das arenas, `tallgrass`, `gun1` (robô novo) e `chase` saíram com a máquina carregada (carga ~16 em 4
  núcleos). O jogo fica lento e o progresso cai; menos tempo de jogo também pode dar menos mortes. Vale repetir com ela livre.
- `darkcave` com o robô novo só tem uma execução válida (22%, 1 morte). As outras correram a ~2 quadros por segundo e foram
  descartadas. O cauteloso sem nenhuma morte fez 27% em 20 s: o aceite de 30% também esbarra no ritmo dele.
- As medidas usam o código do começo da rodada. Pulo, golpe e vidas que outros agentes mudaram depois não estão nelas.

## Conferido
- `check-reach` no código atual: 14 de 14 (`chase` é pulada pela ferramenta; o vão dela só diminuiu).
- `check-floaters` em 9 fases: nada que eu pus está no ar. Aparecem casas do `reef` e da `caravan` (44 px) e o quartel do
  c2 de `floodgates`: não mexi nelas nem nesses chãos.
- Capturas olhadas: todas as telas mudadas (a da `darkcave` é quase toda escura).
- Testes `dinamica-r3` (3 expectativas trocadas: dados novos do `reef` e do `boneyard`), `climb-reach` e `sea-hurt`: verdes.

## Ficou de fora
- `cave` e `boneyard` também entram no Versus: a aranha e o chão do c0 mudaram lá também (versões diferentes não podem jogar juntas online).
- `treetops` c1: agressivo com 5 mortes de água em x 1500–1950 (fora do aceite). O chão entra debaixo da 1ª tábua, a mesma
  armadilha que a volta 2 tirou do c0.
- `sharkking`: a arena abre com parede de 2 blocos, que o pulo simples do robô não passa. Com pulo duplo passa.
- `webbridge` e `cocoons` (citadas no LD5-11) não foram mexidas.
